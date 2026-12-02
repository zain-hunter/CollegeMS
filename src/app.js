import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { swaggerSpec } from './config/swagger.js';
import { requestContext } from './middleware/requestContext.js';
import { sanitizeMongoInput } from './middleware/sanitize.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { healthRoutes } from './routes/health.routes.js';
import { AppError } from './utils/errors.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { userRoutes } from './modules/users/user.routes.js';
import { academicRoutes } from './modules/academic/academic.routes.js';
import { attendanceRoutes } from './modules/attendance/attendance.routes.js';
import { examRoutes, resultRoutes } from './modules/exams/exam.routes.js';
import { financeRoutes } from './modules/finance/finance.routes.js';
import { admissionRoutes } from './modules/admissions/admission.routes.js';
import { hrRoutes } from './modules/hr/hr.routes.js';
import { managementRoutes } from './modules/management/management.routes.js';
import { campusRoutes } from './modules/campus/campus.routes.js';
import { notificationRoutes } from './modules/notifications/notification.routes.js';
import { documentRoutes } from './modules/documents/document.routes.js';
import { auditRequest } from './modules/audit/audit.middleware.js';
import { auditRoutes } from './modules/audit/audit.routes.js';

export const app = express();

app.disable('x-powered-by');
app.set('trust proxy', env.isProduction ? 1 : false);

app.use(requestContext);
app.use(auditRequest);
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (env.CLIENT_URL.split(',').map((url) => url.trim()).includes(origin)) {
        return callback(null, true);
      }
      callback(new AppError('Origin is not allowed by CORS', 403));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  }),
);
app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(sanitizeMongoInput);

app.use(
  '/api/v1',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  }),
);

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1', academicRoutes);
app.use('/api/v1/attendance', attendanceRoutes);
app.use('/api/v1/exams', examRoutes);
app.use('/api/v1/results', resultRoutes);
app.use('/api/v1', financeRoutes);
app.use('/api/v1/admissions', admissionRoutes);
app.use('/api/v1', hrRoutes);
app.use('/api/v1/management', managementRoutes);
app.use('/api/v1/campus', campusRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/documents', documentRoutes);
app.use('/api/v1/audit-logs', auditRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
