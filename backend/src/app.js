import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env, isSupabaseConfigured } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import departmentRoutes from './routes/department.routes.js';
import doctorRoutes from './routes/doctor.routes.js';
import slotRoutes from './routes/slot.routes.js';
import otpRoutes from './routes/otp.routes.js';
import appointmentRoutes from './routes/appointment.routes.js';

const app = express();

app.use(helmet());

const normalizeOrigin = (url = '') => url.trim().replace(/\/+$/, '');
const configuredOrigins = env.FRONTEND_URL.split(',').map(normalizeOrigin).filter(Boolean);
if (env.NODE_ENV !== 'production') {
  configuredOrigins.push('http://127.0.0.1:5173', 'http://localhost:5173');
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const cleanOrigin = normalizeOrigin(origin);
      const isConfigured = configuredOrigins.includes(cleanOrigin);
      const isVercelDomain = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(cleanOrigin);
      if (isConfigured || isVercelDomain) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${cleanOrigin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/', (_req, res) => {
  res.json({
    success: true,
    service: 'CareConnect AI API',
    status: 'running',
    health: '/api/health',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    service: 'CareConnect AI API',
    hospital: 'CarePlus Multispeciality Hospital',
    timezone: 'Asia/Kolkata',
    database_configured: isSupabaseConfigured(),
    gemini_model: env.GEMINI_MODEL,
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/slots', slotRoutes);
app.use('/api/otp', otpRoutes);
app.use('/api/appointments', appointmentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
