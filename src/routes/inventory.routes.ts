import { Router } from 'express';
import { getInventory, addStock } from '../controllers/inventory.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { adminMiddleware } from '../middleware/admin.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/', getInventory);
router.post('/admin', adminMiddleware, addStock);

export default router;
