import { QdrantClient } from '@qdrant/js-client-rest';
import env from './env';

export const qdrantClient = new QdrantClient({ url: env.QDRANT_URL });

export const COLLECTION_NAME = env.QDRANT_COLLECTION_PREFIX;

async function initQdrant() {
  try {
    const collections = await qdrantClient.getCollections();
    const exists = collections.collections.some(
      (c: any) => c.name === COLLECTION_NAME,
    );
    if (!exists) {
      await qdrantClient.createCollection(COLLECTION_NAME, {
        vectors: {
          size: env.QDRANT_VECTOR_SIZE,
          distance: 'Cosine',
        },
      });
      console.log(`Created Qdrant collection: ${COLLECTION_NAME}`);
    }
  } catch (error) {
    console.error('Error initializing Qdrant:', error);
  }
}

initQdrant();
