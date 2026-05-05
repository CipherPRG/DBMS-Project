from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import psycopg2
from contextlib import contextmanager

app = FastAPI(title="Airline Management System", version="2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# DB CONNECTION


def get_conn():
    return psycopg2.connect(
        dbname="Airline_Managment",
        user="postgres",
        password="kratos#12",
        host="localhost",
        port="5432"
    )

@contextmanager
def get_db():
    conn = get_conn()
    conn.autocommit = False
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


# PYDANTIC MODELS


class Passenger(BaseModel):
    name: str
    seat: str
    email: Optional[str] = None
    phone: Optional[str] = None

class BookingRequest(BaseModel):
    schedule_id: int
    passengers: List[Passenger]

class WaitlistRequest(BaseModel):
    schedule_id: int
    name: str
    priority: int

class UserRegister(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

# STARTUP — creates tables, indexes, trigger, view


@app.on_event("startup")
def startup():
    with get_db() as conn:
        with conn.cursor() as cur:

            # Users table
            cur.execute("""
            CREATE TABLE IF NOT EXISTS users (
                user_id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                phone VARCHAR(15),
                password_hash VARCHAR(255) NOT NULL,
                role VARCHAR(10) DEFAULT 'passenger',
                created_at TIMESTAMP DEFAULT NOW()
            );
            """)

            # Payments table
            cur.execute("""
            CREATE TABLE IF NOT EXISTS payments (
                payment_id SERIAL PRIMARY KEY,
                booking_id INT REFERENCES bookings(booking_id),
                amount NUMERIC(10,2),
                status VARCHAR(20) DEFAULT 'success',
                payment_time TIMESTAMP DEFAULT NOW()
            );
            """)

            # Add user_id FK to bookings if not already there
            cur.execute("""
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name='bookings' AND column_name='user_id'
                ) THEN
                    ALTER TABLE bookings ADD COLUMN user_id INT REFERENCES users(user_id);
                END IF;
            END$$;
            """)

            # Add email/phone to passengers if not already there
            cur.execute("""
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name='passengers' AND column_name='email'
                ) THEN
                    ALTER TABLE passengers ADD COLUMN email VARCHAR(100);
                    ALTER TABLE passengers ADD COLUMN phone VARCHAR(15);
                END IF;
            END$$;
            """)

            # Indexes
            cur.execute("CREATE INDEX IF NOT EXISTS idx_bookings_schedule ON bookings(schedule_id);")
            cur.execute("CREATE INDEX IF NOT EXISTS idx_booking_details_seat ON booking_details(booking_id, seat_number);")
            cur.execute("CREATE INDEX IF NOT EXISTS idx_waitlist_priority ON waitlist(schedule_id, priority);")

            # Trigger function: auto-promote waitlist when a seat is freed
            cur.execute("""
            CREATE OR REPLACE FUNCTION promote_from_waitlist()
            RETURNS TRIGGER AS $$
            DECLARE
                top_waiter RECORD;
                sched_id INT;
                new_booking_id INT;
                flight_price NUMERIC(10,2);
                new_passenger_id INT;
            BEGIN
                SELECT b.schedule_id INTO sched_id
                FROM bookings b WHERE b.booking_id = OLD.booking_id;

                SELECT * INTO top_waiter
                FROM waitlist
                WHERE schedule_id = sched_id
                ORDER BY priority ASC
                LIMIT 1;

                IF top_waiter IS NULL THEN
                    RETURN OLD;
                END IF;

                SELECT price INTO flight_price
                FROM flight_schedules WHERE schedule_id = sched_id;

                INSERT INTO passengers(name)
                VALUES (top_waiter.passenger_name)
                RETURNING passenger_id INTO new_passenger_id;

                INSERT INTO bookings(schedule_id, total_amount)
                VALUES (sched_id, flight_price)
                RETURNING booking_id INTO new_booking_id;

                INSERT INTO booking_details(booking_id, passenger_id, seat_number)
                VALUES (new_booking_id, new_passenger_id, OLD.seat_number);

                DELETE FROM waitlist WHERE id = top_waiter.id;

                RETURN OLD;
            END;
            $$ LANGUAGE plpgsql;
            """)

            # Attach trigger to booking_details
            cur.execute("""
            DROP TRIGGER IF EXISTS after_cancellation ON booking_details;
            CREATE TRIGGER after_cancellation
            AFTER DELETE ON booking_details
            FOR EACH ROW EXECUTE FUNCTION promote_from_waitlist();
            """)

            # View: flight availability
            cur.execute("""
            CREATE OR REPLACE VIEW flight_availability AS
            SELECT
                fs.schedule_id,
                f.flight_number,
                f.airline,
                fs.source,
                fs.destination,
                fs.departure_time,
                fs.arrival_time,
                fs.price,
                fs.total_seats,
                fs.total_seats - COUNT(bd.seat_number) AS available_seats
            FROM flight_schedules fs
            JOIN flights f ON fs.flight_id = f.flight_id
            LEFT JOIN bookings b ON fs.schedule_id = b.schedule_id
            LEFT JOIN booking_details bd ON b.booking_id = bd.booking_id
            GROUP BY fs.schedule_id, f.flight_number, f.airline,
                     fs.source, fs.destination, fs.departure_time,
                     fs.arrival_time, fs.price, fs.total_seats;
            """)


# USER ENDPOINTS


@app.post("/register")
def register(data: UserRegister):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT user_id FROM users WHERE email=%s", (data.email,))
            if cur.fetchone():
                raise HTTPException(400, "Email already registered")

            cur.execute("""
            INSERT INTO users(name, email, phone, password_hash)
            VALUES (%s, %s, %s, %s) RETURNING user_id
            """, (data.name, data.email, data.phone, data.password))
            user_id = cur.fetchone()[0]
            return {"user_id": user_id, "message": "Registered successfully"}


@app.post("/login")
def login(data: UserLogin):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
            SELECT user_id, name, role FROM users
            WHERE email=%s AND password_hash=%s
            """, (data.email, data.password))
            user = cur.fetchone()
            if not user:
                raise HTTPException(401, "Invalid credentials")
            return {"user_id": user[0], "name": user[1], "role": user[2]}


# FLIGHT ENDPOINTS


@app.get("/flights")
def get_flights(source: str, destination: str):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
            SELECT schedule_id, flight_number, airline, departure_time,
                   arrival_time, price, total_seats, available_seats
            FROM flight_availability
            WHERE source=%s AND destination=%s
            """, (source, destination))
            rows = cur.fetchall()
            return [
                {
                    "schedule_id": r[0],
                    "flight": r[1],
                    "airline": r[2],
                    "departure": str(r[3]),
                    "arrival": str(r[4]),
                    "price": float(r[5]),
                    "total_seats": r[6],
                    "available_seats": r[7]
                }
                for r in rows
            ]


@app.get("/flights/all")
def all_flights():
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
            SELECT schedule_id, flight_number, airline, source, destination,
                   departure_time, arrival_time, price, total_seats, available_seats
            FROM flight_availability
            ORDER BY departure_time
            """)
            rows = cur.fetchall()
            return [
                {
                    "schedule_id": r[0],
                    "flight": r[1],
                    "airline": r[2],
                    "source": r[3],
                    "destination": r[4],
                    "departure": str(r[5]),
                    "arrival": str(r[6]),
                    "price": float(r[7]),
                    "total_seats": r[8],
                    "available_seats": r[9]
                }
                for r in rows
            ]


@app.get("/flights/popular")
def popular_routes():
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
            SELECT fs.source, fs.destination, COUNT(b.booking_id) AS total_bookings
            FROM bookings b
            JOIN flight_schedules fs ON b.schedule_id = fs.schedule_id
            GROUP BY fs.source, fs.destination
            ORDER BY total_bookings DESC
            LIMIT 5
            """)
            rows = cur.fetchall()
            return [
                {"source": r[0], "destination": r[1], "total_bookings": r[2]}
                for r in rows
            ]


