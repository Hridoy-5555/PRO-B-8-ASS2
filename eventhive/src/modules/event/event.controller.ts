import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/response';
import { eventService } from './event.service';

const paramId = (req: Request): number => Number(req.params.id);

export const eventController = {
  async create(req: Request, res: Response): Promise<void> {
    const event = await eventService.create(req.user!.id, req.body);
    sendSuccess(res, 201, 'Event created successfully', event);
  },

  async list(req: Request, res: Response): Promise<void> {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const events = await eventService.list(search);
    sendSuccess(res, 200, 'Events retrieved successfully', events);
  },

  async getById(req: Request, res: Response): Promise<void> {
    const event = await eventService.getById(paramId(req));
    sendSuccess(res, 200, 'Event retrieved successfully', event);
  },

  async update(req: Request, res: Response): Promise<void> {
    const event = await eventService.update(paramId(req), req.user!.id, req.body);
    sendSuccess(res, 200, 'Event updated successfully', event);
  },

  async remove(req: Request, res: Response): Promise<void> {
    await eventService.remove(paramId(req), req.user!.id);
    sendSuccess(res, 200, 'Event deleted successfully', null);
  },
};
