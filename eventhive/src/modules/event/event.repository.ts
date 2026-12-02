import { Pool, PoolClient } from 'pg';
import { pool } from '../../config/db';
import { CreateEventInput } from './event.schema';

export interface EventRow {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export type EventWithOrganizerRow = EventRow & {
  organizer_name: string;
  organizer_email: string;
};

type Db = Pool | PoolClient;

const COLUMNS =
  'id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at';

// Only these column names may ever appear in the dynamic SET clause (whitelist).
const UPDATABLE = ['title', 'description', 'category', 'date', 'location', 'total_seats', 'price'] as const;

export const eventRepository = {
  async create(organizerId: number, input: CreateEventInput): Promise<EventRow> {
    const { rows } = await pool.query<EventRow>(
      `INSERT INTO events
         (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
       VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
       RETURNING ${COLUMNS}`,
      [
        input.title,
        input.description,
        input.category,
        input.date,
        input.location,
        input.total_seats,
        input.price,
        organizerId,
      ],
    );
    return rows[0];
  },

  async findAll(search?: string): Promise<EventRow[]> {
    if (search && search.trim()) {
      const escaped = search.trim().replace(/[\\%_]/g, '\\$&');
      const { rows } = await pool.query<EventRow>(
        `SELECT ${COLUMNS} FROM events
         WHERE title ILIKE $1 OR description ILIKE $1
         ORDER BY created_at DESC, id DESC`,
        [`%${escaped}%`],
      );
      return rows;
    }
    const { rows } = await pool.query<EventRow>(
      `SELECT ${COLUMNS} FROM events ORDER BY created_at DESC, id DESC`,
    );
    return rows;
  },

  async findByIdWithOrganizer(id: number): Promise<EventWithOrganizerRow | null> {
    const { rows } = await pool.query<EventWithOrganizerRow>(
      `SELECT e.id, e.title, e.description, e.category, e.date, e.location, e.total_seats,
              e.available_seats, e.price, e.organizer_id, e.created_at, e.updated_at,
              u.name AS organizer_name, u.email AS organizer_email
       FROM events e
       JOIN users u ON u.id = e.organizer_id
       WHERE e.id = $1`,
      [id],
    );
    return rows[0] ?? null;
  },

  async findById(id: number, db: Db = pool, lock = false): Promise<EventRow | null> {
    const { rows } = await db.query<EventRow>(
      `SELECT ${COLUMNS} FROM events WHERE id = $1 ${lock ? 'FOR UPDATE' : ''}`,
      [id],
    );
    return rows[0] ?? null;
  },

  async sumConfirmedTickets(eventId: number, db: Db = pool): Promise<number> {
    const { rows } = await db.query<{ sold: string }>(
      `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
       FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId],
    );
    return Number(rows[0].sold);
  },

  async countConfirmedBookings(eventId: number, db: Db = pool): Promise<number> {
    const { rows } = await db.query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId],
    );
    return Number(rows[0].count);
  },

  async update(
    id: number,
    fields: Partial<Record<(typeof UPDATABLE)[number], string | number>>,
    availableSeats: number | undefined,
    db: Db = pool,
  ): Promise<EventRow> {
    const sets: string[] = [];
    const values: unknown[] = [];

    for (const key of UPDATABLE) {
      if (fields[key] !== undefined) {
        values.push(fields[key]);
        sets.push(`${key} = $${values.length}`);
      }
    }
    if (availableSeats !== undefined) {
      values.push(availableSeats);
      sets.push(`available_seats = $${values.length}`);
    }
    sets.push('updated_at = NOW()');
    values.push(id);

    const { rows } = await db.query<EventRow>(
      `UPDATE events SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING ${COLUMNS}`,
      values,
    );
    return rows[0];
  },

  async delete(id: number, db: Db = pool): Promise<void> {
    await db.query('DELETE FROM events WHERE id = $1', [id]);
  },
};
