import ws from 'k6/ws';
import { check } from 'k6';

export const options = {};

export default function () {
  let url = 'ws://localhost:8080';
  // url = 'ws://172.31.29.240:8080'; // Prod Server

  const res = ws.connect(url, {}, function (socket) {
    socket.on('open', () => {});

    socket.on('message', (data) => {
      // console.log('received:', data);
    });

    socket.on('close', () => {
      // console.log('disconnected');
    });

    socket.on('error', (e) => {
      console.log('error:', e.error());
    });
  });

  check(res, {
    'status is 101 (WebSocket upgrade)': (r) => r && r.status === 101,
  });
}
