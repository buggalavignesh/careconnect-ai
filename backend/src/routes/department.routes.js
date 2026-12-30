import { Router } from 'express';
import { getAll, create, update, remove } from '../controllers/department.controller.js';
import { requireAuth, requireRole, optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, getAll);
router.post('/', requireAuth, requireRole('admin'), create);
router.patch('/:id', requireAuth, requireRole('admin'), update);
router.delete('/:id', requireAuth, requireRole('admin'), remove);

export default router;
