/**
 * Response types for the FastAPI backend.
 *
 * These replace the generated `@hotel-ops-app/sdk` types. Field names match the
 * former Ontology properties, so the UI code reads the same as before.
 * Missing values arrive as `undefined` (the API client strips JSON nulls).
 */

export interface Room {
  roomId: string;
  roomNumber?: string;
  roomType?: string;
  floor?: number;
  status?: string;
}

export interface Guest {
  guestId: string;
  firstName?: string;
  lastName?: string;
  loyaltyLevel?: string;
}

export interface Reservation {
  reservationId: string;
  /** Calendar date, YYYY-MM-DD. */
  checkIn?: string;
  /** Calendar date, YYYY-MM-DD. */
  checkOut?: string;
  guestId?: string;
  roomId?: string;
  status?: string;
}

export interface HousekeepingTask {
  taskId: string;
  roomId?: string;
  taskType?: string;
  status?: string;
  priority?: string;
  assignedTo?: string;
  /** ISO 8601 timestamp. */
  dueTime?: string;
}

export interface RoomStatusCount {
  status?: string;
  count: number;
}

export interface Count {
  count: number;
}

export type Role = "manager" | "front_desk" | "housekeeping";

/** The signed-in staff member. */
export interface User {
  userId: number;
  username: string;
  fullName?: string;
  role: Role;
}

export interface Page<T> {
  items: T[];
  /** Opaque token for the next page; undefined when there are no more records. */
  nextCursor?: string;
}
