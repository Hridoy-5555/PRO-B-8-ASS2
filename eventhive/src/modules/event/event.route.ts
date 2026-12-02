import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.middleware';
import { eventController } from './event.controller';
import {
  createEventSchema,
  idParamSchema,
  searchQuerySchema,
  updateEventSchema,
} from './event.schema';

const router = Router();

router.get('/', validateQuery(searchQuerySchema), eventController.list);
router.get('/:id', validateParams(idParamSchema), eventController.getById);

router.post(
  '/',
  authenticate,
  authorize('organizer'),
  validateBody(createEventSchema),
  eventController.create,
);

router.patch(
  '/:id',
  authenticate,
  authorize('organizer'),
  validateParams(idParamSchema),
  validateBody(updateEventSchema),
  eventController.update,
);

router.delete(
  '/:id',
  authenticate,
  authorize('organizer'),
  validateParams(idParamSchema),
  eventController.remove,
);

export default router;
