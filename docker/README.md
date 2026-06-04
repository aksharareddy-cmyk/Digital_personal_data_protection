# Docker Files

This folder contains the Dockerfiles used by `docker-compose.yml`.

- `backend.Dockerfile` builds the FastAPI and Celery image from `backend/`
- `frontend.Dockerfile` builds the React/Vite image from `frontend/frontend/`

Run the full platform from the project root:

```powershell
docker compose up -d --build
```
