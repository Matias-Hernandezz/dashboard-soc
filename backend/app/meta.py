import subprocess

from app.config import settings


def resolve_git_commit() -> str:
    try:
        out = subprocess.run(
            ["git", "rev-parse", "--short", "HEAD"],
            cwd=settings.repo_root,
            capture_output=True,
            text=True,
            timeout=5,
            check=True,
        )
        commit = out.stdout.strip()
        return commit if commit else "desconocido"
    except (subprocess.SubprocessError, OSError):
        return "desconocido"
