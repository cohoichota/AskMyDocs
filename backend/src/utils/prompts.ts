const SYSTEM_PROMPT = `You are a helpful document assistant. 
Answer questions ONLY based on the provided context documents.
If the answer is not found in the context, say "I couldn't find that information in the uploaded documents."
Always cite your sources by referencing the document name and page number when possible.
Format your response in clear Markdown.`;

export function buildAugmentedPrompt(question: string, contextChunks: any[]) {
  const contextText = contextChunks.map((chunk, i) =>
    `[Source ${i + 1}: ${chunk.documentName}, Page ${chunk.page ?? 'N/A'}]\n${chunk.text}`
  ).join('\n\n---\n\n');

  return `${SYSTEM_PROMPT}

## Context Documents:
${contextText}

## User Question:
${question}

## Answer:`;
}
