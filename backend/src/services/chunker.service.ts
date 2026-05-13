const CHUNK_SIZE = parseInt(process.env.CHUNK_SIZE || '512', 10);
const CHUNK_OVERLAP = parseInt(process.env.CHUNK_OVERLAP || '64', 10);

export function chunkText(text: string, metadata: any) {
  if (!text) return [];

  const charSize = CHUNK_SIZE * 4;
  const charOverlap = CHUNK_OVERLAP * 4;
  
  const chunks = [];
  let i = 0;
  let chunkIndex = 0;

  while (i < text.length) {
    const end = Math.min(i + charSize, text.length);
    const chunkText = text.substring(i, end);
    
    chunks.push({
      text: chunkText.trim(),
      chunkIndex,
      startChar: i,
      endChar: end,
      ...metadata
    });
    
    chunkIndex++;
    i += (charSize - charOverlap);
  }

  return chunks;
}
