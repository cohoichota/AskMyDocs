import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { Queue } from 'bullmq';
import redisConnection from '../config/redis';
import fs from 'fs';
import * as vectorService from '../services/vector.service';

const prisma = new PrismaClient();
const ingestionQueue = new Queue('document-ingestion', {
  connection: redisConnection,
});

export async function uploadDocuments(req: Request, res: Response) {
  try {
    if (!req.user)
      return res.status(401).json({ error: { message: 'Unauthorized' } });

    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ error: { message: 'No files uploaded' } });
    }

    const documents = [];
    for (const file of files) {
      const doc = await prisma.document.create({
        data: {
          userId: req.user.id,
          name: file.originalname,
          mimeType: file.mimetype,
          filePath: file.path,
          fileSize: file.size,
          status: 'PENDING',
        },
      });
      documents.push(doc);

      await ingestionQueue.add('ingest', {
        documentId: doc.id,
        userId: req.user.id,
        filePath: file.path,
        mimeType: file.mimetype,
      });
    }

    res.status(202).json({
      documents: documents.map((d) => ({
        id: d.id,
        name: d.name,
        status: d.status,
        fileSize: d.fileSize,
        mimeType: d.mimeType,
      })),
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: { message: 'Internal server error' } });
  }
}

export async function getDocuments(req: Request, res: Response) {
  try {
    if (!req.user)
      return res.status(401).json({ error: { message: 'Unauthorized' } });
    const docs = await prisma.document.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      documents: docs.map((d: any) => ({
        id: d.id,
        name: d.name,
        status: d.status,
        pageCount: d.pageCount,
        chunkCount: d.chunkCount,
        errorMsg: d.errorMsg,
        createdAt: d.createdAt,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: { message: 'Internal server error' } });
  }
}

export async function getDocumentStatus(req: Request, res: Response) {
  try {
    if (!req.user)
      return res.status(401).json({ error: { message: 'Unauthorized' } });
    const doc = await prisma.document.findUnique({
      where: { id: req.params.id as string },
    });

    if (!doc || doc.userId !== req.user.id) {
      return res.status(404).json({ error: { message: 'Document not found' } });
    }

    res.json({ id: doc.id, status: doc.status });
  } catch (error) {
    res.status(500).json({ error: { message: 'Internal server error' } });
  }
}

export async function deleteDocument(req: Request, res: Response) {
  try {
    if (!req.user)
      return res.status(401).json({ error: { message: 'Unauthorized' } });
    const doc = await prisma.document.findUnique({
      where: { id: req.params.id as string },
    });

    if (!doc || doc.userId !== req.user.id) {
      return res.status(404).json({ error: { message: 'Document not found' } });
    }

    await vectorService.deleteDocumentVectors(doc.userId, doc.id);

    await prisma.document.delete({ where: { id: doc.id } });

    if (fs.existsSync(doc.filePath)) {
      fs.unlinkSync(doc.filePath);
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: { message: 'Internal server error' } });
  }
}
