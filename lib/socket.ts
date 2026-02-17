import { io, Socket } from 'socket.io-client';
import { getApiUrl } from './query-client';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const url = getApiUrl();
    socket = io(url, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  }
  return socket;
}

export function joinBranch(branchId: number) {
  const s = getSocket();
  s.emit('join-branch', branchId);
}

export function onEvent(event: string, callback: (data: any) => void) {
  const s = getSocket();
  s.on(event, callback);
  return () => { s.off(event, callback); };
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
