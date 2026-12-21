'use strict';
// Two-player online games. The server owns the clock and the score, so neither browser can cheat
// the "Shoot!" window. Players join a room through a share link (/?join=CODE).
const crypto = require('crypto');
const M = require('../public/match.js');

const { WORD_MS, SHOOT_MS, RESULT_MS } = M.TIMING;
const LEAD_MS = 700;           // gap between announcing a turn and "Rock!"
const GRACE_MS = 400;          // network allowance on picks
const REJOIN_MS = 2 * 60 * 1000;    // a player who drops mid-game has this long to come back
const IDLE_ROOM_MS = 15 * 60 * 1000; // a waiting room with nobody connected is closed after this

const rooms = new Map();

const cleanName = (n) => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Player';
function newCode() {
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code;
  do { code = Array.from({ length: 5 }, () => abc[crypto.randomInt(abc.length)]).join(''); } while (rooms.has(code));
  return code;
}

function view(room, seat) {
  const t = room.turn;
  return {
    code: room.code,
    target: room.target,
    you: seat,
    names: room.seats.map((s) => (s ? s.name : null)),
    connected: room.seats.map((s) => !!(s && s.connected)),
    players: room.match ? room.match.players : null,
    phase: room.phase, // waiting | turn | result | paused | over
    turn: t ? { n: t.n, startAt: t.startAt, shootAt: t.shootAt, closeAt: t.closeAt, picked: t.picks.map((p) => p !== undefined) } : null,
    last: room.last,
    winner: room.match && room.match.over ? room.match.winner : null,
    rematch: room.seats.map((s) => !!(s && s.rematch)),
    serverNow: Date.now(),
  };
}

function broadcast(room) {
  room.seats.forEach((s, i) => { if (s && s.socket && s.connected) s.socket.emit('state', view(room, i)); });
}

function clearTimer(room) {
  clearTimeout(room.timer);
  room.timer = null;
}

function closeRoom(room, reason) {
  clearTimer(room);
  room.seats.forEach((s) => {
    clearTimeout(s && s.dropTimer);
    if (s && s.socket && s.connected) s.socket.emit('closed', { reason });
  });
  rooms.delete(room.code);
}

function bothHere(room) {
  return room.seats.every((s) => s && s.connected);
}

function startTurn(room, delay = 0) {
  clearTimer(room);
  if (!bothHere(room) || room.match.over) return;
  const startAt = Date.now() + delay + LEAD_MS;
  const shootAt = startAt + 3 * WORD_MS;
  const closeAt = shootAt + SHOOT_MS;
  room.turn = { n: (room.turn ? room.turn.n : 0) + 1, startAt, shootAt, closeAt, picks: [undefined, undefined] };
  room.phase = 'turn';
  room.timer = setTimeout(() => resolveTurn(room), closeAt + GRACE_MS - Date.now());
  broadcast(room);
}

function resolveTurn(room) {
  clearTimer(room);
  const t = room.turn;
  if (!t || room.phase !== 'turn') return;
  const result = M.playTurn(room.match, t.picks.map((p) => (p === undefined ? null : p)));
  room.last = { n: t.n, ...result };
  if (room.match.over) {
    room.phase = 'over';
  } else {
    room.phase = 'result';
    room.timer = setTimeout(() => startTurn(room), RESULT_MS);
  }
  broadcast(room);
}

function startMatch(room) {
  room.match = M.newMatch(room.target);
  room.last = null;
  room.seats.forEach((s) => { s.rematch = false; });
  startTurn(room, 900);
}

function seatFor(socket, room, seat) {
  const s = room.seats[seat];
  clearTimeout(s.dropTimer);
  if (s.socket && s.socket !== socket) s.socket.data.room = null;
  s.socket = socket;
  s.connected = true;
  socket.data.room = { code: room.code, seat };
}

