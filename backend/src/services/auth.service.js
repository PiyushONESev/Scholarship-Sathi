import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/error.middleware.js';

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: env.JWT_EXPIRES_IN }
  );
}

function toSafeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    profile: row.profile || {}
  };
}

export async function registerUser({ name, email, password, profile }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await query('SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1', [normalizedEmail]);
  if (existing.rowCount > 0) {
    throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const { rows } = await query(
    `INSERT INTO users (name, email, password_hash, profile)
     VALUES ($1, $2, $3, $4::jsonb)
     RETURNING id, name, email, profile`,
    [name.trim(), normalizedEmail, passwordHash, JSON.stringify(profile || {})]
  );

  const user = toSafeUser(rows[0]);
  const token = signToken(user);
  return { token, user };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const { rows } = await query(
    'SELECT id, name, email, password_hash, profile FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
    [normalizedEmail]
  );

  if (rows.length === 0) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const row = rows[0];
  const isValid = await bcrypt.compare(password, row.password_hash);
  if (!isValid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  }

  const user = toSafeUser(row);
  const token = signToken(user);
  return { token, user };
}

export async function getCurrentUser(userId) {
  const { rows } = await query('SELECT id, name, email, profile FROM users WHERE id = $1 LIMIT 1', [userId]);
  if (rows.length === 0) {
    throw new AppError(404, 'NOT_FOUND', 'User not found.');
  }
  return toSafeUser(rows[0]);
}
