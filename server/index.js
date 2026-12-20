'use strict';
const path = require('path');
const express = require('express');
const auth = require('./auth');

const app = express();
app.set('trust proxy', 1); // Railway and similar hosts sit behind an HTTPS proxy
app.get('/healthz', (req, res) => res.send('ok'));
auth.install(app);
app.use(express.static(path.join(__dirname, '..', 'public')));

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`Ultra RPS is running on http://localhost:${PORT}`);
  console.log(auth.enabled ? 'Password protection is ON (SITE_PASSWORD is set).' : 'Password protection is OFF (set SITE_PASSWORD to turn it on).');
});
