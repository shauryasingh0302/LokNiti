import os

os.environ["LOKNITI_REPOSITORY"] = "memory"

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_challenge_to_project_flow() -> None:
    challenge_response = client.post(
        "/api/v1/challenges",
        json={
            "title": "Broken village handpump",
            "description": "The handpump has stopped supplying clean water to forty families.",
            "language": "hi",
            "reporter_name": "Asha Devi",
            "reporter_phone": "9876543210",
            "location": {"district": "Dumka", "locality": "Barwadih"},
            "media_urls": ["https://example.org/handpump.jpg"],
        },
    )
    assert challenge_response.status_code == 201
    challenge = challenge_response.json()
    assert challenge["analysis"]["domain"] == "water_management"

    project_response = client.post(
        "/api/v1/projects",
        json={
            "challenge_id": challenge["id"],
            "title": "Solar-assisted handpump restoration",
            "institution": "BIT Mesra",
            "faculty_lead": "Dr. Meera Sinha",
            "student_team": ["Ankit", "Riya", "Sonal"],
            "academic_credits": 6,
            "requested_budget": 240000,
        },
    )
    assert project_response.status_code == 401
    assert project_response.json()["detail"] == "Authentication required"


def test_auth_me_requires_session() -> None:
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401


def test_nearby_similar_challenge_is_sent_to_review() -> None:
    payload = {
        "title": "Broken handpump near village school",
        "description": "The broken handpump near the school has no clean water for children.",
        "language": "hi",
        "location": {"district": "Khunti", "locality": "Murhu", "latitude": 23.2140, "longitude": 85.2260},
        "media_urls": [],
    }
    first = client.post("/api/v1/challenges", json=payload)
    second = client.post("/api/v1/challenges", json={
        **payload,
        "title": "Village school handpump is broken",
        "description": "The handpump near the village school is broken and children have no clean water.",
        "location": {**payload["location"], "latitude": 23.2142, "longitude": 85.2261},
    })
    assert first.status_code == 201
    assert second.status_code == 201
    analysis = second.json()["analysis"]
    assert analysis["duplicate_of"] == first.json()["id"]
    assert analysis["needs_manual_review"] is True


def test_academic_workspace_requires_an_approved_role() -> None:
    project_id = "11111111-1111-1111-1111-111111111111"
    assert client.get(f"/api/v1/projects/{project_id}/workspace").status_code == 401
    assert client.post(f"/api/v1/projects/{project_id}/tasks", json={"title": "Survey the site"}).status_code == 401
    assert client.get(f"/api/v1/projects/{project_id}/prior-art", params={"query": "solar water purifier"}).status_code == 401


def test_marketplace_writes_require_roles() -> None:
    assert client.post("/api/v1/marketplace/partners", json={"name": "Example Labs", "sector": "Water"}).status_code == 401
    assert client.post("/api/v1/funding/projects/11111111-1111-1111-1111-111111111111/pledges",
                       json={"amount": 10000, "pledger_name": "Example CSR"}).status_code == 401


def test_governance_and_raw_media_require_authentication() -> None:
    entity = "11111111-1111-1111-1111-111111111111"
    assert client.get("/api/v1/governance/notifications").status_code == 401
    assert client.get("/api/v1/governance/audit").status_code == 401
    assert client.post(f"/api/v1/projects/{entity}/deployment/otp").status_code == 401
    assert client.post(f"/api/v1/challenges/{entity}/media/{entity}/access").status_code == 401
