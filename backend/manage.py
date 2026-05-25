#!/usr/bin/env python
import os
import sys
from pathlib import Path

def main():
    # Always add the directory containing manage.py to sys.path
    # so that `ai_email_reply` and `emails` are importable no matter
    # what working directory the user runs this from.
    here = Path(__file__).resolve().parent
    if str(here) not in sys.path:
        sys.path.insert(0, str(here))

    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "ai_email_reply.settings")

    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. "
            "Make sure it's installed and your virtual environment is active."
        ) from exc

    execute_from_command_line(sys.argv)

if __name__ == "__main__":
    main()
