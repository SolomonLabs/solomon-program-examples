import struct

def skip_disc(b: bytes, size: int = 8) -> bytes:
    if len(b) < size: raise ValueError("disc too small")
    return b[size:]

def u64(b: bytes, off: int): return struct.unpack_from("<Q", b, off)[0], off+8
def u32(b: bytes, off: int): return struct.unpack_from("<I", b, off)[0], off+4
def u8(b: bytes, off: int):  return b[off], off+1

def pk(b: bytes, off: int):  return b[off:off+32], off+32

def vec_pk(b: bytes, off: int):
    ln, off = u32(b, off)
    out = []
    for _ in range(ln):
        x, off = pk(b, off)
        out.append(x)
    return out, off

def decode_vault_state(raw: bytes):
    b = skip_disc(raw); off = 0
    vtm, off = pk(b, off)
    ams, off = vec_pk(b, off)
    rms, off = vec_pk(b, off)
    wds, off = vec_pk(b, off)
    admin, off = pk(b, off)
    bump, off = u8(b, off)
    return {"vaultTokenMint": vtm, "assetManagers": ams, "roleManagers": rms,
            "withdrawAddresses": wds, "admin": admin, "bump": bump}

def decode_exchange_rate(raw: bytes):
    b = skip_disc(raw); off = 0
    asset, off = pk(b, off)
    dep, off = u64(b, off)
    red, off = u64(b, off)
    return {"asset": asset, "depositRate": dep, "redeemRate": red}

def decode_stake_vault_state(raw: bytes):
    b = skip_disc(raw); off = 0
    admin, off = pk(b, off)
    dep, off = pk(b, off)
    vest, off = u64(b, off)
    tot, off = u64(b, off)
    minsh, off = u64(b, off)
    last, off = u32(b, off)
    cool, off = u32(b, off)
    vestp, off = u32(b, off)
    bump, off = u8(b, off)
    rews, off = vec_pk(b, off)
    return {"admin": admin, "depositToken": dep, "vestingAmount": vest, "totalAssets": tot,
            "minShares": minsh, "lastDistributionTime": last, "cooldown": cool,
            "vestingPeriod": vestp, "bump": bump, "rewarders": rews}

def decode_mint(raw: bytes):
    decimals = raw[44]
    is_initialized = raw[45] == 1
    supply = int.from_bytes(raw[36:44], "little")
    has_auth = raw[0] == 1
    mint_auth = raw[4:36] if has_auth else None
    return {"decimals": decimals, "isInitialized": is_initialized, "supply": supply, "mintAuthority": mint_auth}
