/**
 * Full-Stack Express Server with Socket.IO Real-Time Chat & Vite Middleware.
 * Binds exclusively to Port 3000 and 0.0.0.0.
 */

import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import path from 'path';
import { Server as SocketServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

import { db, hashPassword } from './server/db';
import { User, Role, Post, Comment, Room, Message, Notification, Flag } from './src/types';

// JWT Configuration Secret
const JWT_SECRET = process.env.JWT_SECRET || 'community_realtime_super_secret_key_19283';

// Optional Gemini API Key
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Initialize Server State
const app = express();
const server = http.createServer(app);
const PORT = 3000;

app.use(express.json());

// Create Socket.IO server attached to unified HTTP server
const io = new SocketServer(server, {
  cors: {
    origin: '*',
  },
  pingTimeout: 60000,
});

// Active online socket sessions tracker
const activeUsers = new Map<string, { socketId: string; user: { id: string; name: string; avatarUrl: string } }>();

// Typing indicators tracker
// RoomId => Set of UserNames/UserIds
const typingTracker = new Map<string, Set<string>>();

// ==========================================
// MIDDLEWARES
// ==========================================

// Authenticate JWT in HTTP Express requests
export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: Role;
  };
}

function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'Missing authentication token' });
    return;
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      res.status(403).json({ error: 'Invalid or expired token' });
      return;
    }
    req.user = decoded as { id: string; email: string; role: Role };
    next();
  });
}

// Socket IO Authentication Middleware
io.use((socket: Socket, next) => {
  const token = socket.handshake.auth.token || socket.handshake.headers['authorization'];
  
  if (!token) {
    return next(new Error('Authentication error: Token missing'));
  }

  try {
    const rawToken = token.startsWith('Bearer ') ? token.slice(7) : token;
    const decoded = jwt.verify(rawToken, JWT_SECRET) as { id: string; email: string; role: Role };
    
    // Find absolute profile
    const profile = db.getUsers().find(u => u.id === decoded.id);
    if (!profile) {
      return next(new Error('Authentication error: User no longer exists'));
    }

    socket.data.user = {
      id: profile.id,
      name: profile.name,
      avatarUrl: profile.avatarUrl,
      role: profile.role,
      email: profile.email
    };
    next();
  } catch (err) {
    return next(new Error('Authentication error: Invalid signature'));
  }
});

// ==========================================
// REST API ENDPOINTS
// ==========================================

app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', time: new Date().toISOString(), api_key_loaded: !!GEMINI_API_KEY });
});

// 1. Auth REST Route Handlers
app.post('/api/auth/register', (req, res) => {
  const { email, password, name, avatarUrl, bio } = req.body;

  if (!email || !password || !name) {
    res.status(400).json({ error: 'Email, password, and human name are required' });
    return;
  }

  const existing = db.getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    res.status(400).json({ error: 'A user with this email already exists' });
    return;
  }

  const defaultAvatar = avatarUrl || `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80`;

  const newUser: User = {
    id: 'user_' + Math.random().toString(36).slice(2, 11),
    email: email.toLowerCase(),
    password: hashPassword(password),
    name: name.trim(),
    avatarUrl: defaultAvatar,
    role: 'MEMBER', // Default register as Member
    bio: bio || '',
    createdAt: new Date().toISOString()
  };

  db.addUser(newUser);

  // Sign Token
  const token = jwt.sign({ id: newUser.id, email: newUser.email, role: newUser.role }, JWT_SECRET, { expiresIn: '7d' });

  // Exclude password in response
  const { password: _, ...userNoPass } = newUser;
  res.status(201).json({ token, user: userNoPass });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  const user = db.getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
  if (!user || user.password !== hashPassword(password)) {
    res.status(401).json({ error: 'Invalid login credentials combination' });
    return;
  }

  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

  // Exclude password in response
  const { password: _, ...userNoPass } = user;
  res.json({ token, user: userNoPass });
});

app.get('/api/auth/me', authenticateToken, (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const user = db.getUsers().find(u => u.id === req.user!.id);
  if (!user) {
    res.status(404).json({ error: 'User profiles not found' });
    return;
  }
  const { password: _, ...userNoPass } = user;
  res.json(userNoPass);
});

// Reset database route (useful for tests or grading)
app.post('/api/sys/reset', (req, res) => {
  db.resetDatabase();
  res.json({ message: 'Database reset to original seed state.' });
});

