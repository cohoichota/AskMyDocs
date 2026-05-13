import express from 'express';
import { handleChatMessage } from '../controllers/chat.controller';
import { authenticate } from '../middleware/auth';

const router = express.Router();

router.use(authenticate);

router.post('/:sessionId/message', handleChatMessage);

export default router;
