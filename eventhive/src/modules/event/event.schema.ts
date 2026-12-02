import { z } from 'zod';

const dateField = z
  .string({ error: 'Date is required' })
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Must be a valid date/time');

const twoDecimals = (v: number): boolean => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6;

const priceField = z
  .number({ error: 'Price must be a number' })
  .min(0, 'Must be 0 or greater')
  .max(99999999, 'Price is too large')
  .refine(twoDecimals, 'Must have at most 2 decimal places');

const seatsField = z
  .number({ error: 'Total seats must be a number' })
  .int('Must be an integer')
  .min(1, 'Must be greater than 0')
  .max(1000000, 'Too large');

const text = (label: string, max: number) =>
  z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`).max(max);

export const createEventSchema = z.object({
  title: text('Title', 255),
  description: text('Description', 10000),
  category: text('Category', 100),
  date: dateField,
  location: text('Location', 255),
  total_seats: seatsField,
  price: priceField,
});

export const updateEventSchema = z
  .object({
    title: text('Title', 255).optional(),
    description: text('Description', 10000).optional(),
    category: text('Category', 100).optional(),
    date: dateField.optional(),
    location: text('Location', 255).optional(),
    total_seats: seatsField.optional(),
    price: priceField.optional(),
  })
  .refine((o) => Object.values(o).some((v) => v !== undefined), {
    message: 'At least one field is required',
  });

export const idParamSchema = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d{0,8}$/, 'Must be a positive integer'),
});

export const searchQuerySchema = z.object({
  search: z.string().max(200).optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