# SEAT MAP


@app.get("/seats/{schedule_id}")
def seat_map(schedule_id: int):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT total_seats FROM flight_schedules WHERE schedule_id=%s", (schedule_id,))
            result = cur.fetchone()
            if not result:
                raise HTTPException(404, "Schedule not found")
            total_seats = result[0]

            cur.execute("""
            SELECT bd.seat_number
            FROM booking_details bd
            JOIN bookings b ON bd.booking_id = b.booking_id
            WHERE b.schedule_id=%s
            """, (schedule_id,))
            booked = {row[0] for row in cur.fetchall()}

            rows_needed = -(-total_seats // 6)
            row_letters = [chr(65 + i) for i in range(min(rows_needed, 26))]
            all_seats = [f"{r}{c}" for r in row_letters for c in range(1, 7)]
            all_seats = all_seats[:total_seats]

            return {
                "total_seats": total_seats,
                "booked": list(booked),
                "available": [s for s in all_seats if s not in booked],
                "booked_count": len(booked),
                "available_count": total_seats - len(booked)
            }


# BOOKING ENDPOINTS


@app.post("/book")
def book_flight(data: BookingRequest):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
            SELECT price, total_seats FROM flight_schedules WHERE schedule_id=%s
            """, (data.schedule_id,))
            result = cur.fetchone()
            if not result:
                raise HTTPException(404, "Schedule not found")
            price, total_seats = result

            cur.execute("""
            SELECT COUNT(*) FROM booking_details bd
            JOIN bookings b ON bd.booking_id = b.booking_id
            WHERE b.schedule_id=%s
            """, (data.schedule_id,))
            booked_count = cur.fetchone()[0]

            if booked_count + len(data.passengers) > total_seats:
                raise HTTPException(400, "Not enough seats. Consider joining the waitlist.")

            cur.execute("""
            INSERT INTO bookings(schedule_id, total_amount)
            VALUES (%s, %s) RETURNING booking_id
            """, (data.schedule_id, 0))
            booking_id = cur.fetchone()[0]

            total = 0
            for p in data.passengers:
                cur.execute("""
                SELECT 1 FROM booking_details bd
                JOIN bookings b ON bd.booking_id = b.booking_id
                WHERE b.schedule_id=%s AND bd.seat_number=%s
                """, (data.schedule_id, p.seat))
                if cur.fetchone():
                    raise HTTPException(400, f"Seat {p.seat} is already taken")

                cur.execute("""
                INSERT INTO passengers(name, email, phone)
                VALUES (%s, %s, %s) RETURNING passenger_id
                """, (p.name, p.email, p.phone))
                pid = cur.fetchone()[0]

                cur.execute("""
                INSERT INTO booking_details(booking_id, passenger_id, seat_number)
                VALUES (%s, %s, %s)
                """, (booking_id, pid, p.seat))

                total += price

            cur.execute("UPDATE bookings SET total_amount=%s WHERE booking_id=%s", (total, booking_id))

            cur.execute("""
            INSERT INTO payments(booking_id, amount, status)
            VALUES (%s, %s, 'success')
            """, (booking_id, total))

            return {
                "booking_id": booking_id,
                "total_amount": float(total),
                "passengers_booked": len(data.passengers),
                "payment_status": "success"
            }


@app.get("/booking/{booking_id}")
def get_booking(booking_id: int):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
            SELECT b.booking_id, b.schedule_id, b.booking_date, b.total_amount,
                   fs.source, fs.destination, fs.departure_time,
                   f.flight_number, f.airline
            FROM bookings b
            JOIN flight_schedules fs ON b.schedule_id = fs.schedule_id
            JOIN flights f ON fs.flight_id = f.flight_id
            WHERE b.booking_id=%s
            """, (booking_id,))
            booking = cur.fetchone()
            if not booking:
                raise HTTPException(404, "Booking not found")

            cur.execute("""
            SELECT p.passenger_id, p.name, p.email, p.phone, bd.seat_number
            FROM booking_details bd
            JOIN passengers p ON bd.passenger_id = p.passenger_id
            WHERE bd.booking_id=%s
            """, (booking_id,))
            passengers = cur.fetchall()

            return {
                "booking_id": booking[0],
                "schedule_id": booking[1],
                "booking_date": str(booking[2]),
                "total_amount": float(booking[3]),
                "source": booking[4],
                "destination": booking[5],
                "departure": str(booking[6]),
                "flight_number": booking[7],
                "airline": booking[8],
                "passengers": [
                    {
                        "passenger_id": p[0],
                        "name": p[1],
                        "email": p[2],
                        "phone": p[3],
                        "seat": p[4]
                    }
                    for p in passengers
                ]
            }


