import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_lookup_seeded_invite_code():
    """Verify looking up seeded custom interview TECH-101 returns valid metadata."""
    res = client.get("/api/v1/custom-interviews/by-code/TECH-101")
    assert res.status_code == 200
    data = res.json()
    assert data["valid"] is True
    assert data["invite_code"] == "TECH-101"
    assert data["track"] == "tech"
    assert "Architecture & Idempotency" in data["stages"]

def test_lookup_seeded_sales_invite_code():
    """Verify looking up seeded custom interview SALES-202 returns valid metadata."""
    res = client.get("/api/v1/custom-interviews/by-code/SALES-202")
    assert res.status_code == 200
    data = res.json()
    assert data["valid"] is True
    assert data["invite_code"] == "SALES-202"
    assert data["track"] == "sales"
    assert "Objection Handling & Pricing" in data["stages"]

def test_create_custom_interview():
    """Verify an interviewer can create a custom interview with questions and model answers."""
    payload = {
        "title": "Senior Distributed Cache Architect",
        "track": "tech",
        "duration_minutes": 20,
        "questions": [
            {
                "stage": "Cache Consistency",
                "question_text": "How do you handle cache invalidation race conditions under write-heavy workloads?",
                "correct_answer": "I use cache-aside with write-through locks, Redis pub/sub invalidation broadcasts, and short TTL fallback.",
                "key_concepts": ["cache-aside", "write-through", "Redis pub/sub", "TTL"]
            }
        ]
    }
    res = client.post("/api/v1/custom-interviews", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert "invite_code" in data
    assert data["invite_code"].startswith("TECH-")
    assert data["questions_count"] == 1
    
    # Verify lookup by newly created code
    lookup_res = client.get(f"/api/v1/custom-interviews/by-code/{data['invite_code']}")
    assert lookup_res.status_code == 200
    assert lookup_res.json()["valid"] is True

def test_start_custom_interview_by_invite():
    """Verify candidate launching an interview with an invite code seeds questions with reference answers."""
    payload = {
        "invite_code": "TECH-101",
        "candidate_name": "Jordan Test",
        "candidate_email": "jordan@example.com"
    }
    res = client.post("/api/v1/custom-interviews/start", json=payload)
    assert res.status_code == 200
    data = res.json()
    assert "session_id" in data
    assert data["total_stages"] >= 3
    assert "current_question" in data
    assert data["current_question"]["question_text"] is not None

def test_demo_showcase_end_to_end():
    """Verify 1-question Guide Demo Showcase can start, submit answer, end session, and generate a report."""
    start_res = client.post("/api/v1/custom-interviews/start-demo")
    assert start_res.status_code == 200
    session = start_res.json()
    session_id = session["id"]
    question_id = session["current_question"]["id"]
    assert session["total_stages"] == 1

    ans_res = client.post(
        f"/api/v1/interviews/{session_id}/answers",
        json={
            "question_id": question_id,
            "transcript": "Hello, I am demonstrating the AI interview platform to my project guide today.",
            "is_edited": False,
        },
    )
    assert ans_res.status_code == 200
    assert ans_res.json()["next_action"] == "completed"

    end_res = client.post(f"/api/v1/interviews/{session_id}/end")
    assert end_res.status_code == 200
    assert "report_id" in end_res.json()

    rep_res = client.get(f"/api/v1/interviews/{session_id}/report")
    assert rep_res.status_code == 200
    rep = rep_res.json()
    assert rep["session_id"] == session_id
    assert len(rep["qa_history"]) == 1
    assert "demonstrating the AI interview platform" in rep["qa_history"][0]["transcript"]

def test_extract_context_and_rag_grounded_scoring():
    """Verify context doc extraction splits chunks and grounds live rubric scoring."""
    doc_bytes = (
        b"Redis SETNX ensures distributed idempotency across retry storms. "
        b"Always attach a bounded TTL to prevent stale lock leaks. "
        b"Wrap database writes in an atomic transaction before committing."
    )
    ext_res = client.post(
        "/api/v1/custom-interviews/extract-context",
        files={"file": ("architecture_notes.txt", doc_bytes, "text/plain")},
    )
    assert ext_res.status_code == 200
    ext = ext_res.json()
    assert ext["filename"] == "architecture_notes.txt"
    assert ext["chunk_count"] >= 1

    create_res = client.post(
        "/api/v1/custom-interviews",
        json={
            "title": "RAG Grounded Systems Check",
            "track": "tech",
            "duration_minutes": 15,
            "questions": [
                {
                    "stage": "Idempotency & Retries",
                    "question_text": "How do you prevent duplicate writes during retry storms?",
                    "correct_answer": "Use Redis SETNX idempotency keys with bounded TTL and atomic DB transactions.",
                    "key_concepts": ["Redis SETNX", "TTL", "atomic transaction"],
                    "context_filename": ext["filename"],
                    "context_chunks": ext["chunks"],
                }
            ],
        },
    )
    assert create_res.status_code == 200
    invite_code = create_res.json()["invite_code"]

    start_res = client.post(
        "/api/v1/custom-interviews/start",
        json={"invite_code": invite_code, "candidate_name": "RAG Tester"},
    )
    assert start_res.status_code == 200
    session = start_res.json()
    assert session["current_question"]["coding_metadata"]["context_filename"] == "architecture_notes.txt"

    ans_res = client.post(
        f"/api/v1/interviews/{session['id']}/answers",
        json={
            "question_id": session["current_question"]["id"],
            "transcript": "I enforce Redis SETNX idempotency keys with a bounded TTL and wrap DB writes in an atomic transaction.",
            "is_edited": False,
        },
    )
    assert ans_res.status_code == 200
    assert len(ans_res.json()["stage_assessments"]) >= 1
