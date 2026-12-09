from datetime import UTC, datetime

from app.models import Guest, HousekeepingTask, Room


def room(rid: str, number: str | None, status: str | None = "CLEAN", floor: int = 1) -> Room:
    return Room(room_id=rid, room_number=number, room_type="DELUXE_KING", floor=floor, status=status)


def test_room_summary_groups_by_status_including_unknown(client, db):
    db.add_all(
        [
            room("r1", "101", "OCCUPIED"),
            room("r2", "102", "CLEAN"),
            room("r3", "103", "CLEAN"),
            room("r4", "104", None),
        ]
    )
    db.commit()
    summary = {row["status"]: row["count"] for row in client.get("/api/rooms/summary").json()}
    assert summary == {"OCCUPIED": 1, "CLEAN": 2, None: 1}


def test_rooms_ordered_by_number_and_camel_case(client, db):
    db.add_all([room("r2", "202", floor=2), room("r1", "101"), room("r9", None)])
    db.commit()
    body = client.get("/api/rooms").json()
    assert [r["roomId"] for r in body["items"]] == ["r1", "r2", "r9"]
    assert body["items"][0] == {
        "roomId": "r1",
        "roomNumber": "101",
        "roomType": "DELUXE_KING",
        "floor": 1,
        "status": "CLEAN",
    }
    assert body["nextCursor"] is None


def test_rooms_filter_by_ids(client, db):
    db.add_all([room("r1", "101"), room("r2", "102"), room("r3", "103")])
    db.commit()
    body = client.get("/api/rooms", params=[("ids", "r3"), ("ids", "r1")]).json()
    assert [r["roomId"] for r in body["items"]] == ["r1", "r3"]


def test_guests_never_expose_email(client, db):
    db.add_all(
        [
            Guest(guest_id="g1", first_name="Ada", last_name="Abbott", email="ada@example.com", loyalty_level="GOLD"),
            Guest(guest_id="g2", first_name="Bruno", last_name="Bellamy", email="b@example.com"),
        ]
    )
    db.commit()
    body = client.get("/api/guests", params={"ids": "g1"}).json()
    assert body["items"] == [
        {"guestId": "g1", "firstName": "Ada", "lastName": "Abbott", "loyaltyLevel": "GOLD"}
    ]
    assert "email" not in client.get("/api/guests").text


def test_tasks_ordered_by_due_time_with_unscheduled_last(client, db):
    db.add_all(
        [
            HousekeepingTask(task_id="late", due_time=datetime(2026, 12, 8, 15, tzinfo=UTC)),
            HousekeepingTask(task_id="none", due_time=None),
            HousekeepingTask(task_id="early", due_time=datetime(2026, 12, 8, 9, tzinfo=UTC)),
        ]
    )
    db.commit()
    body = client.get("/api/housekeeping-tasks").json()
    assert [t["taskId"] for t in body["items"]] == ["early", "late", "none"]


def test_page_size_limits(client):
    assert client.get("/api/rooms", params={"pageSize": 0}).status_code == 422
    assert client.get("/api/rooms", params={"pageSize": 1001}).status_code == 422
