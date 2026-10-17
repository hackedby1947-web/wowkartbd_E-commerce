// src/socket/socket.js
import { io } from 'socket.io-client';

const URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// 🔒 Admin login token সহ socket — server শুধু তখনই নতুন order / message পাঠায়
export const createAdminSocket = (options = {}) =>
  io(URL, {
    reconnection: true,
    ...options,
    auth: (cb) => cb({ token: localStorage.getItem('token') }),
  });

const socket = createAdminSocket({ autoConnect: false });

export default socket;
