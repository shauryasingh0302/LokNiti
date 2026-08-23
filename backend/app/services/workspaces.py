from __future__ import annotations

from urllib.parse import quote_plus
from uuid import UUID, uuid4

import httpx
from fastapi import HTTPException
from sqlalchemy import select

from app.db.base import AcademicCreditRecord, PriorArtSearch, ProjectMessage, ProjectRecord, ProjectTask, UserProfile
from app.db.session import SessionLocal
from app.repositories import repository
from app.schemas.auth import AuthUser
from app.schemas.project import (
    CreditMappingCreate, CreditMappingRead, MessageCreate, MessageRead, PriorArtResult,
    PriorArtSearchRead, TaskCreate, TaskRead, TaskStatus, WorkspaceRead,
)


def _require_project(session, project_id: UUID) -> ProjectRecord:
    row = session.get(ProjectRecord, project_id)
    if not row:
        raise HTTPException(status_code=404, detail="Project not found")
    return row


def _task(row: ProjectTask) -> TaskRead:
    return TaskRead(id=row.id, project_id=row.project_id, title=row.title, description=row.description,
                    assignee=row.assignee, due_date=row.due_date, status=row.status, created_at=row.created_at)


def _credit(row: AcademicCreditRecord) -> CreditMappingRead:
    return CreditMappingRead(id=row.id, project_id=row.project_id, student_name=row.student_name,
                             student_identifier=row.student_identifier, credits=row.credits,
                             learning_hours=row.learning_hours, nep_level=row.nep_level,
                             abc_status=row.abc_status, abc_reference=row.abc_reference, created_at=row.created_at)


def _message(row: ProjectMessage, sender_name: str | None) -> MessageRead:
    return MessageRead(id=row.id, project_id=row.project_id, sender_id=row.sender_id,
                       sender_name=sender_name or "LokNiti member", body=row.body, created_at=row.created_at)


def _patent_url(query: str) -> str:
    return f"https://patents.google.com/?q={quote_plus(query)}"


def _search(row: PriorArtSearch) -> PriorArtSearchRead:
    return PriorArtSearchRead(id=row.id, project_id=row.project_id, query=row.query,
                              results=row.results or [], provider_status=row.provider_status,
                              patent_search_url=_patent_url(row.query), created_at=row.created_at)


def get_workspace(project_id: UUID) -> WorkspaceRead:
    project = repository.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    with SessionLocal() as session:
        tasks = session.scalars(select(ProjectTask).where(ProjectTask.project_id == project_id).order_by(ProjectTask.created_at)).all()
        credits = session.scalars(select(AcademicCreditRecord).where(AcademicCreditRecord.project_id == project_id).order_by(AcademicCreditRecord.student_name)).all()
        message_rows = session.execute(
            select(ProjectMessage, UserProfile.full_name).outerjoin(UserProfile, ProjectMessage.sender_id == UserProfile.id)
            .where(ProjectMessage.project_id == project_id).order_by(ProjectMessage.created_at)
        ).all()
        searches = session.scalars(select(PriorArtSearch).where(PriorArtSearch.project_id == project_id).order_by(PriorArtSearch.created_at.desc())).all()
        return WorkspaceRead(project=project, tasks=[_task(row) for row in tasks],
                             credits=[_credit(row) for row in credits],
                             messages=[_message(row, name) for row, name in message_rows],
                             prior_art_searches=[_search(row) for row in searches])


def create_task(project_id: UUID, data: TaskCreate) -> TaskRead:
    with SessionLocal.begin() as session:
        _require_project(session, project_id)
        row = ProjectTask(project_id=project_id, **data.model_dump(), status=TaskStatus.todo.value)
        session.add(row); session.flush()
        return _task(row)


def update_task(project_id: UUID, task_id: UUID, task_status: TaskStatus) -> TaskRead:
    with SessionLocal.begin() as session:
        row = session.get(ProjectTask, task_id)
        if not row or row.project_id != project_id:
            raise HTTPException(status_code=404, detail="Task not found")
        row.status = task_status.value; session.flush()
        return _task(row)


def map_credits(project_id: UUID, data: CreditMappingCreate) -> CreditMappingRead:
    with SessionLocal.begin() as session:
        _require_project(session, project_id)
        row = AcademicCreditRecord(project_id=project_id, **data.model_dump(), abc_status="mapped",
                                   abc_reference=f"LN-ABC-{str(uuid4())[:8].upper()}")
        session.add(row); session.flush()
        return _credit(row)


def post_message(project_id: UUID, data: MessageCreate, user: AuthUser) -> MessageRead:
    with SessionLocal.begin() as session:
        _require_project(session, project_id)
        sender = session.get(UserProfile, UUID(user.id))
        row = ProjectMessage(project_id=project_id, sender_id=sender.id if sender else None, body=data.body)
        session.add(row); session.flush()
        return _message(row, sender.full_name if sender else user.full_name)


async def search_prior_art(project_id: UUID, query: str) -> PriorArtSearchRead:
    if len(query.strip()) < 3:
        raise HTTPException(status_code=422, detail="Search query must contain at least 3 characters")
    with SessionLocal() as session:
        _require_project(session, project_id)
    results: list[dict] = []
    provider_status = "crossref_available"
    try:
        async with httpx.AsyncClient(timeout=15, headers={"User-Agent": "LokNiti/1.0 (prior-art research)"}) as client:
            response = await client.get("https://api.crossref.org/works", params={
                "query.bibliographic": query.strip(), "rows": 6,
                "select": "DOI,title,author,published,URL,type",
            })
            response.raise_for_status()
        for item in response.json().get("message", {}).get("items", []):
            date_parts = item.get("published", {}).get("date-parts", [[None]])
            authors = [" ".join(filter(None, (author.get("given"), author.get("family")))) for author in item.get("author", [])[:5]]
            result = PriorArtResult(title=(item.get("title") or ["Untitled work"])[0], authors=authors,
                                    year=date_parts[0][0] if date_parts and date_parts[0] else None,
                                    source="Crossref scholarly metadata", url=item.get("URL") or "",
                                    identifier=item.get("DOI"))
            results.append(result.model_dump())
    except (httpx.HTTPError, ValueError, KeyError):
        provider_status = "crossref_unavailable"
    with SessionLocal.begin() as session:
        row = PriorArtSearch(project_id=project_id, query=query.strip(), results=results,
                             provider_status=provider_status)
        session.add(row); session.flush()
        return _search(row)
