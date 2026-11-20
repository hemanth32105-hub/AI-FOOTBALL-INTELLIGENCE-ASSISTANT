import json
import sys
from fastapi.testclient import TestClient
from backend.app.main import app


def test_health_endpoint():
    print(f"Testing Health Endpoint using Python {sys.version.split()[0]}...")
    client = TestClient(app)
    response = client.get("/api/health")

    assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    data = response.json()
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
