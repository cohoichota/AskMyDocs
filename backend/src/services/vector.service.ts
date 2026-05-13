import { qdrantClient, COLLECTION_NAME } from '../config/qdrant';
import { v4 as uuidv4 } from 'uuid';

export async function upsertChunks(
  userId: string,
  chunks: any[],
  embeddings: number[][],
) {
  const points = chunks.map((chunk, idx) => ({
    id: uuidv4(),
    vector: embeddings[idx],
    payload: {
      userId,
      documentId: chunk.documentId,
      documentName: chunk.documentName,
      text: chunk.text,
      chunkIndex: chunk.chunkIndex,
      page: chunk.page,
    },
  }));

  await qdrantClient.upsert(COLLECTION_NAME, {
    wait: true,
    points,
  });
}

export async function search(
  userId: string,
  queryEmbedding: number[],
  options: any,
) {
  const filter: any = {
    must: [{ key: 'userId', match: { value: userId } }],
  };

  if (options.filter && options.filter.must) {
    filter.must.push(...options.filter.must);
  }

  const results = await qdrantClient.search(COLLECTION_NAME, {
    vector: queryEmbedding,
    limit: options.limit || 5,
    filter,
    score_threshold: options.scoreThreshold || 0.7,
    with_payload: true,
    with_vector: false,
  });

  return results;
}

export async function deleteDocumentVectors(
  userId: string,
  documentId: string,
) {
  await qdrantClient.delete(COLLECTION_NAME, {
    wait: true,
    filter: {
      must: [
        { key: 'userId', match: { value: userId } },
        { key: 'documentId', match: { value: documentId } },
      ],
    },
  });
}
