import { Router } from 'express';
import {
  book,
  cancel,
  myRecords,
  reschedule,
  staffList,
  staffUpdateStatus,
} from '../controllers/appointment.controller.js';
import { requireAuth, requirePatientAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// Patient-verified endpoints (strictly scoped to verified OTP token)
router.get('/my', requirePatientAuth, myRecords);
router.post('/', requirePatientAuth, book);
router.patch('/:id/reschedule', requirePatientAuth, reschedule);
router.patch('/:id/cancel', requirePatientAuth, cancel);

// Staff & Admin endpoints
router.get('/', requireAuth, requireRole('staff', 'admin'), staffList);
router.patch('/:id/status', requireAuth, requireRole('staff', 'admin'), staffUpdateStatus);

export default router;
