import { io, Socket } from 'socket.io-client';

/**
 * Socket.IO connection manager.
 * Handles server-side handshake upgrade with Bearer authorization filter token.
 */
let socketInstance: Socket | null = null;

export const initiateSocketConnection = (token: string): Socket => {
  if (socketInstance) {
    return socketInstance;
  }

  socketInstance = io('/', {
    auth: {
      token: `Bearer ${token}`
    },
    reconnectionDelay: 1500,
    reconnectionAttempts: 10
  });

  socketInstance.on('connect', () => {
    console.log('⚡ [SOCKET SUCCESS] Handshake established with backend node:', socketInstance?.id);
  });

  socketInstance.on('disconnect', (reason) => {
    console.warn('⚠️ [SOCKET CLOSED] Connection offline:', reason);
  });

  return socketInstance;
};

export const disconnectSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
    console.log('🔌 [SOCKET DISCONNECTED] Active session closed cleanly.');
  }
};

export const getSocket = (): Socket | null => {
  return socketInstance;
};
