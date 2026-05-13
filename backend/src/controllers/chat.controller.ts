import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { ragStream } from '../services/rag.service';

const prisma = new PrismaClient();

export async function handleChatMessage(req: Request, res: Response) {
  let sessionId: string | undefined;
  let userId: string | undefined;
  let messageLength: number | undefined;
  try {
    if (!req.user) return res.status(401).json({ error: { message: 'Unauthorized' } });

    sessionId = req.params.sessionId as string | undefined;
    const { message } = req.body;
    userId = req.user.id;
    messageLength = typeof message === 'string' ? message.length : undefined;

    console.info('[chat] request start', { sessionId, userId, messageLength });

    if (!message) {
      return res.status(400).json({ error: { message: 'Message is required' } });
    }

    const session = await prisma.session.findUnique({ where: { id: sessionId as string } });
    if (!session || session.userId !== userId) {
      return res.status(404).json({ error: { message: 'Session not found' } });
    }

    console.info('[chat] session ok', { sessionId, userId });

    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Run RAG pipeline (pass the model stored in the session)
    const stream = ragStream(sessionId as string, message as string, userId, session.model as 'gemini' | 'openai');
    console.info('[chat] stream start', { sessionId, userId, model: session.model });
    
    for await (const chunk of stream) {
      res.write(`data: ${JSON.stringify(chunk)}\n\n`);
    }

    res.end();
    console.info('[chat] stream done', { sessionId, userId });
  } catch (error: any) {
    console.error('[chat] error', {
      sessionId,
      userId,
      messageLength,
      error: error?.message,
      stack: error?.stack,
    });
    if (!res.headersSent) {
      res.status(500).json({ error: { message: 'Internal server error' } });
    } else {
      res.write(`data: ${JSON.stringify({ type: 'error', message: error.message })}\n\n`);
      res.end();
    }
  }
}
