"""Manage staff accounts from the command line.

    python -m app.users create <username> --role manager [--name "Full Name"]
    python -m app.users set-password <username>
    python -m app.users deactivate <username>
    python -m app.users list

Passwords are prompted for (never passed as arguments, which would land in
shell history). Set HOC_PASSWORD to supply one non-interactively.
"""

import argparse
import getpass
import os
import sys

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import SessionLocal
from app.models import User
from app.security import ROLES, hash_password

MIN_PASSWORD_LENGTH = 10


def read_password() -> str:
    password = os.environ.get("HOC_PASSWORD") or getpass.getpass("Password: ")
    if len(password) < MIN_PASSWORD_LENGTH:
        sys.exit(f"Password must be at least {MIN_PASSWORD_LENGTH} characters.")
    if "HOC_PASSWORD" not in os.environ and password != getpass.getpass("Repeat: "):
        sys.exit("Passwords do not match.")
    return password


def create_user(
    session: Session, username: str, password: str, role: str, full_name: str | None = None
) -> User:
    if role not in ROLES:
        raise ValueError(f"Unknown role {role!r}; expected one of {', '.join(ROLES)}")
    if session.scalar(select(User).where(User.username == username)):
        raise ValueError(f"User {username!r} already exists")
    user = User(
        username=username,
        full_name=full_name,
        password_hash=hash_password(password),
        role=role,
        is_active=True,
    )
    session.add(user)
    session.commit()
    return user


def _get(session: Session, username: str) -> User:
    user = session.scalar(select(User).where(User.username == username))
    if user is None:
        sys.exit(f"No user named {username!r}.")
    return user


def main() -> None:
    parser = argparse.ArgumentParser(description="Manage Hotel Operations Console staff accounts.")
    sub = parser.add_subparsers(dest="command", required=True)
    create = sub.add_parser("create")
    create.add_argument("username")
    create.add_argument("--role", required=True, choices=ROLES)
    create.add_argument("--name", dest="full_name")
    sub.add_parser("set-password").add_argument("username")
    sub.add_parser("deactivate").add_argument("username")
    sub.add_parser("list")
    args = parser.parse_args()

    with SessionLocal() as session:
        if args.command == "create":
            try:
                create_user(session, args.username, read_password(), args.role, args.full_name)
            except ValueError as error:
                sys.exit(str(error))
            print(f"Created {args.username} ({args.role}).")
        elif args.command == "set-password":
            user = _get(session, args.username)
            user.password_hash = hash_password(read_password())
            session.commit()
            print(f"Password updated for {args.username}.")
        elif args.command == "deactivate":
            _get(session, args.username).is_active = False
            session.commit()
            print(f"Deactivated {args.username}.")
        else:
            for user in session.scalars(select(User).order_by(User.username)):
                state = "active" if user.is_active else "inactive"
                print(f"{user.username:<20} {user.role:<13} {state:<9} {user.full_name or ''}")


if __name__ == "__main__":
    main()
