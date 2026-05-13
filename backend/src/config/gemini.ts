import { GoogleGenerativeAI } from '@google/generative-ai';
import env from './env';

export const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);

export const getEmbeddingModel = () =>
  genAI.getGenerativeModel({ model: env.GEMINI_EMBEDDING_MODEL });

export const getChatModel = () =>
  genAI.getGenerativeModel({
    model: env.GEMINI_MODEL,
    generationConfig: {
      maxOutputTokens: Number(env.GEMINI_MAX_OUTPUT_TOKENS),
      temperature: Number(env.GEMINI_TEMPERATURE),
    },
  });