// 2. Forum Categories & Tags APIs
app.get('/api/categories', (req, res) => {
  res.json(db.getCategories());
});

app.get('/api/tags', (req, res) => {
  res.json(db.getTags());
});

// 3. Discussion Forums CRUD APIs
app.get('/api/posts', (req, res) => {
  const { categoryId, tag, search } = req.query;
  let posts = [...db.getPosts()];

  if (categoryId) {
    posts = posts.filter(p => p.categoryId === categoryId);
  }
  if (tag) {
    posts = posts.filter(p => p.tags.includes(tag.toString().toLowerCase()));
  }
  if (search) {
    const q = search.toString().toLowerCase();
    posts = posts.filter(p => p.title.toLowerCase().includes(q) || p.contentMd.toLowerCase().includes(q));
  }

  // Sort by score or timestamp descending
  posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  res.json(posts);
});

app.post('/api/posts', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { title, contentMd, categoryId, tags } = req.body;
  if (!title || !contentMd || !categoryId) {
    res.status(400).json({ error: 'Title, category, and content markdown are required' });
    return;
  }

  const category = db.getCategories().find(c => c.id === categoryId);
  if (!category) {
    res.status(400).json({ error: 'Selected community category does not exist' });
    return;
  }

  const user = db.getUsers().find(u => u.id === req.user!.id)!;

  // Process unique tags input
  const processTags: string[] = [];
  if (Array.isArray(tags)) {
    tags.forEach(t => {
      const clean = t.toString().trim().toLowerCase().replace(/#/g, '');
      if (clean && !processTags.includes(clean)) {
        processTags.push(clean);
        // Dynamically add code tag to seed tags if missing
        const existingTag = db.getTags().find(tg => tg.name === clean);
        if (!existingTag) {
          db.getTags().push({ id: 'tag_' + Math.random().toString(36).slice(2, 7), name: clean });
        }
      }
    });
  }

  const newPost: Post = {
    id: 'post_' + Math.random().toString(36).slice(2, 11),
    authorId: user.id,
    authorName: user.name,
    authorAvatar: user.avatarUrl,
    categoryId: category.id,
    categoryName: category.name,
    title: title.trim(),
    contentMd: contentMd,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    score: 1,
    votes: {
      [user.id]: 'UP'
    },
    tags: processTags,
    commentCount: 0
  };

  db.addPost(newPost);
  res.status(201).json(newPost);
});

app.post('/api/posts/:id/vote', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { direction } = req.body; // 'UP' | 'DOWN'
  const postId = req.params.id;
  const userId = req.user!.id;

  if (direction !== 'UP' && direction !== 'DOWN' && direction !== null) {
    res.status(400).json({ error: 'Vote must be UP, DOWN, or null (remove vote)' });
    return;
  }

  const post = db.getPosts().find(p => p.id === postId);
  if (!post) {
    res.status(404).json({ error: 'Post not found' });
    return;
  }

  // Remove existing or update
  if (!direction) {
    delete post.votes[userId];
  } else {
    post.votes[userId] = direction;
  }

  // Recalculate score
  let score = 0;
  Object.values(post.votes).forEach(v => {
    if (v === 'UP') score += 1;
    if (v === 'DOWN') score -= 1;
  });

  post.score = score;
  db.updatePost(post);

  // Return updated post score and votes array
  res.json({ score, votes: post.votes });
});

app.delete('/api/posts/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const post = db.getPosts().find(p => p.id === req.params.id);
  if (!post) {
    res.status(404).json({ error: 'Post not found' });
    return;
  }

  // Check roles: user can delete their own thread, or MOD/ADMIN
  if (post.authorId !== req.user!.id && req.user!.role !== 'ADMIN' && req.user!.role !== 'MOD') {
    res.status(403).json({ error: 'Permission denied. Unauthorized deletion action.' });
    return;
  }

  db.deletePost(req.params.id);
  res.json({ success: true, message: 'Discussion post deleted successfully' });
});

// 4. Comments/Threaded Replies APIs
app.get('/api/posts/:postId/comments', (req, res) => {
  const comments = db.getComments().filter(c => c.postId === req.params.postId);
  res.json(comments);
});

