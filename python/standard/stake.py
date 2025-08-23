# Stake helpers: PDA derivation and account decoders for Stake Vault & staking mint.

from typing import Dict, Any
from solders.pubkey import Pubkey
from .rpc import SolanaRPC
from .pda import pda_stake_vault, pda_staking_token
from .decode import decode_stake_vault_state, decode_mint
from .utils import b58, get_unvested_amount, convert_to_assets, convert_to_shares

# get_stake_vault_state(rpc: SolanaRPC, stake_program: str, salt: bytes) -> dict
# Fetches & decodes the Stake Vault state and returns base58 addresses. Also includes vault PDA in output as 'pda' when applicable.
def get_stake_vault_state(rpc: SolanaRPC, stake_program_id: str, salt: bytes) -> Dict[str, Any]:
    pda, bump = pda_stake_vault(stake_program_id, salt)
    addr = str(pda)
    raw = rpc.get_account_info_base64(pda)
    if not raw:
        raise RuntimeError(
            f"Stake vault state not found. program={stake_program_id} pda={addr} bump={bump} "
            f"seeds=['vault-state', salt={salt.hex()}]"
        )
    st = decode_stake_vault_state(raw)
    st["admin"] = b58(st["admin"])
    st["depositToken"] = b58(st["depositToken"])
    st["rewarders"] = [b58(x) for x in st["rewarders"]]
    st["pda"] = pda
    return st

# get_staking_mint_info(rpc: SolanaRPC, stake_program: str, salt: bytes) -> dict
# Derives staking mint PDA and returns {'mint', 'supply', 'decimals', ...} decoded from SPL Token mint layout.
def get_staking_mint_info(rpc: SolanaRPC, stake_program_id: str, salt: bytes):
    vault_pda, vault_bump = pda_stake_vault(stake_program_id, salt)
    mint_pda, mint_bump = pda_staking_token(stake_program_id, vault_pda)
    raw = rpc.get_account_info_base64(mint_pda)
    if not raw:
        raise RuntimeError(
            f"Staking token mint not found. program={stake_program_id} mintPda={str(mint_pda)} "
            f"mintBump={mint_bump} seeds=['staking-token', vaultPda={str(vault_pda)}] "
            f"(vaultPdaBump={vault_bump}, vaultSeeds=['vault-state', salt={salt.hex()}])"
        )
    mint = decode_mint(raw)
    return {"mint": mint_pda, **mint}

def example_conversions(st: Dict[str, Any], total_supply: int):
    unvested = get_unvested_amount(st["vestingAmount"], st["lastDistributionTime"], st["vestingPeriod"])
    shares_to_assets = convert_to_assets(1_000_000_000_000, st["totalAssets"], unvested, total_supply)
    assets_to_shares = convert_to_shares(1_000_000_000_000, st["totalAssets"], unvested, total_supply)
    rate = (st["totalAssets"] - unvested) / total_supply if total_supply else 1.0
    return (unvested, shares_to_assets, assets_to_shares, rate)
