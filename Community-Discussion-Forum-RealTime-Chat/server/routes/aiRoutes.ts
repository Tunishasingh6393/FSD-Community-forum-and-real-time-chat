import { Router } from 'express';
import { askAiAssistant, scanContentToxicity } from '../controllers/aiController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.post('/assistant', askAiAssistant);
router.post('/moderator', authenticateToken, scanContentToxicity as any);

export default router;
