import { Router } from 'express';
import { AlertController } from '../controllers/alert.controller.js';
import { authenticateToken, requireRole } from '../auth/auth.middleware.js';

const router = Router();

router.get('/', AlertController.getAlerts);
router.patch('/:id/read', authenticateToken, AlertController.markRead);
router.delete('/', authenticateToken, requireRole('ADMIN'), AlertController.clearAll);

export default router;
