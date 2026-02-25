import { io, Socket } from 'socket.io-client';
import { useStore } from '../store/useStore.js';
import { WS_EVENTS } from '@jukebox/shared';
import toast from 'react-hot-toast';

let socket: Socket | null = null;

export function connectSocket(token: string, machineId: string) {
  if (socket?.connected) return socket;

  const url = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  socket = io(url, {
    auth: { token },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
  });

  socket.on('connect', () => {
    socket?.emit(WS_EVENTS.JOIN_MACHINE, machineId);
  });

  socket.on(WS_EVENTS.QUEUE_UPDATED, ({ queue }) => {
    useStore.getState().setQueue(queue);
  });

  socket.on(WS_EVENTS.QUEUE_SONG_PLAYING, ({ item }) => {
    useStore.getState().setNowPlaying(item);
  });

  socket.on(WS_EVENTS.WALLET_UPDATED, ({ balance }) => {
    useStore.getState().setWalletBalance(balance);
  });

  socket.on(WS_EVENTS.PAYMENT_CONFIRMED, ({ amount }) => {
    toast.success(`Crédito adicionado: R$ ${(amount / 100).toFixed(2)}`);
  });

  socket.on(WS_EVENTS.PAYMENT_FAILED, ({ reason }) => {
    toast.error(`Pagamento falhou: ${reason}`);
  });

  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

export function getSocket() {
  return socket;
}
