import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import path from 'path';
import { Server as SocketServer } from 'socket.io';
import jwt from 'jsonwebtoken';

// Configuration DB state
import { db } from './config/db';

// Modular REST Router endpoints
import authRoutes from './routes/authRoutes';
import forumRoutes from './routes/forumRoutes';
import chatRoutes from './routes/chatRoutes';
import aiRoutes from './routes/aiRoutes';

// Modular WebSocket dispatcher
import { setupChatSockets } from './sockets/chatSockets';

const JWT_SECRET = process.env.JWT_SECRET || 'community_realtime_super_secret_key_19283';

const app = express();
const server = http.createServer(app);
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

// Set up unified Socket.IO pipeline with CORS fallback
const io = new SocketServer(server, {
  cors: {
    origin: '*',
  },
  pingTimeout: 60000,
});

// Authenticate socket handshakes via JWT middleware before resolving events
io.use((socket, next) => {
  const token = socket.handshake.auth.token || socket.handshake.headers['authorization'];
  
  if (!token) {
    return next(new Error('Authentication error: Token missing'));
  }

  try {
    const rawToken = token.startsWith('Bearer ') ? token.slice(7) : token;
    const decoded = jwt.verify(rawToken, JWT_SECRET) as { id: string; email: string; role: any };
    
    const profile = db.getUsers().find(u => u.id === decoded.id);
    if (!profile) {
      return next(new Error('Authentication error: User profiles not matching'));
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

// Mount modular sub-routers
app.use('/api', authRoutes);
app.use('/api', forumRoutes);
app.use('/api', chatRoutes);
app.use('/api', aiRoutes);

// Database seed reset endpoint
app.post('/api/sys/reset', (req, res) => {
  db.resetDatabase();
  res.json({ message: 'Database reset to original seed state.' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Bind socket dispatcher handlers
setupChatSockets(io);

// Static Client build serving handler
const distPath = path.join(__dirname, '../client/dist');
app.use(express.static(distPath));

app.get('*', (req: Request, res: Response) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// Launch listener bind
server.listen(PORT, '0.0.0.0', () => {
  console.log(`===================================================`);
  console.log(`🚀 [SERVER RUNNING] http://0.0.0.0:${PORT}`);
  console.log(`⚡ Sockets server and REST API modules fully configured.`);
  console.log(`===================================================`);
});
