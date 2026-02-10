import { Router } from 'express';
import { getAdminHistory } from '../controllers/admin.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { adminMiddleware } from '../middleware/admin.middleware';

const router = Router();

router.use(authMiddleware, adminMiddleware);
router.get('/history/:adminId', getAdminHistory);

export default router;
