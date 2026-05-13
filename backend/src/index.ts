import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import env from './config/env';

import authRoutes from './routes/auth.routes';
import documentRoutes from './routes/document.routes';
import sessionRoutes from './routes/session.routes';
import chatRoutes from './routes/chat.routes';

const app = express();
const prisma = new PrismaClient();

app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/chat', chatRoutes);

// Start workers
import './workers/ingestion.worker';

const PORT = env.PORT || 3001;

async function start() {
  try {
    await prisma.$connect();
    console.log('Connected to database');
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();