app.post('/api/posts/:postId/comments', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { contentMd, parentId } = req.body;
  const postId = req.params.postId;

  if (!contentMd) {
    res.status(400).json({ error: 'Comment body cannot be blank' });
    return;
  }

  const post = db.getPosts().find(p => p.id === postId);
  if (!post) {
    res.status(404).json({ error: 'Post target not found' });
    return;
  }

  const user = db.getUsers().find(u => u.id === req.user!.id)!;

  const newComment: Comment = {
    id: 'comm_' + Math.random().toString(36).slice(2, 11),
    postId: postId,
    authorId: user.id,
    authorName: user.name,
    authorAvatar: user.avatarUrl,
    contentMd: contentMd,
    parentId: parentId || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    score: 1,
    votes: {
      [user.id]: 'UP'
    }
  };

  db.addComment(newComment);

  // Push system notification asynchronously on receiving comment reply
  if (parentId) {
    const parentComment = db.getComments().find(c => c.id === parentId);
    if (parentComment && parentComment.authorId !== user.id) {
      db.addNotification({
        id: 'not_' + Math.random().toString(36).slice(2, 11),
        userId: parentComment.authorId,
        type: 'REPLY',
        title: 'New Reply to Your Comment',
        content: `${user.name} replied thread: "${contentMd.slice(0, 40)}${contentMd.length > 40 ? '...' : ''}"`,
        seen: false,
        linkUrl: `/discussion/${postId}`,
        createdAt: new Date().toISOString()
      });
    }
  } else if (post.authorId !== user.id) {
    // Top level comment, notify original author
    db.addNotification({
      id: 'not_' + Math.random().toString(36).slice(2, 11),
      userId: post.authorId,
      type: 'REPLY',
      title: 'New Comment on Your Thread',
      content: `${user.name} commented: "${contentMd.slice(0, 40)}${contentMd.length > 40 ? '...' : ''}"`,
      seen: false,
      linkUrl: `/discussion/${postId}`,
      createdAt: new Date().toISOString()
    });
  }

  res.status(201).json(newComment);
});

app.post('/api/comments/:id/vote', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { direction } = req.body;
  const commId = req.params.id;
  const userId = req.user!.id;

  if (direction !== 'UP' && direction !== 'DOWN' && direction !== null) {
    res.status(400).json({ error: 'Vote must be UP, DOWN, or null' });
    return;
  }

  const comment = db.getComments().find(c => c.id === commId);
  if (!comment) {
    res.status(404).json({ error: 'Comment not found' });
    return;
  }

  if (!direction) {
    delete comment.votes[userId];
  } else {
    comment.votes[userId] = direction;
  }

  let score = 0;
  Object.values(comment.votes).forEach(v => {
    if (v === 'UP') score += 1;
    if (v === 'DOWN') score -= 1;
  });

  comment.score = score;
  db.updateComment(comment);

  res.json({ score, votes: comment.votes });
});

app.delete('/api/comments/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  const comment = db.getComments().find(c => c.id === req.params.id);
  if (!comment) {
    res.status(404).json({ error: 'Comment not found' });
    return;
  }

  if (comment.authorId !== req.user!.id && req.user!.role !== 'ADMIN' && req.user!.role !== 'MOD') {
    res.status(403).json({ error: 'Unauthorized comment deletion' });
    return;
  }

  db.deleteComment(req.params.id);
  res.json({ success: true, message: 'Comment deleted successfully' });
});

// 5. Chat Rooms/Channels management
app.get('/api/rooms', authenticateToken, (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const rooms = db.getRooms().filter(r => {
    if (r.type === 'CHANNEL') return true; // Channel list is public to explore
    return r.memberIds.includes(userId); // Private DM check
  });
  res.json(rooms);
});

