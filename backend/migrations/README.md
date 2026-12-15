# Database Migrations

Use Alembic inside `backend/` to generate and apply PostgreSQL schema migrations:

```bash
alembic init migrations
alembic revision --autogenerate -m "initial schema"
alembic upgrade head
```
