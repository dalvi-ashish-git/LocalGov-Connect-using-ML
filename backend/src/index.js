import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import issueRoutes from './routes/issueRoutes.js';
import citizenRoutes from './routes/citizenRoutes.js';
import officialRoutes from './routes/officialRoutes.js';

dotenv.config();
const app = express();
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());
app.use('/uploads', express.static('uploads'));
app.get('/', (_req, res) => res.json({ message: 'LocalGov Connect Express Backend is running!' }));
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'express-backend' }));
app.use('/api/auth', authRoutes);
app.use('/api/issues', issueRoutes);
app.use('/api/citizens', citizenRoutes);
app.use('/api/officials', officialRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Express backend running on http://localhost:${PORT}`));
