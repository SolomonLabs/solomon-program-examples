from solders.pubkey import Pubkey
from typing import Union

def _pk_bytes(x: Union[str, Pubkey]) -> bytes:
    return bytes(x) if isinstance(x, Pubkey) else bytes(Pubkey.from_string(x))

def pda_vault_state(vault_program: str) -> tuple[Pubkey, int]:
    return Pubkey.find_program_address([b"vault-state"], Pubkey.from_string(vault_program))

def pda_exchange_rate(vault_program: str, asset_mint: str) -> tuple[Pubkey, int]:
    return Pubkey.find_program_address([b"exchange-rate", _pk_bytes(asset_mint)],
                                       Pubkey.from_string(vault_program))

def pda_stake_vault(stake_program: str, salt: bytes) -> tuple[Pubkey, int]:
    return Pubkey.find_program_address([b"vault-state", salt], Pubkey.from_string(stake_program))

def pda_staking_token(stake_program: str, vault_pda: Pubkey) -> tuple[Pubkey, int]:
    return Pubkey.find_program_address([b"staking-token", _pk_bytes(vault_pda)],
                                       Pubkey.from_string(stake_program))
