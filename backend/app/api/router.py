from fastapi import APIRouter

from app.api.routes import auth, challenges, dashboard, funding, governance, marketplace, projects

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(challenges.router, prefix="/challenges", tags=["Challenges"])
api_router.include_router(projects.router, prefix="/projects", tags=["Projects"])
api_router.include_router(marketplace.router, prefix="/marketplace", tags=["Industry marketplace"])
api_router.include_router(funding.router, prefix="/funding", tags=["Funding & schemes"])
api_router.include_router(governance.router, prefix="/governance", tags=["Governance, notifications & incubation"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Impact & analytics"])
