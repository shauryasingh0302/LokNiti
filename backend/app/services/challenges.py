from datetime import UTC, datetime
from difflib import SequenceMatcher
from math import asin, cos, radians, sin, sqrt
import re
from uuid import UUID, uuid4

from fastapi import HTTPException, status

from app.repositories import repository
from app.schemas.challenge import AIAnalysis, ChallengeCreate, ChallengeRead, ChallengeStatus, Domain


DOMAIN_KEYWORDS = {
    Domain.water_management: ("water", "handpump", "जल", "पानी", "well", "पेयजल", "borewell", "नल"),
    Domain.agriculture: ("farm", "crop", "irrigation", "किसान", "खेती", "फसल", "सिंचाई", "mandi"),
    Domain.sanitation: ("drain", "waste", "toilet", "कचरा", "नाली", "sewage", "शौचालय", "garbage"),
    Domain.education: ("school", "teacher", "classroom", "विद्यालय", "शिक्षक", "छात्र", "college"),
    Domain.healthcare: ("health", "clinic", "medicine", "अस्पताल", "स्वास्थ्य", "doctor", "ambulance"),
    Domain.accessibility: ("wheelchair", "ramp", "disabled", "दिव्यांग", "accessible", "सुलभ"),
    Domain.environment: ("pollution", "forest", "environment", "प्रदूषण", "जंगल", "river", "धुआं"),
    Domain.rural_livelihoods: ("livelihood", "self help group", "रोजगार", "आजीविका", "shg", "कारीगर"),
    Domain.urban_infrastructure: ("road", "streetlight", "traffic", "सड़क", "पुल", "बिजली", "footpath"),
    Domain.public_service_delivery: ("ration", "pension", "certificate", "राशन", "पेंशन", "आधार", "सरकारी"),
}

URGENCY_TERMS = ("urgent", "danger", "broken", "emergency", "accident", "unsafe", "तुरंत", "खतरा", "आपात", "टूटा")
VULNERABILITY_TERMS = ("children", "elderly", "disabled", "pregnant", "school", "बच्चे", "बुजुर्ग", "दिव्यांग", "गर्भवती")


def _normalise(text: str) -> str:
    return " ".join(re.findall(r"[\w\u0900-\u097f]+", text.casefold()))


def _distance_km(first: ChallengeCreate, second: ChallengeRead) -> float | None:
    if first.location.latitude is None or first.location.longitude is None or second.location.latitude is None or second.location.longitude is None:
        return None
    lat1, lon1, lat2, lon2 = map(radians, (first.location.latitude, first.location.longitude,
                                            second.location.latitude, second.location.longitude))
    return 12742 * asin(sqrt(sin((lat2-lat1)/2)**2 + cos(lat1)*cos(lat2)*sin((lon2-lon1)/2)**2))


def _find_duplicate(data: ChallengeCreate) -> tuple[UUID | None, float]:
    candidate_text = _normalise(f"{data.title} {data.description}")
    best_id, best_score = None, 0.0
    for existing in repository.list_challenges():
        existing_text = _normalise(f"{existing.title} {existing.description}")
        candidate_words, existing_words = set(candidate_text.split()), set(existing_text.split())
        jaccard = len(candidate_words & existing_words) / max(1, len(candidate_words | existing_words))
        text_score = max(SequenceMatcher(None, candidate_text, existing_text).ratio(), jaccard)
        distance = _distance_km(data, existing)
        same_locality = (data.location.district.casefold() == existing.location.district.casefold()
                         and data.location.locality.casefold() == existing.location.locality.casefold())
        geo_score = 1.0 if distance is not None and distance <= 0.25 else 0.7 if distance is not None and distance <= 1 else 0.6 if same_locality else 0.0
        combined = text_score * 0.72 + geo_score * 0.28
        if combined > best_score:
            best_id, best_score = existing.id, combined
    return (best_id, best_score) if best_score >= 0.74 else (None, best_score)


def _analyse(data: ChallengeCreate) -> AIAnalysis:
    text = _normalise(f"{data.title} {data.description}")
    domain_scores = {domain: sum(2 if " " in keyword and keyword in text else text.count(keyword)
                                 for keyword in keywords) for domain, keywords in DOMAIN_KEYWORDS.items()}
    domain = max(domain_scores, key=domain_scores.get)
    evidence = domain_scores[domain]
    confidence = min(0.95, 0.48 + evidence * 0.1) if evidence else 0.38
    duplicate_of, duplicate_score = _find_duplicate(data)
    urgency = min(25, sum(12 for word in URGENCY_TERMS if word in text))
    vulnerability = min(15, sum(7 for word in VULNERABILITY_TERMS if word in text))
    location_quality = 8 if data.location.latitude is not None else 2
    detail = min(15, len(text.split()) // 6)
    score = min(100, 32 + urgency + vulnerability + location_quality + detail + min(len(data.media_urls) * 4, 12))
    needs_review = confidence < 0.5 or duplicate_of is not None or duplicate_score >= 0.68
    return AIAnalysis(domain=domain, priority_score=score, confidence=round(confidence, 2),
                      duplicate_of=duplicate_of, needs_manual_review=needs_review)


def create_challenge(data: ChallengeCreate) -> ChallengeRead:
    now = datetime.now(UTC)
    challenge_id = uuid4()
    challenge = ChallengeRead(
        **data.model_dump(),
        id=challenge_id,
        reference=f"LN-{str(challenge_id)[:8].upper()}",
        status=ChallengeStatus.received,
        analysis=_analyse(data),
        created_at=now,
        updated_at=now,
    )
    return repository.save_challenge(challenge)


def list_challenges(domain: Domain | None = None, district: str | None = None) -> list[ChallengeRead]:
    values = repository.list_challenges()
    if domain:
        values = [item for item in values if item.analysis.domain == domain]
    if district:
        values = [item for item in values if item.location.district.casefold() == district.casefold()]
    return sorted(values, key=lambda item: item.created_at, reverse=True)


def get_challenge(challenge_id: UUID) -> ChallengeRead:
    challenge = repository.get_challenge(challenge_id)
    if not challenge:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Challenge not found")
    return challenge
