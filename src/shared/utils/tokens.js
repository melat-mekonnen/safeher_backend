import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';
import { NotImplementedError } from '../errors/app-errors.js';

export function createAccessToken(payload) {
  if (!env.JWT_SECRET) throw new NotImplementedError('JWT_SECRET must be configured before authentication can be enabled');
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

export function verifyAccessToken(token) {
  if (!env.JWT_SECRET) throw new NotImplementedError('JWT_SECRET must be configured before authentication can be enabled');
  return jwt.verify(token, env.JWT_SECRET);
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}
