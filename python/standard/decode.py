from typing import Tuple, List
import struct

def skip_disc(b: bytes, size: int = 8) -> bytes:
    if len(b) < size:
        raise ValueError("data too short for discriminator")
    return b[size:]

def read_u64_le(b: bytes, off: int) -> Tuple[int, int]:
    return struct.unpack_from("<Q", b, off)[0], off + 8

def read_u32_le(b: bytes, off: int) -> Tuple[int, int]:
    return struct.unpack_from("<I", b, off)[0], off + 4

def read_u8(b: bytes, off: int) -> Tuple[int, int]:
    return b[off], off + 1

def read_pubkey(b: bytes, off: int) -> Tuple[bytes, int]:
    return b[off:off+32], off + 32

def read_vec_pubkey(b: bytes, off: int) -> Tuple[List[bytes], int]:
    ln, off = read_u32_le(b, off)
    out: List[bytes] = []
    for _ in range(ln):
        pk, off = read_pubkey(b, off)
        out.append(pk)
    return out, off

def decode_vault_state(b64_raw: bytes):
    b = skip_disc(b64_raw)
    off = 0
    vault_token_mint, off = read_pubkey(b, off)
    asset_mgrs, off = read_vec_pubkey(b, off)
    role_mgrs, off  = read_vec_pubkey(b, off)
    withdraw_addrs, off = read_vec_pubkey(b, off)
    admin, off = read_pubkey(b, off)
    bump_b, off = b[off:off+1], off+1
    return {
        "vaultTokenMint": vault_token_mint,
        "assetManagers": asset_mgrs,
        "roleManagers": role_mgrs,
        "withdrawAddresses": withdraw_addrs,
        "admin": admin,
        "bump": bump_b[0]
    }

def decode_exchange_rate(b64_raw: bytes):
    b = skip_disc(b64_raw)
    off = 0
    asset, off = read_pubkey(b, off)
    deposit_rate, off = read_u64_le(b, off)
    redeem_rate, off = read_u64_le(b, off)
    return {"asset": asset, "depositRate": deposit_rate, "redeemRate": redeem_rate}

def decode_stake_vault_state(b64_raw: bytes):
    b = skip_disc(b64_raw)
    off = 0
    admin, off = read_pubkey(b, off)
    deposit_token, off = read_pubkey(b, off)
    vesting_amount, off = read_u64_le(b, off)
    total_assets, off = read_u64_le(b, off)
    min_shares, off = read_u64_le(b, off)
    last_dist, off = read_u32_le(b, off)
    cooldown, off = read_u32_le(b, off)
    vesting_period, off = read_u32_le(b, off)
    bump, off = read_u8(b, off)
    rewarders, off = read_vec_pubkey(b, off)
    return {
        "admin": admin,
        "depositToken": deposit_token,
        "vestingAmount": vesting_amount,
        "totalAssets": total_assets,
        "minShares": min_shares,
        "lastDistributionTime": last_dist,
        "cooldown": cooldown,
        "vestingPeriod": vesting_period,
        "bump": bump,
        "rewarders": rewarders
    }

def decode_mint(data: bytes):
    # SPL Mint (no pack): offset mapping matching your TS example
    decimals = data[44]
    is_initialized = data[45] == 1
    supply = int.from_bytes(data[36:44], "little")
    # optional mint authority flag at 0..3; bytes 4..36 pubkey when present
    has_auth = data[0] == 1
    mint_auth = data[4:36] if has_auth else None
    return {"decimals": decimals, "isInitialized": is_initialized, "supply": supply, "mintAuthority": mint_auth}
