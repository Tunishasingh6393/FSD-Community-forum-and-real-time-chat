import { Server as SocketServer, Socket } from 'socket.io';
import { db } from '../config/db';
import { Message } from '../../client/src/types';

// Active online socket sessions tracker
// userId => { socketId, userProfile }
export const activeUsers = new Map<string, { socketId: string; user: { id: string; name: string; avatarUrl: string } }>();

// Typing indicators tracker
// roomId => Set of user names
const typingTracker = new Map<string, Set<string>>();

export function setupChatSockets(io: SocketServer) {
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

    // Handler for joining room
    socket.on('room:join', (roomId: string) => {
      socket.join(roomId);
      console.log(`[SOCKET] User ${user.name} joined room: ${roomId}`);
      
      const typingUsers = Array.from(typingTracker.get(roomId) || []);
      socket.emit('typing:status', { roomId, users: typingUsers });
    });

    // Handler for leaving room
    socket.on('room:leave', (roomId: string) => {
      socket.leave(roomId);
      console.log(`[SOCKET] User ${user.name} left room: ${roomId}`);
      
      const trackers = typingTracker.get(roomId);
      if (trackers) {
        trackers.delete(user.name);
        socket.to(roomId).emit('typing:status', { roomId, users: Array.from(trackers) });
      }
    });

    // Handler for typing indicators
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

      socket.to(roomId).emit('typing:status', { roomId, users: Array.from(trackers) });
    });

    // Handler for messaging stream packets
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

      db.addMessage(newMessage);

      io.to(roomId).emit('message:new', newMessage);

      // System notification distribution
      room.memberIds.forEach(mId => {
        if (mId !== user.id) {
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

    // Handle clean disconnects
    socket.on('disconnect', () => {
      activeUsers.delete(user.id);
      console.log(`[SOCKET] User Disconnected: ${user.name} (${user.id})`);
      
      typingTracker.forEach((set, roomId) => {
        if (set.delete(user.name)) {
          io.to(roomId).emit('typing:status', { roomId, users: Array.from(set) });
        }
      });

      emitOnlineUsersList();
    });
  });
}
