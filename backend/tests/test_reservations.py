from datetime import date

from app.models import Reservation

DAY = "2026-12-08"


def res(rid: str, check_in: str, check_out: str = "2026-12-31", status: str = "CONFIRMED"):
    return Reservation(
        reservation_id=rid,
        check_in=date.fromisoformat(check_in),
        check_out=date.fromisoformat(check_out),
        status=status,
    )


def ids(response) -> list[str]:
    return [r["reservationId"] for r in response.json()["items"]]


def test_arrivals_window_is_inclusive_start_exclusive_end(client, db):
    db.add_all(
        [
            res("before", "2026-12-07"),
            res("start", "2026-12-08"),
            res("last-day", "2026-12-14"),
            res("end", "2026-12-15"),
        ]
    )
    db.commit()
    response = client.get("/api/reservations/arrivals", params={"day": DAY, "windowDays": 7})
    assert response.status_code == 200
    assert ids(response) == ["start", "last-day"]


def test_arrivals_reference_day_only(client, db):
    db.add_all([res("today", "2026-12-08"), res("tomorrow", "2026-12-09")])
    db.commit()
    response = client.get("/api/reservations/arrivals", params={"day": DAY, "windowDays": 1})
    assert ids(response) == ["today"]


def test_arrivals_only_confirmed(client, db):
    db.add_all(
        [
            res("confirmed", "2026-12-09"),
            res("cancelled", "2026-12-09", status="CANCELLED"),
            res("checked-in", "2026-12-09", status="CHECKED_IN"),
        ]
    )
    db.commit()
    response = client.get("/api/reservations/arrivals", params={"day": DAY})
    assert ids(response) == ["confirmed"]


def test_arrivals_ordered_by_check_in_then_id(client, db):
    db.add_all([res("b", "2026-12-09"), res("c", "2026-12-08"), res("a", "2026-12-09")])
    db.commit()
    response = client.get("/api/reservations/arrivals", params={"day": DAY})
    assert ids(response) == ["c", "a", "b"]


def test_arrivals_response_uses_camel_case(client, db):
    db.add(res("r1", "2026-12-09", "2026-12-11"))
    db.commit()
    item = client.get("/api/reservations/arrivals", params={"day": DAY}).json()["items"][0]
    assert item == {
        "reservationId": "r1",
        "checkIn": "2026-12-09",
        "checkOut": "2026-12-11",
        "guestId": None,
        "roomId": None,
        "status": "CONFIRMED",
    }


def test_arrivals_pagination(client, db):
    db.add_all([res(f"r{i:02d}", "2026-12-09") for i in range(30)])
    db.commit()
    first = client.get("/api/reservations/arrivals", params={"day": DAY, "pageSize": 25}).json()
    assert len(first["items"]) == 25
    assert first["nextCursor"]
    second = client.get(
        "/api/reservations/arrivals",
        params={"day": DAY, "pageSize": 25, "cursor": first["nextCursor"]},
    ).json()
    assert [r["reservationId"] for r in second["items"]] == [f"r{i:02d}" for i in range(25, 30)]
    assert second["nextCursor"] is None


def test_arrivals_count_matches_list(client, db):
    db.add_all([res("in", "2026-12-10"), res("out", "2026-12-20"), res("x", "2026-12-10", status="CANCELLED")])
    db.commit()
    response = client.get("/api/reservations/arrivals/count", params={"day": DAY, "windowDays": 7})
    assert response.json() == {"count": 1}


def test_departures_count(client, db):
    db.add_all(
        [
            res("leaving", "2026-12-05", "2026-12-08", status="CHECKED_IN"),
            res("not-checked-in", "2026-12-05", "2026-12-08", status="CONFIRMED"),
            res("already-left", "2026-12-05", "2026-12-08", status="CHECKED_OUT"),
            res("staying", "2026-12-05", "2026-12-09", status="CHECKED_IN"),
        ]
    )
    db.commit()
    response = client.get("/api/reservations/departures/count", params={"day": DAY})
    assert response.json() == {"count": 1}


def test_invalid_inputs_are_rejected(client):
    assert client.get("/api/reservations/arrivals", params={"day": "12/08/2026"}).status_code == 422
    assert client.get("/api/reservations/arrivals").status_code == 422
    assert (
        client.get("/api/reservations/arrivals", params={"day": DAY, "windowDays": 0}).status_code
        == 422
    )
    assert (
        client.get("/api/reservations/arrivals", params={"day": DAY, "cursor": "garbage"}).status_code
        == 400
    )
