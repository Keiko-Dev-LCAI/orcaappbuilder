"""Downloadable templates must not invent a price or take a copycat coin."""
import importlib.util
import io
import json
import os
import sys
import threading
import time
import unittest
from http.server import HTTPServer
from unittest.mock import patch

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "templates"))
os.environ.setdefault("DATA_DIR", "/tmp/app3-tpl-data")
os.environ.setdefault("OWNER_WALLET", "0x" + "22" * 20)
os.makedirs(os.environ["DATA_DIR"], exist_ok=True)
NAME = os.environ.get("TEMPLATE_PRICE")
SENTENCE = "price not available, try again"
COPY = "0x" + "ab" * 20
WALLET = "0x" + "11" * 20
TX = "0x" + "cd" * 32


class Resp(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


def load(name):
    folder = os.path.join(ROOT, name)
    sys.path.insert(0, folder)
    os.chdir(folder)
    spec = importlib.util.spec_from_file_location("tpl_" + name, os.path.join(folder, "server.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def down_or_copy(token):
    def opener(req, timeout=8):
        url = getattr(req, "full_url", "")
        if "coingecko" in url and "lightchain-ai" in url:
            return Resp(b'{"lightchain-ai":{"usd":"Infinity"}}')
        if "coingecko" in url:
            raise OSError("down")
        if "dex/tokens/" in url:
            body = {
                "pairs": [
                    {"baseToken": {"symbol": "LCAI", "address": COPY}, "priceUsd": "5"},
                    {"baseToken": {"symbol": "OTHER", "address": token}, "priceUsd": "0.0009"},
                ]
            }
            return Resp(json.dumps(body).encode())
        raise OSError("down")

    return opener


def patch_open(mod, side):
    if hasattr(mod, "_urllib_req"):
        return patch.object(mod._urllib_req, "urlopen", side_effect=side)
    if hasattr(mod, "urllib_req"):
        return patch.object(mod.urllib_req, "urlopen", side_effect=side)
    import urllib.request as ureq
    return patch.object(ureq, "urlopen", side_effect=side)


def price_fn(mod):
    return mod.get_lcai_price if hasattr(mod, "get_lcai_price") else mod._get_lcai_price_usd


def token_of(mod):
    return mod._LCAI_PRICE_TOKEN


class One(unittest.TestCase):
    def test_copycat_and_hour(self):
        mod = load(NAME)
        fn = price_fn(mod)
        token = token_of(mod)
        mod._lcai_price_cache["price"] = None
        mod._lcai_price_cache["ts"] = 0
        with patch_open(mod, down_or_copy(token)):
            got = fn()
        self.assertEqual(got, 0.0009)
        mod._lcai_price_cache["price"] = 0.0009
        mod._lcai_price_cache["ts"] = time.time() - 1000
        with patch_open(mod, lambda req, timeout=8: (_ for _ in ()).throw(OSError("down"))):
            self.assertEqual(fn(), 0.0009)
        mod._lcai_price_cache["ts"] = time.time() - 4000
        with patch_open(mod, lambda req, timeout=8: (_ for _ in ()).throw(OSError("down"))):
            self.assertIsNone(fn())


def big_tx(owner):
    return {
        "from": WALLET,
        "to": owner,
        "value": hex(200 * 10 ** 18),
        "blockNumber": "0x1",
    }


class Routes(unittest.TestCase):
    def test_route(self):
        mod = load(NAME)
        fn = price_fn(mod)
        token = token_of(mod)
        owner = os.environ["OWNER_WALLET"]
        with patch_open(mod, lambda req, timeout=8: (_ for _ in ()).throw(OSError("down"))):
            mod._lcai_price_cache["price"] = None
            mod._lcai_price_cache["ts"] = 0
            self.assertIsNone(fn())
            if NAME == "lightweather":
                client = mod.app.test_client()
                res = client.get("/api/lw/price")
                self.assertEqual(res.status_code, 503)
                self.assertIn(SENTENCE, res.get_json()["error"])
                with patch.object(mod, "lightchain_rpc", return_value={"result": big_tx(owner)}):
                    paid = client.post("/api/lw/verify-subscription", json={"wallet": WALLET, "tx_hash": TX})
                self.assertEqual(paid.status_code, 503)
                self.assertIn(SENTENCE, paid.get_json()["error"])
                row = mod.get_db().execute("SELECT wallet FROM subscriptions").fetchone()
                self.assertIsNone(row)
            elif NAME == "binai":
                client = mod.app.test_client()
                res = client.get("/api/price")
                self.assertEqual(res.status_code, 503)
                self.assertIn(SENTENCE, res.get_json()["error"])
                paid = client.post("/api/verify-subscription", json={"wallet": WALLET, "tx_hash": TX})
                self.assertEqual(paid.status_code, 503)
                row = mod.get_db().execute("SELECT wallet FROM subscriptions").fetchone()
                self.assertIsNone(row)
            elif NAME == "lightjury":
                mod.AIVM_READY = True
                with patch.object(mod.jury, "screen_for_safety", return_value=(False, None)), \
                     patch.object(mod, "lightchain_rpc", return_value=big_tx(owner)):
                    client = mod.app.test_client()
                    res = client.post("/api/dispute", json={
                        "situation": "The bill was wrong and I want a fair look.",
                        "wallet": WALLET,
                        "tx_hash": TX,
                        "currency": "lcai",
                    })
                self.assertEqual(res.status_code, 503)
                self.assertIn(SENTENCE, res.get_json()["error"])
                self.assertNotIn(TX, mod._lcai_used)
            elif NAME == "lightstudio":
                mod._jobs["job1"] = {"modality": "image", "usd": 0.5, "unlocked": False}
                with patch.object(mod, "lightchain_rpc", return_value=big_tx(owner)):
                    client = mod.app.test_client()
                    res = client.post("/api/unlock", json={
                        "job_id": "job1", "wallet": WALLET, "tx_hash": TX, "currency": "lcai",
                    })
                self.assertEqual(res.status_code, 503)
                self.assertIn(SENTENCE, res.get_json()["error"])
                self.assertNotIn(TX, mod._lcai_used)
            elif NAME == "scexplainer":
                httpd = HTTPServer(("127.0.0.1", 0), mod.Handler)
                port = httpd.server_address[1]
                threading.Thread(target=httpd.serve_forever, daemon=True).start()
                try:
                    import http.client
                    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
                    conn.request("GET", "/api/lcai-price")
                    res = conn.getresponse()
                    body = json.loads(res.read().decode())
                    self.assertEqual(res.status, 503)
                    self.assertIn(SENTENCE, body["error"])
                finally:
                    httpd.shutdown()


if __name__ == "__main__":
    if not NAME:
        raise SystemExit("TEMPLATE_PRICE is not set")
    suite = unittest.defaultTestLoader.loadTestsFromModule(sys.modules[__name__])
    result = unittest.TextTestRunner(verbosity=1).run(suite)
    if not result.wasSuccessful():
        raise SystemExit(1)
    print("TEMPLATE PRICE OK")
