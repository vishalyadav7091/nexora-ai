FROM node:22-alpine AS frontend-build
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ARG VITE_API_URL=
ARG VITE_ACCESS_REQUIRED=true
ENV VITE_API_URL=${VITE_API_URL}
ENV VITE_ACCESS_REQUIRED=${VITE_ACCESS_REQUIRED}
RUN npm run build

FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /app
COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt && useradd --create-home --uid 10001 nexora
COPY --chown=nexora:nexora backend/main.py backend/db.py backend/rag.py ./
COPY --from=frontend-build --chown=nexora:nexora /frontend/dist ./static
USER nexora
EXPOSE 10000
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-10000} --proxy-headers"]
