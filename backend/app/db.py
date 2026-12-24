from pathlib import Path

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from .config import settings

pool = ConnectionPool(settings.database_url, open=False, min_size=1, max_size=8,
                      kwargs={"autocommit": True, "row_factory": dict_row})


def init_db():
    pool.open(wait=True, timeout=10)
    with pool.connection() as conn:
        conn.execute((Path(__file__).parent / "schema.sql").read_text(encoding="utf-8"))


def get_db():
    with pool.connection() as conn:
        yield conn
