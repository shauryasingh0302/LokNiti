from threading import RLock
from uuid import UUID

from app.schemas.challenge import ChallengeRead
from app.schemas.project import ProjectRead


class MemoryRepository:
    def __init__(self) -> None:
        self.challenges: dict[UUID, ChallengeRead] = {}
        self.projects: dict[UUID, ProjectRead] = {}
        self._lock = RLock()

    def save_challenge(self, challenge: ChallengeRead) -> ChallengeRead:
        with self._lock:
            self.challenges[challenge.id] = challenge
        return challenge

    def save_project(self, project: ProjectRead) -> ProjectRead:
        with self._lock:
            self.projects[project.id] = project
        return project

    def get_challenge(self, challenge_id: UUID) -> ChallengeRead | None:
        return self.challenges.get(challenge_id)

    def list_challenges(self) -> list[ChallengeRead]:
        return list(self.challenges.values())

    def get_project(self, project_id: UUID) -> ProjectRead | None:
        return self.projects.get(project_id)

    def list_projects(self) -> list[ProjectRead]:
        return list(self.projects.values())


repository = MemoryRepository()
