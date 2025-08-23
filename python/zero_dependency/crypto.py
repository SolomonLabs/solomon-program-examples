import hashlib

PDA_SUFFIX = b"ProgramDerivedAddress"

P = (1 << 255) - 19  # ed25519 prime

def sha256(data: bytes) -> bytes:
    return hashlib.sha256(data).digest()

def _modinv(a: int, m: int) -> int:
    a %= m
    if a < 0: a += m
    t, nt, r, nr = 0, 1, m, a
    while nr:
        q = r // nr
        t, nt, r, nr = nt, t - q*nt, nr, r - q*nr
    if r > 1: raise ValueError("not invertible")
    if t < 0: t += m
    return t

def _modpow(b: int, e: int, m: int) -> int:
    res = 1
    b %= m
    while e > 0:
        if e & 1: res = (res*b) % m
        e >>= 1
        b = (b*b) % m
    return res

def _is_quad_res(a: int, p: int) -> bool:
    if a == 0: return True
    return _modpow(a, (p-1)//2, p) == 1

def _modsqrta(a: int, p: int) -> int:
    if a == 0: return 0
    x = _modpow(a, (p+3)//8, p)
    if (x*x) % p == a % p:
        return x
    if (x*x) % p == (p - a) % p:
        x = (x * _modpow(2, (p-1)//4, p)) % p
        return x
    raise ValueError("no sqrt")

def _is_valid_ed25519_point(enc_y: bytes, zip215: bool=False) -> bool:
    if len(enc_y) != 32: return False
    y_bytes = bytearray(enc_y)
    sign_x = (y_bytes[31] & 0x80) != 0
    y_bytes[31] &= 0x7F
    y = 0
    for i, v in enumerate(y_bytes):
        y |= (v << (8*i))
    MASK = (1 << 255) - 1
    if y != 0:
        if zip215:
            if y > MASK: return False
        else:
            if y >= P: return False
    # d = -121665/121666 mod p
    d = (-121665 * _modinv(121666, P)) % P
    y2 = (y*y) % P
    u = (y2 - 1) % P
    v = (d*y2 + 1) % P
    try:
        v_inv = _modinv(v, P)
        x2 = (u * v_inv) % P
        if not _is_quad_res(x2, P): return False
        x = _modsqrta(x2, P)
        if not zip215 and x == 0 and sign_x: return False
        x_is_odd = (x & 1) == 1
        if x_is_odd != sign_x:
            _ = P - x  # not used further; existence is enough for PDA check
        return True
    except Exception:
        return False

def find_program_address(seeds: list[bytes], program_id: bytes) -> tuple[bytes, int]:
    if len(program_id) != 32:
        raise ValueError("program id must be 32 bytes")
    total_len = sum(len(s) for s in seeds) + 1 + 32 + len(PDA_SUFFIX)
    buf = bytearray(total_len)
    off = 0
    for s in seeds:
        buf[off:off+len(s)] = s
        off += len(s)
    nonce_off = off
    off += 1
    buf[off:off+32] = program_id; off += 32
    buf[off:off+len(PDA_SUFFIX)] = PDA_SUFFIX
    for nonce in range(255, -1, -1):
        buf[nonce_off] = nonce
        h = sha256(buf)
        if not _is_valid_ed25519_point(h):
            return h, nonce
    raise RuntimeError("no PDA found")
