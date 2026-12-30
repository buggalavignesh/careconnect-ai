import { Router } from 'express';
import { getAll, getOne, create, update, remove } from '../controllers/doctor.controller.js';
import { requireAuth, requireRole, optionalAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', optionalAuth, getAll);
router.get('/:id', optionalAuth, getOne);
router.post('/', requireAuth, requireRole('admin'), create);
router.patch('/:id', requireAuth, requireRole('admin'), update);
router.delete('/:id', requireAuth, requireRole('admin'), remove);

export default router;
