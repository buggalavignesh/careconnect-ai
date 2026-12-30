import { Router } from 'express';
import { getAll, generate } from '../controllers/slot.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', getAll);
router.post('/generate', requireAuth, requireRole('admin'), generate);

export default router;
