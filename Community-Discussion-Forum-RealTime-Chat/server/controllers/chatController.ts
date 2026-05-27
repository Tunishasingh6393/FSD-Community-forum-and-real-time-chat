import { Request, Response } from 'express';
import { db } from '../config/db';
import { Room, Flag, User } from '../../client/src/types';
import { AuthenticatedRequest } from '../middleware/auth';

export const getUsersList = (req: Request, res: Response) => {
  const publicProfiles = db.getUsers().map(({ password: _, ...u }) => u);
  res.json(publicProfiles);
};

export const getRooms = (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const rooms = db.getRooms().filter(r => {
    if (r.type === 'CHANNEL') return true;
    return r.memberIds.includes(userId);
  });
  res.json(rooms);
};

export const createRoom = (req: AuthenticatedRequest, res: Response) => {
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
      memberIds: [creatorId]
    };

    db.addRoom(newChannel);
    res.status(201).json(newChannel);
  }
};

export const getMessagesForRoom = (req: AuthenticatedRequest, res: Response) => {
  const roomId = req.params.roomId;
  const userId = req.user!.id;

  const room = db.getRooms().find(r => r.id === roomId);
  if (!room) {
    res.status(404).json({ error: 'Room not found' });
    return;
  }

  if (room.type === 'DM' && !room.memberIds.includes(userId)) {
    res.status(403).json({ error: 'Access denied to this conversation' });
    return;
  }

  const msgs = db.getMessages().filter(m => m.roomId === roomId);
  msgs.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  res.json(msgs);
};

export const getNotifications = (req: AuthenticatedRequest, res: Response) => {
  const notifs = db.getNotifications().filter(n => n.userId === req.user!.id);
  notifs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json(notifs);
};

export const markNotificationsRead = (req: AuthenticatedRequest, res: Response) => {
  db.markNotificationsAsSeen(req.user!.id);
  res.json({ success: true });
};

export const submitReport = (req: AuthenticatedRequest, res: Response) => {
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
};

export const getFlagsList = (req: AuthenticatedRequest, res: Response) => {
  if (req.user!.role !== 'ADMIN' && req.user!.role !== 'MOD') {
    res.status(403).json({ error: 'Permission denied. Staff only workspace.' });
    return;
  }

  const flagsFromDisk = db.getFlags();
  flagsFromDisk.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json(flagsFromDisk);
};

export const resolveFlag = (req: AuthenticatedRequest, res: Response) => {
  if (req.user!.role !== 'ADMIN' && req.user!.role !== 'MOD') {
    res.status(403).json({ error: 'Staff access permission required.' });
    return;
  }

  const { status } = req.body;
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
};
