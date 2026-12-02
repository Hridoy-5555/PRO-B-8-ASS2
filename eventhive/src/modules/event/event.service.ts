import { pool } from '../../config/db';
import { AppError } from '../../utils/app-error';
import { eventRepository } from './event.repository';
import { CreateEventInput, UpdateEventInput } from './event.schema';

export const eventService = {
  create(organizerId: number, input: CreateEventInput) {
    return eventRepository.create(organizerId, input);
  },

  list(search?: string) {
    return eventRepository.findAll(search);
  },

  async getById(id: number) {
    const row = await eventRepository.findByIdWithOrganizer(id);
    if (!row) throw new AppError(404, 'Event not found');

    return {
      id: row.id,
      title: row.title,
      description: row.description,
      category: row.category,
      date: row.date,
      location: row.location,
      total_seats: row.total_seats,
      available_seats: row.available_seats,
      price: row.price,
      organizer_id: row.organizer_id,
      organizer: {
        id: row.organizer_id,
        name: row.organizer_name,
        email: row.organizer_email,
      },
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  },

  async update(id: number, userId: number, input: UpdateEventInput) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const event = await eventRepository.findById(id, client, true);
      if (!event) throw new AppError(404, 'Event not found');
      if (event.organizer_id !== userId) {
        throw new AppError(403, 'You can only update your own events');
      }

      let availableSeats: number | undefined;
      if (input.total_seats !== undefined) {
        const sold = await eventRepository.sumConfirmedTickets(id, client);
        availableSeats = input.total_seats - sold;
        if (availableSeats < 0) {
          throw new AppError(400, 'Total seats cannot be lower than the tickets already sold');
        }
      }

      const updated = await eventRepository.update(id, input, availableSeats, client);
      await client.query('COMMIT');
      return updated;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  },

  async remove(id: number, userId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const event = await eventRepository.findById(id, client, true);
      if (!event) throw new AppError(404, 'Event not found');
      if (event.organizer_id !== userId) {
        throw new AppError(403, 'You can only delete your own events');
      }

      const confirmed = await eventRepository.countConfirmedBookings(id, client);
      if (confirmed > 0) {
        throw new AppError(400, 'Cannot delete an event that has confirmed bookings');
      }

      await eventRepository.delete(id, client);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  },
};
