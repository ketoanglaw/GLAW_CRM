import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { signAccessToken, type AuthUser } from '../middleware/auth.js';

const BCRYPT_ROUNDS = 12;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? 'dev-refresh-secret';
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

export async function login(username: string, password: string) {
  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || user.status !== 'active') {
    throw new AppError(401, 'Tên đăng nhập hoặc mật khẩu không đúng');
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new AppError(423, 'Tài khoản tạm khóa do đăng nhập sai nhiều lần. Thử lại sau 15 phút.');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    const attempts = user.failedLoginAttempts + 1;
    const update: { failedLoginAttempts: number; lockedUntil?: Date } = {
      failedLoginAttempts: attempts,
    };
    if (attempts >= MAX_FAILED_ATTEMPTS) {
      update.lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
      update.failedLoginAttempts = 0;
    }
    await prisma.user.update({ where: { id: user.id }, data: update });
    throw new AppError(401, 'Tên đăng nhập hoặc mật khẩu không đúng');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { failedLoginAttempts: 0, lockedUntil: null },
  });

  const authUser: AuthUser = {
    id: user.id,
    username: user.username,
    role: user.role,
    fullName: user.fullName,
    email: user.email,
  };

  const accessToken = signAccessToken(authUser);
  const refreshToken = jwt.sign({ sub: user.id }, REFRESH_SECRET, { expiresIn: '7d' });

  await prisma.user.update({
    where: { id: user.id },
    data: { refreshToken },
  });

  return { authUser, accessToken, refreshToken };
}

export async function refresh(refreshToken: string) {
  let payload: { sub: string };
  try {
    payload = jwt.verify(refreshToken, REFRESH_SECRET) as { sub: string };
  } catch {
    throw new AppError(401, 'Refresh token không hợp lệ');
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || user.status !== 'active' || user.refreshToken !== refreshToken) {
    throw new AppError(401, 'Refresh token không hợp lệ');
  }

  const authUser: AuthUser = {
    id: user.id,
    username: user.username,
    role: user.role,
    fullName: user.fullName,
    email: user.email,
  };

  const accessToken = signAccessToken(authUser);
  const newRefresh = jwt.sign({ sub: user.id }, REFRESH_SECRET, { expiresIn: '7d' });
  await prisma.user.update({
    where: { id: user.id },
    data: { refreshToken: newRefresh },
  });

  return { authUser, accessToken, refreshToken: newRefresh };
}

export async function logout(userId: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { refreshToken: null },
  });
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}
