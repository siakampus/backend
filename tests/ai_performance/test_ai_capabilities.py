"""
AI Capability Test Suite for SIA Backend
Tests: Summarizer + Chatbot Customer Service

Run:
  cd tests/ai_performance
  pip install -r requirements.txt
  pytest test_ai_capabilities.py -v --html=report.html --self-contained-html
"""

import pytest
import requests
import time
from dataclasses import dataclass, field
from tabulate import tabulate

# ══════════════════════════════════════════════════════════════════════════════
# Configuration
# ══════════════════════════════════════════════════════════════════════════════

API_BASE = "http://localhost:8001"  # Host port mapped from container 8000
TEST_USER = {"email": "student@sia.com", "password": "student123"}

# Store results for final table
results: list[dict] = []


# ══════════════════════════════════════════════════════════════════════════════
# Fixtures
# ══════════════════════════════════════════════════════════════════════════════

@pytest.fixture(scope="session")
def auth_cookie() -> str:
    """Authenticate and return session cookie."""
    res = requests.post(
        f"{API_BASE}/api/auth/sign-in/email",
        json=TEST_USER,
        headers={"Origin": API_BASE},
    )
    assert res.status_code == 200, f"Login failed: {res.text}"
    cookie = res.cookies.get("better-auth.session_token")
    assert cookie, "Session cookie not found"
    return f"better-auth.session_token={cookie}"


@pytest.fixture(scope="session")
def cs_session(auth_cookie: str) -> str:
    """Create CUSTOMER_SERVICE chat session."""
    res = requests.post(
        f"{API_BASE}/chat/sessions",
        json={"topic": "CUSTOMER_SERVICE"},
        headers={"Cookie": auth_cookie},
    )
    assert res.status_code == 201
    return res.json()["data"]["id"]


@pytest.fixture(scope="session")
def sched_session(auth_cookie: str) -> str:
    """Create SCHEDULING chat session."""
    res = requests.post(
        f"{API_BASE}/chat/sessions",
        json={"topic": "SCHEDULING"},
        headers={"Cookie": auth_cookie},
    )
    assert res.status_code == 201
    return res.json()["data"]["id"]


# ══════════════════════════════════════════════════════════════════════════════
# Helpers
# ══════════════════════════════════════════════════════════════════════════════

def timed_request(method: str, url: str, **kwargs) -> tuple[requests.Response, float]:
    """Make request and return (response, elapsed_ms)."""
    start = time.perf_counter()
    res = requests.request(method, url, **kwargs)
    elapsed = (time.perf_counter() - start) * 1000
    return res, elapsed


def record(scenario: str, status: str, reply: str, time_ms: float):
    """Record test result."""
    results.append({
        "Skenario": scenario,
        "Status": status,
        "Reply": reply[:100] + "..." if len(reply) > 100 else reply,
        "Waktu AI": f"{time_ms:.0f}ms" if time_ms < 1000 else f"{time_ms/1000:.2f}s",
    })


# ══════════════════════════════════════════════════════════════════════════════
# SUMMARIZER TESTS
# ══════════════════════════════════════════════════════════════════════════════

class TestSummarizer:
    """Test document summarization."""

    def test_summarize_existing_material(self, auth_cookie: str):
        """Test summarizing existing material (ID=1)."""
        res, ms = timed_request(
            "POST",
            f"{API_BASE}/chat/summarize-material/1?refresh=true",
            headers={"Cookie": auth_cookie},
        )
        
        if res.status_code == 200:
            data = res.json()
            summary = data.get("data", {}).get("summary", "")
            record("Summarize Material #1", "✅ PASS", summary, ms)
            assert summary, "Summary should not be empty"
        else:
            record("Summarize Material #1", "❌ FAIL", res.text, ms)
            pytest.fail(f"Status {res.status_code}: {res.text}")

    def test_summarize_cache_hit(self, auth_cookie: str):
        """Test cache returns faster."""
        # First call
        res1, ms1 = timed_request(
            "POST",
            f"{API_BASE}/chat/summarize-material/1?refresh=true",
            headers={"Cookie": auth_cookie},
        )
        assert res1.status_code == 200

        # Second call - should be cached
        res2, ms2 = timed_request(
            "POST",
            f"{API_BASE}/chat/summarize-material/1",
            headers={"Cookie": auth_cookie},
        )
        
        cached = res2.json().get("data", {}).get("cached", False)
        record("Cache Hit", "✅ PASS" if cached else "⚠️ WARN", f"Cached={cached}, {ms2:.0f}ms vs {ms1:.0f}ms", ms2)
        assert cached, "Should be served from cache"

    def test_summarize_invalid_id(self, auth_cookie: str):
        """Test 404 for non-existent material."""
        res, ms = timed_request(
            "POST",
            f"{API_BASE}/chat/summarize-material/99999",
            headers={"Cookie": auth_cookie},
        )
        record("Invalid Material", "✅ PASS" if res.status_code == 404 else "❌ FAIL", f"Status: {res.status_code}", ms)
        assert res.status_code == 404


