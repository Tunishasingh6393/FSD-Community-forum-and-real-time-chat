import { Router } from 'express';
import { 
  getUsersList, 
  getRooms, 
  createRoom, 
  getMessagesForRoom, 
  getNotifications, 
  markNotificationsRead, 
  submitReport, 
  getFlagsList, 
  resolveFlag 
} from '../controllers/chatController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// Members discovery
router.get('/users', authenticateToken, getUsersList);

// Rooms list & selection
router.get('/rooms', authenticateToken, getRooms as any);
router.post('/rooms', authenticateToken, createRoom as any);
router.get('/rooms/:roomId/messages', authenticateToken, getMessagesForRoom as any);

// Notifications feeds
router.get('/notifications', authenticateToken, getNotifications as any);
router.post('/notifications/read', authenticateToken, markNotificationsRead as any);

// Safety Abuse Flagging
router.post('/moderation/flag', authenticateToken, submitReport as any);
router.get('/moderation/flags', authenticateToken, getFlagsList as any);
router.post('/moderation/resolve/:id', authenticateToken, resolveFlag as any);

export default router;
