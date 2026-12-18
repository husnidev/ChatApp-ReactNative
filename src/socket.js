import { io } from "socket.io-client";

// GANTI IP INI DENGAN IP LAPTOP KAMU
// export const SOCKET_URL = 'http://192.168.1.10:3000';
export const SOCKET_URL = "https://ns0vc19s-3000.asse.devtunnels.ms/";

export const socket = io(SOCKET_URL, {
  transports: ["websocket"],
  autoConnect: false,
});
