import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import os from 'node:os';
import { createUpiMiddleware } from './src/server/upiMiddleware.js';

const VIRTUAL_ADAPTER_RE = /(vmware|virtualbox|vbox|wsl|hyper-v|vethernet|docker|loopback|tailscale|zerotier|hamachi|tun|tap)/i;

function detectLanIps() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, addrs] of Object.entries(interfaces)) {
    if (!addrs || VIRTUAL_ADAPTER_RE.test(name)) continue;
    for (const addr of addrs) {
      if (addr.family === 'IPv4' && !addr.internal && !addr.address.startsWith('169.254.')) {
        candidates.push({ name, address: addr.address });
      }
    }
  }

  candidates.sort((a, b) => {
    const aWifi = /wi-?fi|wlan|wireless/i.test(a.name) ? 0 : 1;
    const bWifi = /wi-?fi|wlan|wireless/i.test(b.name) ? 0 : 1;
    return aWifi - bWifi;
  });

  return candidates;
}

function upiAndLanPlugin() {
  const middleware = createUpiMiddleware();
  const attach = (middlewares) => {
    middlewares.use('/__lan-ip', (_req, res) => {
      const ips = detectLanIps();
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ ip: ips[0]?.address || null, ips }));
    });
    middlewares.use(middleware);
  };

  return {
    name: 'fundtrace-upi-lan',
    configureServer(server) {
      attach(server.middlewares);
    },
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), upiAndLanPlugin()],
  server: {
    host: true,
  },
  preview: {
    host: true,
  },
});
