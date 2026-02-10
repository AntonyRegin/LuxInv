import { Router } from 'express';
import { login, getUserLogs, getWishlist, toggleWishlist, getUserReservations, getUser } from '../controllers/user.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.post('/login', login);

router.use(authMiddleware);

router.post('/wishlist', toggleWishlist);
router.get('/:userId', getUser);
router.get('/:userId/logs', getUserLogs);
router.get('/:userId/wishlist', getWishlist);
router.get('/:userId/reservations', getUserReservations);

export default router;
