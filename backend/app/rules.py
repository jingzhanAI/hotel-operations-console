"""Hotel business rules, kept in one place so they are easy to read and test.

These reproduce the filters the React app previously sent to the Foundry Ontology.
"""

from datetime import date, timedelta

from sqlalchemy import ColumnElement, and_

from app.models import Reservation

ARRIVING_STATUS = "CONFIRMED"
IN_HOUSE_STATUS = "CHECKED_IN"


def arrivals_condition(day: date, window_days: int) -> ColumnElement[bool]:
    """Confirmed reservations with check-in in [day, day + window_days).

    Inclusive start, exclusive end: window_days=1 means "only the reference day".
    """
    return and_(
        Reservation.status == ARRIVING_STATUS,
        Reservation.check_in >= day,
        Reservation.check_in < day + timedelta(days=window_days),
    )


def departures_condition(day: date) -> ColumnElement[bool]:
    """Guests currently checked in whose stay ends on the reference day."""
    return and_(
        Reservation.status == IN_HOUSE_STATUS,
        Reservation.check_out == day,
    )