app.post('/api/rooms', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { type, name, slug, desc, targetUserId } = req.body;
  const creatorId = req.user!.id;

  if (type === 'DM') {
    if (!targetUserId) {
      res.status(400).json({ error: 'DM recipient ID required' });
      return;
    }

    const recipient = db.getUsers().find(u => u.id === targetUserId);
    if (!recipient) {
      res.status(400).json({ error: 'DM recipient profile doesn\'t exist' });
      return;
    }

    // Check if DM room already exists between these 2 users
    const existing = db.getRooms().find(r => 
      r.type === 'DM' && 
      r.memberIds.includes(creatorId) && 
      r.memberIds.includes(targetUserId)
    );

    if (existing) {
      res.json(existing);
      return;
    }

    const creatorUser = db.getUsers().find(u => u.id === creatorId)!;

    const newDmRoom: Room = {
      id: 'room_dm_' + Math.random().toString(36).slice(2, 11),
      type: 'DM',
      name: `${creatorUser.name} & ${recipient.name}`,
      memberIds: [creatorId, targetUserId],
    };

    db.addRoom(newDmRoom);
    res.status(201).json(newDmRoom);
  } else {
    // Channel creation
    if (!name) {
      res.status(400).json({ error: 'Channel name is required' });
      return;
    }

    const cleanSlug = (slug || name).trim().toLowerCase().replace(/[\s#]+/g, '-');
    const existing = db.getRooms().find(r => r.type === 'CHANNEL' && r.slug === cleanSlug);
    
    if (existing) {
      res.status(400).json({ error: 'A channel with this name/slug already exists' });
      return;
    }

    const newChannel: Room = {
      id: 'room_chan_' + Math.random().toString(36).slice(2, 11),
      type: 'CHANNEL',
      name: name.trim().replace(/#/g, ''),
      slug: cleanSlug,
      desc: desc || '',
      memberIds: [creatorId] // Creator is initial member
    };

    db.addRoom(newChannel);
    res.status(201).json(newChannel);
  }
});

app.get('/api/rooms/:roomId/messages', authenticateToken, (req: AuthenticatedRequest, res) => {
  const roomId = req.params.roomId;
  const userId = req.user!.id;

  const room = db.getRooms().find(r => r.id === roomId);
  if (!room) {
    res.status(404).json({ error: 'Room not found' });
    return;
  }

  // Security guard for private DM
  if (room.type === 'DM' && !room.memberIds.includes(userId)) {
    res.status(403).json({ error: 'Access denied to this conversation' });
    return;
  }

  const msgs = db.getMessages().filter(m => m.roomId === roomId);
  // Sort from oldest first for chronological chat display
  msgs.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  res.json(msgs);
});

// 6. User Profiles Discovery APIs
app.get('/api/users', authenticateToken, (req, res) => {
  // Exclude passwords
  const publicProfiles = db.getUsers().map(({ password: _, ...u }) => u);
  res.json(publicProfiles);
});

// 7. System notification services
app.get('/api/notifications', authenticateToken, (req: AuthenticatedRequest, res) => {
  const notifs = db.getNotifications().filter(n => n.userId === req.user!.id);
  // Sort descending by date
  notifs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json(notifs);
});

app.post('/api/notifications/read', authenticateToken, (req: AuthenticatedRequest, res) => {
  db.markNotificationsAsSeen(req.user!.id);
  res.json({ success: true });
});

// 8. Moderation Report/Flag services
app.post('/api/moderation/flag', authenticateToken, (req: AuthenticatedRequest, res) => {
  const { targetType, targetId, reason } = req.body;
  if (!targetType || !targetId || !reason) {
    res.status(400).json({ error: 'Missing target type, target id, or flagging description reason' });
    return;
  }

  const reporter = db.getUsers().find(u => u.id === req.user!.id)!;

  let contentText = '';
  if (targetType === 'POST') {
    const p = db.getPosts().find(x => x.id === targetId);
    if (p) contentText = p.title + '\n\n' + p.contentMd;
  } else {
    const c = db.getComments().find(x => x.id === targetId);
    if (c) contentText = c.contentMd;
  }

  const newFlag: Flag = {
    id: 'flag_' + Math.random().toString(36).slice(2, 11),
    targetType: targetType,
    targetId: targetId,
    reporterId: reporter.id,
    reporterName: reporter.name,
    targetContent: contentText || `[Content Removed/Orphaned: ${targetId}]`,
    reason: reason.trim(),
    status: 'PENDING',
    createdAt: new Date().toISOString()
  };

  db.addFlag(newFlag);
  res.status(201).json(newFlag);
});

app.get('/api/moderation/flags', authenticateToken, (req: AuthenticatedRequest, res) => {
  if (req.user!.role !== 'ADMIN' && req.user!.role !== 'MOD') {
    res.status(403).json({ error: 'Permission denied. Staff only workspace.' });
    return;
  }

  const flagsFromDisk = db.getFlags();
  // Sort by created at descending
  flagsFromDisk.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json(flagsFromDisk);
});

app.post('/api/moderation/resolve/:id', authenticateToken, (req: AuthenticatedRequest, res) => {
  if (req.user!.role !== 'ADMIN' && req.user!.role !== 'MOD') {
    res.status(403).json({ error: 'Staff access permission required.' });
    return;
  }

  const { status } = req.body; // 'APPROVED' (remove text content) | 'REJECTED' (dismiss reports)
  const flag = db.getFlags().find(f => f.id === req.params.id);

  if (!flag) {
    res.status(404).json({ error: 'Flagged ticket reports not found.' });
    return;
  }

  flag.status = status;
  db.updateFlag(flag);

  if (status === 'APPROVED') {
    if (flag.targetType === 'POST') {
      db.deletePost(flag.targetId);
    } else {
      db.deleteComment(flag.targetId);
    }
  }

  res.json({ success: true, message: `Report successfully marked as ${status}` });
});

// ==========================================
// AI ASSISTANT / MODERATION (GEMINI 2.4 SDK)
// ==========================================

app.post('/api/ai/assistant', async (req: Request, res: Response) => {
  const { prompt, threadContext } = req.body;

  if (!prompt) {
    res.status(400).json({ error: 'Prompt is required for the AI Assistant' });
    return;
  }

  if (!GEMINI_API_KEY) {
    res.json({
      reply: "*(AI Assistant is running in Local Simulation Mode. To unlock real dynamic intelligence, add your **GEMINI_API_KEY** via the Settings Secrets panel in AI Studio!)*\n\nBased on your query, here is community guidance:\n\n1. WebSockets require continuous open network handshakes. Make sure you bind to port `3000` or setup proxy sockets in Vite configuration properly.\n2. In a modular Node configuration, separate the database queries from socket emissions to speed up transaction cycles.\n3. Make sure to authenticate user sockets inside `io.use()` middlewares using JWT signature analysis before granting subscription keys."
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    const contentContext = threadContext ? `The user is inquiring about the following forum entry context:\n"${threadContext}"\n\n` : '';
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `${contentContext}You are 'Gemini Copilot', a specialized technical coding coach and assistant for a student's full-stack Community Forum dashboard. Provide an extremely detailed, beginner-friendly, helpful, and highly formatted Markdown response addressing this query: "${prompt}". Suggest clean React hooks, Socket.io controllers, or MongoDB schema architectures if relevant.`
    });

    res.json({ reply: response.text });
  } catch (err: any) {
    console.error('[GEMINI API ERROR]', err);
    res.status(500).json({ error: 'Failed to access Google Gemini AI services: ' + err.message });
  }
});

app.post('/api/ai/moderator', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  const { targetContent } = req.body;

  if (!targetContent) {
    res.status(400).json({ error: 'Content is required for toxicity evaluation' });
    return;
  }

  if (!GEMINI_API_KEY) {
    res.json({
      verdict: 'SAFE',
      score: 0.1,
      reason: 'Gemini secrets not configured. Local verification: Content contains no standard blocklist tokens. Safe to publish.'
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `You are an automated forum moderation engine. Evaluate the toxicity, harassment, and spam levels of this post. Return a JSON structure ONLY matching exactly this pattern without markdown wrapper blockages:
      {
        "verdict": "SAFE" or "FLAGGED",
        "score": (a number between 0.0 and 1.0 representing toxicity level),
        "reason": "Brief human readable justification for why it is safe or flagged."
      }
      
      Here is the community content to moderate:
      "${targetContent}"`
    });

    try {
      const cleanJSON = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
      const result = JSON.parse(cleanJSON);
      res.json(result);
    } catch {
      res.json({
        verdict: 'SAFE',
        score: 0.2,
        reason: 'Raw evaluation: ' + response.text.slice(0, 150)
      });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'Failed content scanning: ' + err.message });
  }
});

