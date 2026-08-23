from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import delete, select

from app.db.base import ProjectRecord, ProjectSchemeMatch
from app.db.session import SessionLocal
from app.repositories import repository
from app.schemas.marketplace import SchemeMatchRead

SCHEMES = [
    {"code": "JJM", "name": "Jal Jeevan Mission", "ministry": "Ministry of Jal Shakti",
     "keywords": {"water", "water_management", "drinking", "handpump", "sanitation"},
     "url": "https://jaljeevanmission.gov.in/"},
    {"code": "PM-KUSUM", "name": "PM-KUSUM", "ministry": "Ministry of New and Renewable Energy",
     "keywords": {"agriculture", "solar", "irrigation", "pump", "farm"},
     "url": "https://pmkusum.mnre.gov.in/"},
    {"code": "AMRUT-2", "name": "AMRUT 2.0", "ministry": "Ministry of Housing and Urban Affairs",
     "keywords": {"urban_infrastructure", "water", "sewerage", "sanitation", "urban"},
     "url": "https://amrut.mohua.gov.in/"},
    {"code": "NIDHI-PRAYAS-2", "name": "NIDHI PRAYAS 2.0", "ministry": "Department of Science and Technology",
     "keywords": {"prototype", "innovation", "technology", "startup", "design"},
     "url": "https://nidhi.dst.gov.in/prayas2-0/"},
]


def match_project(project_id: UUID) -> list[SchemeMatchRead]:
    project = repository.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    challenge = repository.get_challenge(project.challenge_id)
    text = f"{project.title} {challenge.title if challenge else ''} {challenge.description if challenge else ''} {challenge.analysis.domain.value if challenge else ''}".casefold()
    matches = []
    for scheme in SCHEMES:
        hits = sorted(keyword for keyword in scheme["keywords"] if keyword in text)
        if not hits and scheme["code"] != "NIDHI-PRAYAS-2":
            continue
        score = min(95, 48 + len(hits) * 14) if hits else 45
        matches.append((scheme, score, f"Matched project signals: {', '.join(hits) if hits else 'prototype-stage innovation'}"))
    with SessionLocal.begin() as session:
        if not session.get(ProjectRecord, project_id):
            raise HTTPException(status_code=404, detail="Project not found")
        session.execute(delete(ProjectSchemeMatch).where(ProjectSchemeMatch.project_id == project_id))
        rows = [ProjectSchemeMatch(project_id=project_id, scheme_code=scheme["code"], scheme_name=scheme["name"],
                                   ministry=scheme["ministry"], match_score=score, rationale=reason,
                                   source_url=scheme["url"]) for scheme, score, reason in matches]
        session.add_all(rows); session.flush()
        return [SchemeMatchRead.model_validate({column.name: getattr(row, column.name) for column in row.__table__.columns}) for row in rows]


def list_matches(project_id: UUID) -> list[SchemeMatchRead]:
    with SessionLocal() as session:
        rows = session.scalars(select(ProjectSchemeMatch).where(ProjectSchemeMatch.project_id == project_id).order_by(ProjectSchemeMatch.match_score.desc())).all()
        return [SchemeMatchRead.model_validate({column.name: getattr(row, column.name) for column in row.__table__.columns}) for row in rows]
