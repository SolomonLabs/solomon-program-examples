from .base58 import b58decode, b58encode

def to_b58(b: bytes) -> str:
    return b58encode(b)

def from_b58(s: str) -> bytes:
    return b58decode(s)
