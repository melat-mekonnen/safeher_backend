import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';

export function createAccessToken(payload) {
  if (!env.JWT_SECRET) throw new Error('JWT_SECRET is not configured');
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

export function verifyAccessToken(token) {
  if (!env.JWT_SECRET) throw new Error('JWT_SECRET is not configured');
  return jwt.verify(token, env.JWT_SECRET);
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}
