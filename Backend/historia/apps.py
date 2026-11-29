from django.apps import AppConfig
from django.db import OperationalError
from django.db.backends.signals import connection_created


def configurar_sqlite(sender, connection, **kwargs):
    if connection.vendor != 'sqlite':
        return
    try:
        with connection.cursor() as cursor:
            cursor.execute('PRAGMA busy_timeout=30000')
            cursor.execute('PRAGMA journal_mode=WAL')
    except OperationalError:
        pass


class HistoriaConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'historia'
    verbose_name = 'Historia Clínica Electrónica'

    def ready(self):
        connection_created.connect(configurar_sqlite, dispatch_uid='historia.configurar_sqlite')
