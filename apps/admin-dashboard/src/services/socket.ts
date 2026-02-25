import { io, Socket } from 'socket.io-client';
import { useStore } from '../store/useStore.js';
import toast from 'react-hot-toast';

let socket: Socket | null = null;

export function connectAdminSocket(token: string) {
  if (socket?.connected) return socket;

  const url = import.meta.env.VITE_API_URL || 'http://localhost:3000';

  socket = io(url, {
    auth: { token },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  socket.on('connect', () => {
    useStore.getState().setSocketConnected(true);
  });

  socket.on('disconnect', () => {
    useStore.getState().setSocketConnected(false);
  });

  socket.on('machine:status', (data: { machineId: string; status: string }) => {
    useStore.getState().updateMachineStatus(data.machineId, data.status);
  });

  socket.on('machine:alert', (data: any) => {
    useStore.getState().addAlert(data);
    toast.error(`Alerta: ${data.message || 'Novo alerta de maquina'}`);
  });

  return socket;
}

export function disconnectAdminSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
    useStore.getState().setSocketConnected(false);
  }
}

export function getAdminSocket() {
  return socket;
}
