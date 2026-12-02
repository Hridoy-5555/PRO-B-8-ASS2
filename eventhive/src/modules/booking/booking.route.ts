import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { validateBody, validateParams } from '../../middleware/validate.middleware';
import { bookingController } from './booking.controller';
import { bookingIdParamSchema, createBookingSchema } from './booking.schema';

const router = Router();

router.use(authenticate, authorize('attendee', 'organizer'));

router.post('/', validateBody(createBookingSchema), bookingController.create);
router.get('/', bookingController.list);
router.patch('/:id/cancel', validateParams(bookingIdParamSchema), bookingController.cancel);

export default router;
