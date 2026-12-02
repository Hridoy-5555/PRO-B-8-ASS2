import { z } from 'zod';

export const createBookingSchema = z.object({
  event_id: z
    .number({ error: 'event_id must be a number' })
    .int('Must be an integer')
    .min(1, 'Must be at least 1'),
  tickets_booked: z
    .number({ error: 'tickets_booked must be a number' })
    .int('Must be an integer')
    .min(1, 'Must be at least 1')
    .max(10000, 'Too many tickets'),
});

export const bookingIdParamSchema = z.object({
  id: z.string().regex(/^[1-9]\d{0,8}$/, 'Must be a positive integer'),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