@app.get("/user/{user_id}/bookings")
def user_bookings(user_id: int):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
            SELECT b.booking_id, fs.source, fs.destination,
                   fs.departure_time, f.flight_number, b.total_amount, b.booking_date
            FROM bookings b
            JOIN flight_schedules fs ON b.schedule_id = fs.schedule_id
            JOIN flights f ON fs.flight_id = f.flight_id
            WHERE b.user_id=%s
            ORDER BY b.booking_date DESC
            """, (user_id,))
            rows = cur.fetchall()
            return [
                {
                    "booking_id": r[0],
                    "source": r[1],
                    "destination": r[2],
                    "departure": str(r[3]),
                    "flight": r[4],
                    "total_amount": float(r[5]),
                    "booked_on": str(r[6])
                }
                for r in rows
            ]


# CANCELLATION ENDPOINTS


@app.delete("/booking/{booking_id}")
def cancel_booking(booking_id: int):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT booking_id FROM bookings WHERE booking_id=%s", (booking_id,))
            if not cur.fetchone():
                raise HTTPException(404, "Booking not found")

            cur.execute("SELECT total_amount FROM bookings WHERE booking_id=%s", (booking_id,))
            total = cur.fetchone()[0]

            # DELETE fires the waitlist promotion trigger automatically
            cur.execute("DELETE FROM booking_details WHERE booking_id=%s", (booking_id,))
            cur.execute("DELETE FROM bookings WHERE booking_id=%s", (booking_id,))

            cur.execute("UPDATE payments SET status='refunded' WHERE booking_id=%s", (booking_id,))

            return {
                "message": "Booking cancelled successfully",
                "refund_amount": float(total),
                "payment_status": "refunded"
            }


@app.delete("/booking/{booking_id}/passenger/{pid}")
def cancel_passenger(booking_id: int, pid: int):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
            SELECT seat_number FROM booking_details
            WHERE booking_id=%s AND passenger_id=%s
            """, (booking_id, pid))
            row = cur.fetchone()
            if not row:
                raise HTTPException(404, "Passenger not found in this booking")

            seat = row[0]

            # DELETE fires the waitlist promotion trigger automatically
            cur.execute("""
            DELETE FROM booking_details WHERE booking_id=%s AND passenger_id=%s
            """, (booking_id, pid))

            cur.execute("""
            SELECT fs.price FROM flight_schedules fs
            JOIN bookings b ON b.schedule_id = fs.schedule_id
            WHERE b.booking_id=%s
            """, (booking_id,))
            price = cur.fetchone()[0]

            cur.execute("SELECT COUNT(*) FROM booking_details WHERE booking_id=%s", (booking_id,))
            remaining = cur.fetchone()[0]

            cur.execute("UPDATE bookings SET total_amount=%s WHERE booking_id=%s",
                        (price * remaining, booking_id))

            return {
                "message": f"Passenger {pid} removed from booking {booking_id}",
                "freed_seat": seat,
                "refund_amount": float(price)
            }


