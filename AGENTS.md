# Repository Guidelines

- Keep all client-side React, TypeScript, Tailwind, and audio visualization code strictly inside `frontend/`.
- Keep all server-side Python, FastAPI, database models, migrations, LLM/LangGraph orchestration, MCP host logic, and secrets strictly inside `backend/`.
- Never commit `.env` files or raw credentials.
- Frontend and backend must remain independently installable, testable, and deployable.
