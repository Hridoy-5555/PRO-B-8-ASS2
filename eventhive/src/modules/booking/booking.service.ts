import { pool } from '../../config/db';
import { AppError } from '../../utils/app-error';
import { eventRepository } from '../event/event.repository';
import { bookingRepository } from './booking.repository';
import { CreateBookingInput } from './booking.schema';

export const bookingService = {
  async book(userId: number, input: CreateBookingInput) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Row lock on the event prevents two concurrent bookings from overselling.
      const event = await eventRepository.findById(input.event_id, client, true);
      if (!event) throw new AppError(404, 'Event not found');

      if (event.organizer_id === userId) {
        throw new AppError(403, 'Organizers cannot book tickets for their own events');
      }
      if (new Date(event.date).getTime() < Date.now()) {
        throw new AppError(400, 'Cannot book tickets for an event that has already passed');
      }
      if (event.available_seats < input.tickets_booked) {
        throw new AppError(400, 'Insufficient available seats for this event');
      }

      await bookingRepository.decrementSeats(event.id, input.tickets_booked, client);
      const booking = await bookingRepository.create(
        event.id,
        userId,
        input.tickets_booked,
        event.price,
        client,
      );

      await client.query('COMMIT');
      return booking;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  },

  async listForUser(userId: number) {
    const rows = await bookingRepository.findByAttendee(userId);
    return rows.map((r) => ({
      id: r.id,
      event: {
        id: r.event_id,
        title: r.event_title,
        date: r.event_date,
        location: r.event_location,
      },
      tickets_booked: r.tickets_booked,
      total_price: r.total_price,
      status: r.status,
      created_at: r.created_at,
    }));
  },

  async cancel(bookingId: number, userId: number) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const booking = await bookingRepository.findById(bookingId, client, true);
      if (!booking) throw new AppError(404, 'Booking not found');
      if (booking.attendee_id !== userId) {
        throw new AppError(403, 'You can only cancel your own bookings');
      }
      if (booking.status === 'cancelled') {
        throw new AppError(409, 'Booking is already cancelled');
      }

      const event = await eventRepository.findById(booking.event_id, client, true);
      if (!event) throw new AppError(404, 'Event not found');
      if (new Date(event.date).getTime() < Date.now()) {
        throw new AppError(400, 'Cannot cancel a booking for an event that has already started');
      }

      const cancelled = await bookingRepository.markCancelled(booking.id, client);
      await bookingRepository.incrementSeats(event.id, booking.tickets_booked, client);

      await client.query('COMMIT');
      return cancelled;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  },
};
