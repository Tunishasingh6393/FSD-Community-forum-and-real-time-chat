import { Router } from 'express';
import { 
  getCategories, 
  getTags, 
  getPosts, 
  createPost, 
  votePost, 
  deletePost, 
  getComments, 
  createComment, 
  voteComment, 
  deleteComment 
} from '../controllers/forumController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// General Queries
router.get('/categories', getCategories);
router.get('/tags', getTags);

// Posts
router.get('/posts', getPosts);
router.post('/posts', authenticateToken, createPost as any);
router.post('/posts/:id/vote', authenticateToken, votePost as any);
router.delete('/posts/:id', authenticateToken, deletePost as any);

// Comments
router.get('/posts/:postId/comments', getComments);
router.post('/posts/:postId/comments', authenticateToken, createComment as any);
router.post('/comments/:id/vote', authenticateToken, voteComment as any);
router.delete('/comments/:id', authenticateToken, deleteComment as any);

export default router;
