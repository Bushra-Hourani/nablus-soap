FROM node:22-bookworm-slim AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run typecheck && npm run build:render

FROM python:3.13-slim-bookworm AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 SOAP_ENV=production SOAP_CHAT_PROVIDER=knowledge SOAP_WEB_DIST=/app/dist
WORKDIR /app
COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt && useradd --create-home --uid 10001 soap
COPY --chown=soap:soap backend ./backend
COPY --chown=soap:soap shared ./shared
COPY --from=frontend --chown=soap:soap /app/dist ./dist
USER soap
EXPOSE 10000
CMD ["sh", "-c", "exec uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-10000} --workers 1 --no-server-header"]
