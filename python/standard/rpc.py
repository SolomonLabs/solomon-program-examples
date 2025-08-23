from solana.rpc.api import Client
from solders.pubkey import Pubkey
from typing import Optional, Dict, Any, Union, List
import base64

def _coerce_data_to_bytes(data: Any) -> Optional[bytes]:
    # solana-py may return:
    #  - [<base64str>, "base64"]
    #  - bytes / bytearray
    #  - list[int] (already decoded bytes)
    if data is None:
        return None
    if isinstance(data, (bytes, bytearray)):
        return bytes(data)
    if isinstance(data, list):
        if len(data) == 0:
            return None
        # Base64 tuple
        if isinstance(data[0], str):
            return base64.b64decode(data[0])
        # list[int] → bytes
        if isinstance(data[0], int):
            return bytes(data)
    if isinstance(data, tuple) and len(data) > 0 and isinstance(data[0], str):
        return base64.b64decode(data[0])
    return None

def _to_pubkey(x: Union[str, Pubkey]) -> Pubkey:
     return x if isinstance(x, Pubkey) else Pubkey.from_string(str(x))

class SolanaRPC:
    def __init__(self, url: str):
        self.client = Client(url)

    def get_account_info_base64(self, address: Union[str, Pubkey]) -> Optional[bytes]:
        resp = self.client.get_account_info(_to_pubkey(address), encoding="base64")
        v = resp.value  # Account | None
        if not v:
            return None
        return _coerce_data_to_bytes(v.data)  # type: ignore[attr-defined]

    def get_account_info_json_parsed(self, address: Union[str, Pubkey]) -> Dict[str, Any]:
        return self.client.get_account_info_json_parsed(_to_pubkey(address)).value  # type: ignore[attr-defined]
 
    def get_multiple_accounts_base64(self, addrs: List[Union[str, Pubkey]]) -> list[Optional[bytes]]:
        resp = self.client.get_multiple_accounts([_to_pubkey(a) for a in addrs], encoding="base64")
        out: list[Optional[bytes]] = []
        for v in resp.value:  # list[Account|None]
            out.append(_coerce_data_to_bytes(v.data) if v else None)  # type: ignore[attr-defined]
        return out