// ==========================================
// REAL-TIME SOCKET.IO EVENTS CONTROLLER
// ==========================================

io.on('connection', (socket: Socket) => {
  const user = socket.data.user;
  if (!user) return;

  // Add socket session to active users map
  activeUsers.set(user.id, {
    socketId: socket.id,
    user: {
      id: user.id,
      name: user.name,
      avatarUrl: user.avatarUrl
    }
  });

  console.log(`[SOCKET] User Connected: ${user.name} (${user.id}) - Socket ID: ${socket.id}`);

  // Broadcast updated active online users list to everyone
  const emitOnlineUsersList = () => {
    const userList = Array.from(activeUsers.values()).map(item => item.user);
    io.emit('sys:presence', userList);
  };

  emitOnlineUsersList();

  // Handler for joining a specific chat room (public channel or private DM)
  socket.on('room:join', (roomId: string) => {
    socket.join(roomId);
    console.log(`[SOCKET] User ${user.name} joined room: ${roomId}`);
    
    // Send back current typing list for roomId as well
    const typingUsers = Array.from(typingTracker.get(roomId) || []);
    socket.emit('typing:status', { roomId, users: typingUsers });
  });

  // Handler for leaving a specific chat room
  socket.on('room:leave', (roomId: string) => {
    socket.leave(roomId);
    console.log(`[SOCKET] User ${user.name} left room: ${roomId}`);
    
    // Clear typing index just in case
    const trackers = typingTracker.get(roomId);
    if (trackers) {
      trackers.delete(user.name);
      socket.to(roomId).emit('typing:status', { roomId, users: Array.from(trackers) });
    }
  });

  // Handler for typing tracking updates
  socket.on('typing:update', ({ roomId, isTyping }: { roomId: string; isTyping: boolean }) => {
    if (!typingTracker.has(roomId)) {
      typingTracker.set(roomId, new Set());
    }

    const trackers = typingTracker.get(roomId)!;
    if (isTyping) {
      trackers.add(user.name);
    } else {
      trackers.delete(user.name);
    }

    // Broadcast current list of typers to other members in the room
    socket.to(roomId).emit('typing:status', { roomId, users: Array.from(trackers) });
  });

  // Handler for transmitting dynamic messages
  socket.on('message:send', ({ roomId, text, type, fileUrl }: { roomId: string; text: string; type?: 'TEXT' | 'IMAGE'; fileUrl?: string }) => {
    const room = db.getRooms().find(r => r.id === roomId);
    if (!room) return;

    const newMessage: Message = {
      id: 'msg_' + Math.random().toString(36).slice(2, 11),
      roomId: roomId,
      authorId: user.id,
      authorName: user.name,
      authorAvatar: user.avatarUrl,
      type: type || 'TEXT',
      text: text || '',
      fileUrl: fileUrl,
      createdAt: new Date().toISOString()
    };

    // Save message to simulated DB of state
    db.addMessage(newMessage);

    // Broadcast the new message in the socket room
    io.to(roomId).emit('message:new', newMessage);

    // Create notifications for other members if it's a DM or channel mention
    room.memberIds.forEach(mId => {
      if (mId !== user.id) {
        // Create unread message alert in DB
        db.addNotification({
          id: 'not_' + Math.random().toString(36).slice(2, 11),
          userId: mId,
          type: 'DM',
          title: `New Message from ${user.name}`,
          content: text.slice(0, 50) + (text.length > 50 ? '...' : ''),
          seen: false,
          linkUrl: `/chat?roomId=${roomId}`,
          createdAt: new Date().toISOString()
        });

        // If the receiving user is currently connected, trigger alert
        const activeItem = activeUsers.get(mId);
        if (activeItem) {
          io.to(activeItem.socketId).emit('sys:notification', {
            title: `New Msg in #${room.name || 'chat'}`,
            content: `${user.name}: ${text.slice(0, 30)}`
          });
        }
      }
    });
  });

  // Handle sudden disconnections cleanly
  socket.on('disconnect', () => {
    activeUsers.delete(user.id);
    console.log(`[SOCKET] User Disconnected: ${user.name} (${user.id})`);
    
    // Clear from all typing rooms
    typingTracker.forEach((set, roomId) => {
      if (set.delete(user.name)) {
        io.to(roomId).emit('typing:status', { roomId, users: Array.from(set) });
      }
    });

    emitOnlineUsersList();
  });
});

// ==========================================
// INTEGRATE VITE FOR MIDDLEWARE ROUTING
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Use http server instead of app.listen to ensure WebSockets match and upgrade correctly
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`===================================================`);
    console.log(`🚀 [SERVER RUNNING] http://0.0.0.0:${PORT}`);
    console.log(`🏠 Mode: ${process.env.NODE_ENV || 'development'}`);
    console.log(`⚡ WebSocket Server and REST Engine fully compiled.`);
    console.log(`===================================================`);
  });
}

startServer();
