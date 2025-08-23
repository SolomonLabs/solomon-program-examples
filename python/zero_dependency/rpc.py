import json, urllib.request

class SolanaRPC:
    def __init__(self, url: str):
        self.url = url

    def _call(self, method: str, params):
        req = urllib.request.Request(self.url, method="POST")
        req.add_header("Content-Type", "application/json")
        data = json.dumps({"jsonrpc":"2.0","id":1,"method":method,"params":params}).encode()
        with urllib.request.urlopen(req, data) as r:
            body = json.loads(r.read())
        if "error" in body and body["error"]:
            raise RuntimeError(f"RPC error: {body['error']}")
        return body["result"]

    def get_account_info_base64(self, addr: str):
        r = self._call("getAccountInfo", [addr, {"encoding":"base64"}])
        v = r.get("value")
        if not v or not v.get("data") or not isinstance(v["data"], list) or not v["data"][0]:
            return None
        import base64
        return base64.b64decode(v["data"][0])
