# Zero-dependency stake helpers: PDA derivation and SPL mint decoding (no web3/anchor).

from typing import Dict, Any, Tuple
from .rpc import SolanaRPC
from .base58 import b58decode, b58encode
from .crypto import find_program_address
from .decoder import decode_stake_vault_state, decode_mint

# pda_stake_vault(stake_program: str, salt: bytes) -> tuple[bytes, int]
# Seed: ['vault-state', salt]; returns (vault_pda, bump).
def pda_stake_vault(stake_program: str, salt: bytes) -> Tuple[bytes, int]:
    pid = b58decode(stake_program)
    return find_program_address([b"vault-state", salt], pid)

# pda_staking_token(stake_program: str, vault_pda: bytes) -> tuple[bytes, int]
# Seed: ['staking-token', vault_pda]; returns (mint_pda, bump).
def pda_staking_token(stake_program: str, vault_pda: bytes) -> Tuple[bytes, int]:
    pid = b58decode(stake_program)
    return find_program_address([b"staking-token", vault_pda], pid)

# get_stake_vault_state(rpc: SolanaRPC, stake_program: str, salt: bytes) -> dict
# Fetch & decode stake vault; returns base58 addresses; includes 'pda'.
def get_stake_vault_state(rpc: SolanaRPC, stake_program: str, salt: bytes) -> Dict[str, Any]:
    pda, bump = pda_stake_vault(stake_program, salt)
    raw = rpc.get_account_info_base64(b58encode(pda))
    if not raw:
        raise RuntimeError(
            f"Stake vault state not found. program={stake_program} pda={b58encode(pda)} bump={bump} "
            f"seeds=['vault-state', salt={salt.hex()}]"
        )
    st = decode_stake_vault_state(raw)
    st["admin"] = b58encode(st["admin"])
    st["depositToken"] = b58encode(st["depositToken"])
    st["rewarders"] = [b58encode(x) for x in st["rewarders"]]
    st["pda"] = b58encode(pda)
    return st

# get_staking_mint_info(rpc: SolanaRPC, stake_program: str, salt: bytes) -> dict
# Derive staking mint PDA and return SPL mint fields + 'mint' (base58).
def get_staking_mint_info(rpc: SolanaRPC, stake_program: str, salt: bytes):
    vpda, vbump = pda_stake_vault(stake_program, salt)
    mpda, mbump = pda_staking_token(stake_program, vpda)
    raw = rpc.get_account_info_base64(b58encode(mpda))
    if not raw:
        raise RuntimeError(
            f"Staking token mint not found. program={stake_program} mintPda={b58encode(mpda)} "
            f"mintBump={mbump} seeds=['staking-token', vaultPda={b58encode(vpda)}] "
            f"(vaultPdaBump={vbump}, vaultSeeds=['vault-state', salt={salt.hex()}])"
        )
    mint = decode_mint(raw)
    return {"mint": b58encode(mpda), **mint}