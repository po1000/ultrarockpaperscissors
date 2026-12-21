'use strict';
const http = require('http');
const path = require('path');
const express = require('express');
const { Server } = require('socket.io');
const auth = require('./auth');
const rooms = require('./rooms');

const app = express();
app.set('trust proxy', 1); // Railway and similar hosts sit behind an HTTPS proxy
app.get('/healthz', (req, res) => res.send('ok'));
auth.install(app);
app.use(express.static(path.join(__dirname, '..', 'public')));

const server = http.createServer(app);
const io = new Server(server, { pingInterval: 10000, pingTimeout: 20000 });
io.use(auth.socketGuard);
rooms.install(io);

const PORT = Number(process.env.PORT) || 3000;
server.listen(PORT, () => {
  console.log(`Ultra RPS is running on http://localhost:${PORT}`);
  console.log(auth.enabled ? 'Password protection is ON (SITE_PASSWORD is set).' : 'Password protection is OFF (set SITE_PASSWORD to turn it on).');
});
