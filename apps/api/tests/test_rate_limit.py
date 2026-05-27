"""
Tests for T-09 — Rate limiting middleware.

Uses FastAPI's TestClient with an *in-memory* rate-limit store so no Redis
instance is needed.  Each test creates an isolated app/limiter pair to avoid
state leaking between test cases.
"""
from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.testclient import TestClient
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIASGIMiddleware
from slowapi.util import get_remote_address

from api.core.rate_limit import (
    _parse_retry_after,
    get_user_or_ip_key,
    rate_limit_exceeded_handler,
)

# ---------------------------------------------------------------------------
# Factory — builds a minimal FastAPI app with configurable limits
# ---------------------------------------------------------------------------


def make_test_app(
    login_limit: str = "3/minute",
    upload_limit: str = "2/minute",
    default_limit: str = "5/minute",
) -> TestClient:
    """
    Return a ``TestClient`` backed by a fresh in-memory rate limiter.
    Each call creates an independent instance so test cases don't share state.
    """
    test_limiter = Limiter(
        key_func=get_remote_address,
        storage_uri="memory://",
        default_limits=[default_limit],
    )

    app = FastAPI()
    app.state.limiter = test_limiter
    app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)
    app.add_middleware(SlowAPIASGIMiddleware)

    # --- endpoints that mirror the real routes ---

    @app.post("/api/auth/login")
    @test_limiter.limit(login_limit)
    async def _login(request: Request):  # noqa: RUF029
        return {"ok": True}

    @app.post("/api/admin/upload")
    @test_limiter.limit(upload_limit, key_func=get_user_or_ip_key)
    async def _upload(request: Request):  # noqa: RUF029
        return {"ok": True}

    @app.get("/api/prompts")
    async def _list_prompts(request: Request):  # noqa: RUF029
        return {"items": []}

    return TestClient(app, raise_server_exceptions=False)


# ---------------------------------------------------------------------------
# Login rate-limit (10/min/IP in production; 3/min in tests)
# ---------------------------------------------------------------------------


class TestLoginRateLimit:
    def test_requests_under_limit_succeed(self):
        client = make_test_app(login_limit="3/minute")
        for _ in range(3):
            resp = client.post("/api/auth/login")
            assert resp.status_code == 200, resp.text

    def test_exceeding_limit_returns_429(self):
        client = make_test_app(login_limit="3/minute")
        for _ in range(3):
            client.post("/api/auth/login")
        resp = client.post("/api/auth/login")
        assert resp.status_code == 429

    def test_429_includes_retry_after_header(self):
        client = make_test_app(login_limit="3/minute")
        for _ in range(4):
            resp = client.post("/api/auth/login")
        assert resp.status_code == 429
        assert "retry-after" in resp.headers, "Retry-After header must be present"

    def test_retry_after_is_positive_integer(self):
        client = make_test_app(login_limit="3/minute")
        for _ in range(4):
            resp = client.post("/api/auth/login")
        assert resp.status_code == 429
        retry_after = int(resp.headers["retry-after"])
        assert retry_after > 0

    def test_429_json_body_has_code_field(self):
        client = make_test_app(login_limit="3/minute")
        for _ in range(4):
            resp = client.post("/api/auth/login")
        assert resp.status_code == 429
        body = resp.json()
        assert body["code"] == "RATE_LIMIT_EXCEEDED"

    def test_429_json_body_has_message_field(self):
        client = make_test_app(login_limit="3/minute")
        for _ in range(4):
            resp = client.post("/api/auth/login")
        assert resp.status_code == 429
        body = resp.json()
        assert "message" in body
        assert len(body["message"]) > 0

    def test_429_json_body_has_detail_field(self):
        client = make_test_app(login_limit="3/minute")
        for _ in range(4):
            resp = client.post("/api/auth/login")
        assert resp.status_code == 429
        body = resp.json()
        assert "detail" in body


# ---------------------------------------------------------------------------
# Upload rate-limit (10/min/user in production; 2/min in tests)
# ---------------------------------------------------------------------------


class TestUploadRateLimit:
    def test_requests_under_limit_succeed(self):
        client = make_test_app(upload_limit="2/minute")
        for _ in range(2):
            resp = client.post("/api/admin/upload")
            assert resp.status_code == 200

    def test_exceeding_limit_returns_429(self):
        client = make_test_app(upload_limit="2/minute")
        for _ in range(2):
            client.post("/api/admin/upload")
        resp = client.post("/api/admin/upload")
        assert resp.status_code == 429

    def test_429_includes_retry_after_header(self):
        client = make_test_app(upload_limit="2/minute")
        for _ in range(3):
            resp = client.post("/api/admin/upload")
        assert resp.status_code == 429
        assert "retry-after" in resp.headers

    def test_retry_after_positive_integer(self):
        client = make_test_app(upload_limit="2/minute")
        for _ in range(3):
            resp = client.post("/api/admin/upload")
        assert resp.status_code == 429
        retry_after = int(resp.headers["retry-after"])
        assert retry_after > 0

    def test_429_json_structure(self):
        client = make_test_app(upload_limit="2/minute")
        for _ in range(3):
            resp = client.post("/api/admin/upload")
        assert resp.status_code == 429
        body = resp.json()
        assert body["code"] == "RATE_LIMIT_EXCEEDED"
        assert "message" in body


# ---------------------------------------------------------------------------
# Default rate-limit (200/min/IP in production; 5/min in tests)
# ---------------------------------------------------------------------------


class TestDefaultRateLimit:
    def test_default_limit_applied_to_all_routes(self):
        """The SlowAPIMiddleware default limit applies to all endpoints."""
        client = make_test_app(default_limit="3/minute")
        for _ in range(3):
            resp = client.get("/api/prompts")
            assert resp.status_code == 200
        resp = client.get("/api/prompts")
        assert resp.status_code == 429

    def test_default_limit_429_retry_after(self):
        client = make_test_app(default_limit="3/minute")
        for _ in range(4):
            resp = client.get("/api/prompts")
        assert resp.status_code == 429
        assert "retry-after" in resp.headers


# ---------------------------------------------------------------------------
# _parse_retry_after unit tests
# ---------------------------------------------------------------------------


class TestParseRetryAfter:
    def test_minute_window_returns_60(self):
        assert _parse_retry_after("10 per 1 minute") == 60

    def test_second_window_returns_1(self):
        assert _parse_retry_after("5 per 1 second") == 1

    def test_hour_window_returns_3600(self):
        assert _parse_retry_after("100 per 1 hour") == 3600

    def test_empty_string_defaults_to_60(self):
        assert _parse_retry_after("") == 60

    def test_unknown_string_defaults_to_60(self):
        assert _parse_retry_after("some unknown limit description") == 60

    def test_case_insensitive(self):
        assert _parse_retry_after("10 Per 1 MINUTE") == 60
        assert _parse_retry_after("5 PER 1 SECOND") == 1
        assert _parse_retry_after("3 per 1 HOUR") == 3600
