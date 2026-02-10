import { Router } from 'express';
import { holdStock, completeReservation, submitRating } from '../controllers/reservation.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.post('/hold', holdStock);
router.post('/complete', completeReservation);
router.post('/rate', submitRating);
router.post('/:reservationId/complete', completeReservation);
router.post('/:reservationId/rate', submitRating);

export default router;
