import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import authRoutes from './auth/auth.routes.js';
import usersRoutes from './users/users.routes.js';
import dashboardRoutes from './dashboard/dashboard.routes.js';
import hrRoutes from './hr/hr.routes.js';
import catalogRoutes from './catalog/catalog.routes.js';
import crmRoutes from './crm/crm.routes.js';
import financeRoutes from './finance/finance.routes.js';
import operationsRoutes from './operations/operations.routes.js';
import adminRoutes from './admin/admin.routes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { startScheduler } from './scheduler/index.js';
import { startEmailWorker } from './notifications/email.worker.js';

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:5173';

app.use(helmet());
app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 1000, standardHeaders: true, legacyHeaders: false }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'glaw-api' }));

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/hr', hrRoutes);
app.use('/api/catalog', catalogRoutes);
app.use('/api/crm', crmRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/operations', operationsRoutes);
app.use('/api/admin', adminRoutes);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`GLAW API listening on port ${PORT}`);
  startScheduler();
  startEmailWorker();
});
