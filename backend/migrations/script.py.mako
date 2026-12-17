"""${message}

ID revisi: ${up_revision}
Revisi sebelumnya: ${down_revision | comma,n}
Dibuat: ${create_date}

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
${imports if imports else ""}

# Identitas revisi Alembic.
revision: str = ${repr(up_revision)}
down_revision: Union[str, Sequence[str], None] = ${repr(down_revision)}
branch_labels: Union[str, Sequence[str], None] = ${repr(branch_labels)}
depends_on: Union[str, Sequence[str], None] = ${repr(depends_on)}


def upgrade() -> None:
    """Terapkan perubahan skema."""
    ${upgrades if upgrades else "pass"}


def downgrade() -> None:
    """Kembalikan skema sebelumnya."""
    ${downgrades if downgrades else "pass"}
