import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function createSession(req: Request, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: { message: 'Unauthorized' } });

    const { title, documentIds, model } = req.body;
    
    // Default to all user documents if none selected
    let targetDocIds = documentIds;
    if (!targetDocIds || targetDocIds.length === 0) {
      const allDocs = await prisma.document.findMany({ 
        where: { userId: req.user.id, status: 'READY' }
      });
      targetDocIds = allDocs.map((d: any) => d.id);
    }

    const session = await prisma.session.create({
      data: {
        userId: req.user.id,
        title: title || 'New Chat',
        model: model || 'gemini' ,
        documents: {
          create: targetDocIds.map((id: string) => ({
            document: { connect: { id } }
          }))
        }
      },
      include: {
        documents: true
      }
    });

    res.status(201).json({ session });
  } catch (error) {
    res.status(500).json({ error: { message: 'Internal server error' } });
  }
}

export async function getSessions(req: Request, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: { message: 'Unauthorized' } });

    const sessions = await prisma.session.findMany({
      where: { userId: req.user.id },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, title: true, updatedAt: true }
    });
    res.json({ sessions });
  } catch (error) {
    res.status(500).json({ error: { message: 'Internal server error' } });
  }
}

export async function getSession(req: Request, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: { message: 'Unauthorized' } });

    const session = await prisma.session.findUnique({
      where: { id: req.params.id as string },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        documents: { include: { document: { select: { id: true, name: true } } } }
      }
    });

    if (!session || session.userId !== req.user.id) {
      return res.status(404).json({ error: { message: 'Session not found' } });
    }

    res.json({ session });
  } catch (error) {
    res.status(500).json({ error: { message: 'Internal server error' } });
  }
}

export async function deleteSession(req: Request, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: { message: 'Unauthorized' } });

    const session = await prisma.session.findUnique({ where: { id: req.params.id as string } });
    if (!session || session.userId !== req.user.id) {
      return res.status(404).json({ error: { message: 'Session not found' } });
    }

    await prisma.session.delete({ where: { id: req.params.id as string } });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: { message: 'Internal server error' } });
  }
}

export async function updateSessionModel(req: Request, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: { message: 'Unauthorized' } });

    const { model } = req.body;
    if (!model || (model !== 'gemini' && model !== 'openai')) {
      return res.status(400).json({ error: { message: 'Invalid model' } });
    }

    const session = await prisma.session.findUnique({ where: { id: req.params.id as string } });
    if (!session || session.userId !== req.user.id) {
      return res.status(404).json({ error: { message: 'Session not found' } });
    }

    const updatedSession = await prisma.session.update({
      where: { id: req.params.id as string },
      data: { model }
    });

    res.json({ session: updatedSession });
  } catch (error) {
    res.status(500).json({ error: { message: 'Internal server error' } });
  }
}

