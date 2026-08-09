# --- Stage 1: build the React dashboard -------------------------------
FROM node:20-slim AS frontend-build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# --- Stage 2: run the API and serve the built dashboard ----------------
FROM python:3.12-slim
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app/ ./app/
COPY data/ ./data/
COPY --from=frontend-build /app/frontend/dist ./frontend/dist

# Persist the SQLite DB on a volume in production so the agent's editorial
# memory (and the ~48h publish history) survives container restarts.
ENV DB_DIR=/app/data
EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
