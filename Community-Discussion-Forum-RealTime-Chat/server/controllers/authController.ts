import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { db, hashPassword } from '../config/db';
import { User } from '../../client/src/types';
import { AuthenticatedRequest } from '../middleware/auth';

const JWT_SECRET = process.env.JWT_SECRET || 'community_realtime_super_secret_key_19283';

export const register = (req: Request, res: Response) => {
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
    role: 'MEMBER',
    bio: bio || '',
    createdAt: new Date().toISOString()
  };

  db.addUser(newUser);

  const token = jwt.sign({ id: newUser.id, email: newUser.email, role: newUser.role }, JWT_SECRET, { expiresIn: '7d' });

  const { password: _, ...userNoPass } = newUser;
  res.status(201).json({ token, user: userNoPass });
};

export const login = (req: Request, res: Response) => {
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

  const { password: _, ...userNoPass } = user;
  res.json({ token, user: userNoPass });
};

export const getMe = (req: AuthenticatedRequest, res: Response) => {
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
};
