import { Worker, Job } from 'bullmq';
import redisConnection from '../config/redis';
import { PrismaClient } from '@prisma/client';
import * as parserService from '../services/parser.service';
import * as chunkerService from '../services/chunker.service';
import * as embeddingService from '../services/embedding.service';
import * as vectorService from '../services/vector.service';

const prisma = new PrismaClient();

const worker = new Worker('document-ingestion', async (job: Job) => {
  const { documentId, filePath, mimeType, userId } = job.data;
  console.log(`Processing document ${documentId}`);

  try {
    await prisma.document.update({ 
      where: { id: documentId }, 
      data: { status: 'PROCESSING' } 
    });

    const doc = await prisma.document.findUnique({ where: { id: documentId } });
    if (!doc) throw new Error('Document not found');

    const { text, pages } = await parserService.parseFile(filePath, mimeType);

    const chunks = chunkerService.chunkText(text, { 
      documentId, 
      userId,
      documentName: doc.name,
      page: pages ? 1 : null 
    });

    const embeddings = await embeddingService.embedBatch(chunks.map(c => c.text));

    if (chunks.length > 0) {
      await vectorService.upsertChunks(userId, chunks, embeddings);
    }

    await prisma.document.update({
      where: { id: documentId },
      data: { 
        status: 'READY', 
        chunkCount: chunks.length, 
        pageCount: pages 
      }
    });

    console.log(`Successfully processed document ${documentId}`);

  } catch (error: any) {
    console.error(`Error processing document ${documentId}:`, error);
    await prisma.document.update({
      where: { id: documentId },
      data: { 
        status: 'ERROR',
        errorMsg: error.message
      }
    });
  }
}, { connection: redisConnection, concurrency: 3 });

worker.on('failed', (job: Job | undefined, err: Error) => {
  console.error(`Job ${job?.id} failed with error ${err.message}`);
});

export default worker;
