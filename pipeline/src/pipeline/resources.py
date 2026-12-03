import dagster as dg
from sqlalchemy import Engine, create_engine


class PostgresResource(dg.ConfigurableResource):
    """Conexão com o banco de dados da aplicação (o mesmo lido pelo backend)."""

    url: str

    def get_engine(self) -> Engine:
        return create_engine(self.url, pool_pre_ping=True)
