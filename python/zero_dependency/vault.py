# Zero-dependency vault helpers: PDA derivation and account decoding (no web3/anchor).

from typing import Any, Dict, Tuple
from .rpc import SolanaRPC
from .base58 import b58decode, b58encode
from .crypto import find_program_address
from .decoder import decode_vault_state, decode_exchange_rate

# pda_vault_state(program_id_b58: str) -> tuple[bytes, int]
# Seed: ['vault-state']; returns (pda, bump).
def pda_vault_state(program_id_b58: str) -> Tuple[bytes, int]:
    pid = b58decode(program_id_b58)
    return find_program_address([b"vault-state"], pid)

# pda_exchange_rate(program_id_b58: str, asset_mint_b58: str) -> tuple[bytes, int]
# Seed: ['exchange-rate', asset_mint]; returns (pda, bump).
def pda_exchange_rate(program_id_b58: str, asset_mint_b58: str) -> Tuple[bytes, int]:
    pid = b58decode(program_id_b58)
    mint = b58decode(asset_mint_b58)
    return find_program_address([b"exchange-rate", mint], pid)

# get_vault_state(rpc: SolanaRPC, program_id: str) -> dict
# Fetch & decode vault state; all pubkeys are returned as base58 strings.
def get_vault_state(rpc: SolanaRPC, program_id: str) -> Dict[str, Any]:
    pda, bump = pda_vault_state(program_id)
    raw = rpc.get_account_info_base64(b58encode(pda))
    if not raw:
        raise RuntimeError(
            f"Vault state not found. program={program_id} pda={b58encode(pda)} bump={bump} seeds=['vault-state']"
        )
    st = decode_vault_state(raw)
    st["vaultTokenMint"] = b58encode(st["vaultTokenMint"])
    st["admin"] = b58encode(st["admin"])
    st["assetManagers"] = [b58encode(x) for x in st["assetManagers"]]
    st["roleManagers"] = [b58encode(x) for x in st["roleManagers"]]
    st["withdrawAddresses"] = [b58encode(x) for x in st["withdrawAddresses"]]
    return st

# get_exchange_rate_for_asset(rpc: SolanaRPC, program_id: str, asset_mint: str) -> dict
# Fetch & decode one exchange-rate account for the given asset mint.
def get_exchange_rate_for_asset(rpc: SolanaRPC, program_id: str, asset_mint: str):
    pda, bump = pda_exchange_rate(program_id, asset_mint)
    raw = rpc.get_account_info_base64(b58encode(pda))
    if not raw:
        raise RuntimeError(
            f"Exchange rate account not found. program={program_id} assetMint={asset_mint} "
            f"pda={b58encode(pda)} bump={bump} seeds=['exchange-rate', <asset_mint>]"
        )
    rate = decode_exchange_rate(raw)
    rate["asset"] = b58encode(rate["asset"])
    return rate