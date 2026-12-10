import os
import subprocess
import sys
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND_DIR))

os.environ["FLASK_SECRET_KEY"] = "test-only-secret"
os.environ["FLASK_DEBUG"] = "True"
os.environ["CORS_ORIGINS"] = "http://localhost:5000"

from app import create_app


class SecurityHeadersTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = create_app()
        cls.client = cls.app.test_client()

    def test_security_headers_are_present(self):
        response = self.client.get("/")

        self.assertEqual(response.headers["X-Content-Type-Options"], "nosniff")
        self.assertEqual(response.headers["X-Frame-Options"], "DENY")
        self.assertEqual(
            response.headers["Referrer-Policy"],
            "strict-origin-when-cross-origin",
        )
        self.assertIn("no-store", response.headers["Cache-Control"])
        response.close()

    def test_credentialed_cors_allows_configured_origin_only(self):
        allowed = self.client.get("/", headers={"Origin": "http://localhost:5000"})
        blocked = self.client.get("/", headers={"Origin": "https://untrusted.example"})

        self.assertEqual(
            allowed.headers["Access-Control-Allow-Origin"],
            "http://localhost:5000",
        )
        self.assertNotIn("Access-Control-Allow-Origin", blocked.headers)
        allowed.close()
        blocked.close()

    def test_api_responses_are_not_cached(self):
        response = self.client.get("/api/not-a-route")

        self.assertEqual(response.status_code, 404)
        self.assertIn("no-store", response.headers["Cache-Control"])
        response.close()

    def test_session_cookie_security_settings(self):
        self.assertTrue(self.app.config["SESSION_COOKIE_HTTPONLY"])
        self.assertEqual(self.app.config["SESSION_COOKIE_SAMESITE"], "Lax")

    def test_short_secret_is_rejected_when_debug_is_disabled(self):
        env = os.environ.copy()
        env["FLASK_SECRET_KEY"] = "short"
        env["FLASK_DEBUG"] = "False"
        script = f"import sys; sys.path.insert(0, {str(BACKEND_DIR)!r}); import config"

        result = subprocess.run(
            [sys.executable, "-c", script],
            env=env,
            capture_output=True,
            text=True,
            check=False,
        )

        self.assertNotEqual(result.returncode, 0)
        self.assertIn("FLASK_SECRET_KEY", result.stderr)


if __name__ == "__main__":
    unittest.main()
