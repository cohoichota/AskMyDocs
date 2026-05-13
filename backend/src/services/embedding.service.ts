import { getEmbeddingModel } from '../config/gemini';

export async function embedText(text: string) {
  const model = getEmbeddingModel();
  const result = await model.embedContent(text);
  return result.embedding.values;
}

export async function embedBatch(texts: string[]) {
  const model = getEmbeddingModel();
  const embeddings = [];
  
  for (const text of texts) {
    try {
      const result = await model.embedContent(text);
      embeddings.push(result.embedding.values);
    } catch (e) {
      console.error('Embedding error:', e);
      throw e;
    }
  }
  
  return embeddings;
}
