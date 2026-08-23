# LokNiti

LokNiti is a citizen-to-solution collaboration platform for grassroots challenges, university capstone teams, industry partners, and government validators.

## Project structure

- `frontend/` - React/Next-compatible Vinext web application
- `backend/` - Python FastAPI REST API

## Run locally

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000.

### Backend

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API documentation is available at http://localhost:8000/docs.

The frontend currently uses representative local data. Set `NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1` when connecting frontend requests to the API.
