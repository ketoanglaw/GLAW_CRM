import { Router } from 'express';
import { z } from 'zod';
import * as authService from './auth.service.js';
import { authenticate, attachUserFromDb } from '../middleware/auth.js';
import { AppError } from '../utils/errors.js';

const router = Router();

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = loginSchema.parse(req.body);
    const { authUser, accessToken, refreshToken } = await authService.login(username, password);

    res.cookie('access_token', accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
    res.cookie('refresh_token', refreshToken, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });

    res.json({ user: authUser });
  } catch (e) {
    next(e);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refresh_token;
    if (!refreshToken) throw new AppError(401, 'Chưa đăng nhập');

    const { authUser, accessToken, refreshToken: newRefresh } =
      await authService.refresh(refreshToken);

    res.cookie('access_token', accessToken, { ...cookieOptions, maxAge: 15 * 60 * 1000 });
    res.cookie('refresh_token', newRefresh, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });

    res.json({ user: authUser });
  } catch (e) {
    next(e);
  }
});

router.post('/logout', authenticate, attachUserFromDb(), async (req, res, next) => {
  try {
    if (req.user) await authService.logout(req.user.id);
    res.clearCookie('access_token', cookieOptions);
    res.clearCookie('refresh_token', cookieOptions);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.get('/me', authenticate, attachUserFromDb(), (req, res) => {
  res.json({ user: req.user });
});

export default router;
