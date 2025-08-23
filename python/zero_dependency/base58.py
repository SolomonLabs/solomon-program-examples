ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"

def b58encode(b: bytes) -> str:
    n = 0
    for x in b:
        n = (n << 8) | x
    out = ""
    while n > 0:
        n, r = divmod(n, 58)
        out = ALPHABET[r] + out
    pad = 0
    for x in b:
        if x == 0: pad += 1
        else: break
    return ("1"*pad) + (out if out else "1")

def b58decode(s: str) -> bytes:
    n = 0
    for ch in s:
        i = ALPHABET.find(ch)
        if i == -1:
            raise ValueError("invalid base58 char")
        n = n*58 + i
    out = bytearray()
    while n > 0:
        n, r = divmod(n, 256)
        out.insert(0, r)
    pad = 0
    for ch in s:
        if ch == "1": pad += 1
        else: break
    return bytes([0]*pad) + bytes(out)