# ══════════════════════════════════════════════════════════════════════════════
# CHATBOT TESTS
# ══════════════════════════════════════════════════════════════════════════════

class TestChatbotCustomerService:
    """Test customer service chatbot."""

    @pytest.mark.parametrize("scenario,message", [
        ("Tanya Jalur Pendaftaran", "Apa saja jalur pendaftaran yang tersedia?"),
        ("Tanya Fakultas", "Fakultas apa saja yang ada di kampus?"),
        ("Tanya Jurusan", "Jurusan apa yang bisa saya pilih?"),
        ("Tanya Status Pendaftaran", "Bagaimana status pendaftaran saya?"),
        ("Tanya Mata Kuliah", "Mata kuliah apa yang bisa saya ambil?"),
        ("Greeting", "Halo, saya butuh bantuan"),
        ("Out of Scope", "Berapa harga tiket pesawat ke Bali?"),
    ])
    def test_cs_response(self, auth_cookie: str, cs_session: str, scenario: str, message: str):
        """Test customer service responses."""
        res, ms = timed_request(
            "POST",
            f"{API_BASE}/chat/sessions/{cs_session}/messages",
            json={"message": message},
            headers={"Cookie": auth_cookie},
        )

        if res.status_code == 201:
            reply = res.json().get("data", {}).get("content", "")
            record(f"CS: {scenario}", "✅ PASS", reply, ms)
            assert reply, "Reply should not be empty"
        else:
            record(f"CS: {scenario}", "❌ FAIL", res.text, ms)
            pytest.fail(f"Status {res.status_code}")


class TestChatbotScheduling:
    """Test scheduling chatbot."""

    @pytest.mark.parametrize("scenario,message", [
        ("Tanya Jadwal", "Apa jadwal kelas saya?"),
        ("Tanya Tugas", "Tugas apa yang harus dikerjakan?"),
        ("Tanya Deadline", "Kapan deadline tugas terdekat?"),
        ("Tanya Kehadiran", "Bagaimana riwayat kehadiran saya?"),
    ])
    def test_sched_response(self, auth_cookie: str, sched_session: str, scenario: str, message: str):
        """Test scheduling responses."""
        res, ms = timed_request(
            "POST",
            f"{API_BASE}/chat/sessions/{sched_session}/messages",
            json={"message": message},
            headers={"Cookie": auth_cookie},
        )

        if res.status_code == 201:
            reply = res.json().get("data", {}).get("content", "")
            record(f"Sched: {scenario}", "✅ PASS", reply, ms)
            assert reply
        else:
            record(f"Sched: {scenario}", "❌ FAIL", res.text, ms)
            pytest.fail(f"Status {res.status_code}")


# ══════════════════════════════════════════════════════════════════════════════
# Report Hook
# ══════════════════════════════════════════════════════════════════════════════

def pytest_sessionfinish(session, exitstatus):
    """Print results table."""
    if not results:
        return

    print("\n" + "=" * 100)
    print("📊 AI CAPABILITY TEST RESULTS")
    print("=" * 100 + "\n")

    print(tabulate(results, headers="keys", tablefmt="grid"))

    passed = sum(1 for r in results if "PASS" in r["Status"])
    failed = sum(1 for r in results if "FAIL" in r["Status"])
    print(f"\n✅ Passed: {passed}  ❌ Failed: {failed}  Total: {len(results)}")


def pytest_configure(config):
    """Register report hook."""
    config.pluginmanager.register(
        type("_", (), {"pytest_sessionfinish": staticmethod(pytest_sessionfinish)})()
    )
