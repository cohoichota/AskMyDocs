import { PrismaClient } from '@prisma/client';
import * as embeddingService from './embedding.service';
import * as vectorService from './vector.service';
import { getChatModel } from '../config/gemini';
import { getOpenAIClient } from '../config/openai';
import env from '../config/env';
import { buildAugmentedPrompt } from '../utils/prompts';

const prisma = new PrismaClient();

export async function* ragStream(sessionId: string, userMessage: string, userId: string, model: 'gemini' | 'openai' = 'gemini') {
  try {
    console.info('[rag] start', { sessionId, userId, messageLength: userMessage.length, model });

    // Step 1: Embed query
    const queryEmbedding = await embeddingService.embedText(userMessage);
    console.info('[rag] embedded', { sessionId, dims: queryEmbedding.length });

    // Step 2: Get document scope
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { documents: true }
    });
    const docCount = session?.documents?.length ?? 0;
    console.info('[rag] session docs', { sessionId, docCount });

    let documentFilter: any = {};
    if (docCount > 0) {
      const docIds = session?.documents.map((d: any) => d.documentId) || [];
      documentFilter = {
        must: [
          { key: 'documentId', match: { any: docIds } }
        ]
      };
    }

    // Step 3: Vector search
    const results = await vectorService.search(userId, queryEmbedding, {
      limit: parseInt(process.env.TOP_K_RESULTS || '5', 10),
      filter: documentFilter,
      scoreThreshold: parseFloat(process.env.SIMILARITY_THRESHOLD || '0.7')
    });
    console.info('[rag] search results', { sessionId, count: results.length });

    const chunks = results.map((r: any) => r.payload);

    // Step 4: Build prompt
    const prompt = buildAugmentedPrompt(userMessage, chunks);
    console.info('[rag] prompt built', { sessionId, promptLength: prompt.length });

    // Step 5: Stream from Selected Model
    let fullResponse = '';
    
    if (model === 'openai') {
      console.info('[rag] openai stream start', { sessionId });
      const openai = getOpenAIClient();
      const stream = await openai.chat.completions.create({
        model: env.OPENAI_MODEL,
        messages: [{ role: 'user', content: prompt }],
        stream: true,
      });

      for await (const chunk of stream) {
        const text = chunk.choices[0]?.delta?.content || '';
        if (text) {
          fullResponse += text;
          yield { type: 'chunk', text };
        }
      }
      console.info('[rag] openai stream done', { sessionId, responseLength: fullResponse.length });
    } else {
      console.info('[rag] gemini stream start', { sessionId });
      const chatModel = getChatModel();
      const streamResult = await chatModel.generateContentStream(prompt);
      
      for await (const chunk of streamResult.stream) {
        const text = chunk.text();
        fullResponse += text;
        yield { type: 'chunk', text };
      }
      console.info('[rag] gemini stream done', { sessionId, responseLength: fullResponse.length });
    }

    // Step 6: Emit citations
    const citations = results.map((r: any) => ({
      documentId: r.payload.documentId,
      documentName: r.payload.documentName,
      page: r.payload.page,
      excerpt: r.payload.text.substring(0, 150) + '...',
      score: r.score
    }));
    console.info('[rag] citations', { sessionId, count: citations.length });

    yield { type: 'citations', citations };

    // Step 7: Save to DB
    await prisma.message.createMany({
      data: [
        { sessionId, role: 'USER', content: userMessage },
        { sessionId, role: 'ASSISTANT', content: fullResponse, citations }
      ]
    });
    console.info('[rag] saved', { sessionId });

    yield { type: 'done' };
  } catch (error: any) {
    console.error('[rag] error', {
      sessionId,
      userId,
      error: error?.message,
      stack: error?.stack,
    });
    throw error;
  }
}
