# Vault helpers: PDA derivation and account decoders for VaultState and ExchangeRate.

from solders.pubkey import Pubkey
from .rpc import SolanaRPC
from .pda import pda_vault_state, pda_exchange_rate
from .decode import decode_vault_state, decode_exchange_rate
from .utils import b58, deposit_to_usdv, redeem_to_token
from typing import Dict, Any

# get_vault_state(rpc: SolanaRPC, program_id: str) -> dict
# Fetches & decodes the VaultState account (admin, vaultTokenMint, managers, withdraw addresses, bump).
# Addresses are returned as base58 strings.
def get_vault_state(rpc: SolanaRPC, vault_program_id: str) -> Dict[str, Any]:
    pda, bump = pda_vault_state(vault_program_id)
    addr = str(pda)
    raw = rpc.get_account_info_base64(pda)
    if not raw:
        raise RuntimeError(
            f"Vault state not found. program={vault_program_id} pda={addr} bump={bump} seeds=['vault-state']"
        )
    st = decode_vault_state(raw)
    st["vaultTokenMint"] = b58(st["vaultTokenMint"])
    st["admin"] = b58(st["admin"])
    st["assetManagers"] = [b58(x) for x in st["assetManagers"]]
    st["roleManagers"] = [b58(x) for x in st["roleManagers"]]
    st["withdrawAddresses"] = [b58(x) for x in st["withdrawAddresses"]]
    return st

# get_exchange_rate_for_asset(rpc: SolanaRPC, program_id: str, asset_mint: str) -> dict
# Fetches & decodes the ExchangeRate account for a given asset mint (asset, depositRate Q9, redeemRate Q9).
# Returns mint addresses as base58 strings.
def get_exchange_rate_for_asset(rpc: SolanaRPC, vault_program_id: str, asset_mint: str):
    pda, bump = pda_exchange_rate(vault_program_id, asset_mint)
    addr = str(pda)
    raw = rpc.get_account_info_base64(pda)
    if not raw:
        raise RuntimeError(
            f"Exchange rate account not found. program={vault_program_id} assetMint={asset_mint} "
            f"pda={addr} bump={bump} seeds=['exchange-rate', <asset_mint>]"
        )
    rate = decode_exchange_rate(raw)
    rate["asset"] = str(Pubkey.from_bytes(rate["asset"]))
    return rate

def example_calc(usdc_rate: Dict[str, Any], usdt_rate: Dict[str, Any]):
    usdc_dec = 6
    usdt_dec = 6
    usdv_from_100_usdc = deposit_to_usdv(100_000_000, usdc_dec, usdc_rate["depositRate"])
    usdv_from_50_usdt  = deposit_to_usdv(50_000_000,  usdt_dec, usdt_rate["depositRate"])
    usdc_from_100_usdv = redeem_to_token(100_000_000_000, usdc_dec, usdc_rate["redeemRate"])
    usdt_from_100_usdv = redeem_to_token(100_000_000_000, usdt_dec, usdt_rate["redeemRate"])
    return (usdv_from_100_usdc, usdv_from_50_usdt, usdc_from_100_usdv, usdt_from_100_usdv)
