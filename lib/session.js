// session.js — 会话管理
import { createHash, randomBytes } from 'crypto';

const sessions = new Map(); // token -> { createdAt, expiresAt }
const SESSION_TTL = 7 * 24 * 60 * 60 * 1000; // 7 天

export function createSession() {
  const token = randomBytes(32).toString('hex');
  sessions.set(token, {
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL
  });
  return token;
}

export function validateSession(token) {
  if (!token) return false;
  const sess = sessions.get(token);
  if (!sess) return false;
  if (Date.now() > sess.expiresAt) {
    sessions.delete(token);
    return false;
  }
  return true;
}

export function destroySession(token) {
  sessions.delete(token);
}