function install(io) {
  io.on('connection', (socket) => {
    socket.data.room = null;
    const ack = (fn) => (typeof fn === 'function' ? fn : () => {});
    const current = () => {
      const r = socket.data.room;
      const room = r && rooms.get(r.code);
      return room ? { room, seat: r.seat } : null;
    };

    socket.on('create', (msg, cb) => {
      leave(socket, false);
      const room = {
        code: newCode(),
        target: M.clampTarget(msg && msg.target),
        seats: [{ token: crypto.randomUUID(), name: cleanName(msg && msg.name), rematch: false }, null],
        phase: 'waiting',
        match: null,
        turn: null,
        last: null,
        timer: null,
        createdAt: Date.now(),
      };
      rooms.set(room.code, room);
      seatFor(socket, room, 0);
      ack(cb)({ ok: true, code: room.code, token: room.seats[0].token });
      broadcast(room);
    });

    // Look at a room before joining, to show "Join Sam's game".
    socket.on('peek', (msg, cb) => {
      const room = rooms.get(String((msg && msg.code) || '').toUpperCase());
      if (!room) return ack(cb)({ ok: false, error: 'That game link has expired or is wrong.' });
      if (room.seats[1]) return ack(cb)({ ok: false, error: 'That game already has two players.' });
      ack(cb)({ ok: true, host: room.seats[0].name, target: room.target });
    });

    socket.on('join', (msg, cb) => {
      const room = rooms.get(String((msg && msg.code) || '').toUpperCase());
      if (!room) return ack(cb)({ ok: false, error: 'That game link has expired or is wrong.' });
      if (room.seats[1]) return ack(cb)({ ok: false, error: 'That game already has two players.' });
      leave(socket, false);
      room.seats[1] = { token: crypto.randomUUID(), name: cleanName(msg && msg.name), rematch: false };
      seatFor(socket, room, 1);
      ack(cb)({ ok: true, code: room.code, token: room.seats[1].token });
      startMatch(room);
    });

    // Coming back after a dropped connection (phone locked, wifi blip, page reload).
    socket.on('resume', (msg, cb) => {
      const room = rooms.get(String((msg && msg.code) || '').toUpperCase());
      const seat = room ? room.seats.findIndex((s) => s && s.token === (msg && msg.token)) : -1;
      if (seat < 0) return ack(cb)({ ok: false });
      seatFor(socket, room, seat);
      ack(cb)({ ok: true, code: room.code, token: room.seats[seat].token });
      if (room.phase === 'paused' && bothHere(room)) startTurn(room, 900);
      else broadcast(room);
    });

    socket.on('pick', (msg) => {
      const c = current();
      if (!c) return;
      const { room, seat } = c;
      const t = room.turn;
      const now = Date.now();
      if (room.phase !== 'turn' || !t || !msg || msg.n !== t.n) return;
      if (t.picks[seat] !== undefined) return; // no changing your mind
      if (now < t.shootAt - GRACE_MS || now > t.closeAt + GRACE_MS) return; // only on "Shoot!"
      if (!M.canPick(room.match, seat, msg.pick)) return;
      t.picks[seat] = msg.pick;
      if (t.picks.every((p) => p !== undefined)) resolveTurn(room);
      else broadcast(room);
    });

    socket.on('rematch', () => {
      const c = current();
      if (!c || c.room.phase !== 'over') return;
      c.room.seats[c.seat].rematch = true;
      if (c.room.seats.every((s) => s && s.rematch)) startMatch(c.room);
      else broadcast(c.room);
    });

    socket.on('leave', () => leave(socket, true));
    socket.on('disconnect', () => drop(socket));
  });
}

function leave(socket, notify) {
  const r = socket.data.room;
  const room = r && rooms.get(r.code);
  socket.data.room = null;
  if (!room) return;
  if (notify) closeRoom(room, `${room.seats[r.seat].name} left the game.`);
  else closeRoom(room, 'The other player left the game.');
}

function drop(socket) {
  const r = socket.data.room;
  const room = r && rooms.get(r.code);
  if (!room) return;
  const s = room.seats[r.seat];
  if (!s || s.socket !== socket) return;
  s.connected = false;
  // Don't hand out points while someone is gone: cancel the turn and wait for them.
  if (room.phase === 'turn' || room.phase === 'result') {
    clearTimer(room);
    room.phase = 'paused';
    room.turn = null;
  }
  const wait = room.phase === 'waiting' ? IDLE_ROOM_MS : REJOIN_MS;
  s.dropTimer = setTimeout(() => closeRoom(room, `${s.name} disconnected.`), wait);
  broadcast(room);
}

module.exports = { install, rooms };
