import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { bookingService } from './booking.service';

export const bookingController = {
  async create(req: Request, res: Response): Promise<void> {
    const booking = await bookingService.book(req.user!.id, req.body);
    sendSuccess(res, 201, 'Tickets booked successfully', booking);
  },

  async list(req: Request, res: Response): Promise<void> {
    const bookings = await bookingService.listForUser(req.user!.id);
    sendSuccess(res, 200, 'Bookings retrieved successfully', bookings);
  },

  async cancel(req: Request, res: Response): Promise<void> {
    const booking = await bookingService.cancel(Number(req.params.id), req.user!.id);
    sendSuccess(res, 200, 'Booking cancelled successfully', booking);
  },
};
