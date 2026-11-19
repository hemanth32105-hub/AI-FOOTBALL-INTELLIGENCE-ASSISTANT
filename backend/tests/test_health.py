import asyncio
import json
import sys
from backend.app.main import app


def test_health_endpoint():
    print(f"Testing Health Endpoint using Python {sys.version.split()[0]}...")
    res_status = None
    body_chunks = []

    async def run():
        nonlocal res_status
        scope = {
            "type": "http",
            "asgi": {"version": "3.0"},
            "http_version": "1.1",
            "method": "GET",
            "scheme": "http",
            "path": "/api/health",
            "raw_path": b"/api/health",
            "query_string": b"",
            "headers": [(b"host", b"localhost:8000")],
            "server": ("127.0.0.1", 8000),
        }

        async def receive():
            return {"type": "http.request", "body": b"", "more_body": False}

        async def send(message):
            nonlocal res_status
            if message["type"] == "http.response.start":
                res_status = message["status"]
            elif message["type"] == "http.response.body":
                body_chunks.append(message.get("body", b""))

        await app(scope, receive, send)

    asyncio.run(run())

    assert res_status == 200, f"Expected 200, got {res_status}"
    body = b"".join(body_chunks).decode("utf-8")
    data = json.loads(body)
    assert data["status"] == "healthy", f"Expected healthy status, got {data}"
    assert data["app"] == "AI Football Intelligence API"

    print("SUCCESS: Health endpoint test passed with status 200!")
    print("Response payload:", json.dumps(data, indent=2))
    return True


import unittest


class TestHealthEndpoint(unittest.TestCase):
    def test_health_endpoint_testcase(self):
        self.assertTrue(test_health_endpoint())


if __name__ == "__main__":
    unittest.main()
