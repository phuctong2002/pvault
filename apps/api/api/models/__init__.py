# ORM models — import all here so Alembic autogenerate can detect every table.
# Order matters: import tables with no FK dependencies first.
from api.models.audit_log import AuditAction, AuditLog  # noqa: F401
from api.models.media_file import MediaFile, MediaFileType  # noqa: F401
from api.models.prompt import OutputType, Prompt, PromptStatus, PromptTag  # noqa: F401
from api.models.tag import Tag  # noqa: F401
from api.models.user import User, UserRole  # noqa: F401