# WAITLIST ENDPOINTS


@app.post("/waitlist")
def add_waitlist(data: WaitlistRequest):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT schedule_id FROM flight_schedules WHERE schedule_id=%s", (data.schedule_id,))
            if not cur.fetchone():
                raise HTTPException(404, "Schedule not found")

            if not (1 <= data.priority <= 10):
                raise HTTPException(400, "Priority must be between 1 and 10")

            cur.execute("""
            INSERT INTO waitlist(schedule_id, passenger_name, priority)
            VALUES (%s, %s, %s) RETURNING id
            """, (data.schedule_id, data.name, data.priority))
            wid = cur.fetchone()[0]
            return {
                "waitlist_id": wid,
                "message": f"{data.name} added to waitlist with priority {data.priority}"
            }


@app.get("/waitlist/{schedule_id}")
def get_waitlist(schedule_id: int):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("""
            SELECT id, passenger_name, priority
            FROM waitlist
            WHERE schedule_id=%s
            ORDER BY priority ASC
            """, (schedule_id,))
            rows = cur.fetchall()
            return [
                {"waitlist_id": r[0], "name": r[1], "priority": r[2]}
                for r in rows
            ]


@app.delete("/waitlist/{waitlist_id}")
def remove_from_waitlist(waitlist_id: int):
    with get_db() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT id FROM waitlist WHERE id=%s", (waitlist_id,))
            if not cur.fetchone():
                raise HTTPException(404, "Waitlist entry not found")
            cur.execute("DELETE FROM waitlist WHERE id=%s", (waitlist_id,))
            return {"message": "Removed from waitlist"}