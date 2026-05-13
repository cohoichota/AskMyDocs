import fs from 'fs';
const pdfParse = require('pdf-parse');
import mammoth from 'mammoth';
import csv from 'csv-parser';

export async function parsePDF(filePath: string) {
  const dataBuffer = fs.readFileSync(filePath);
  const data = await pdfParse(dataBuffer);
  return { text: data.text, pages: data.numpages };
}

export async function parseDOCX(filePath: string) {
  const result = await mammoth.extractRawText({ path: filePath });
  return { text: result.value, pages: null };
}

export async function parsePlainText(filePath: string) {
  const text = fs.readFileSync(filePath, 'utf8');
  return { text, pages: null };
}

export async function parseCSV(filePath: string): Promise<{ text: string, pages: null }> {
  return new Promise((resolve, reject) => {
    const results: string[] = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data: any) => results.push(JSON.stringify(data)))
      .on('end', () => {
        resolve({ text: results.join('\n'), pages: null });
      })
      .on('error', reject);
  });
}

export async function parseFile(filePath: string, mimeType: string) {
  switch (mimeType) {
    case 'application/pdf':
      return parsePDF(filePath);
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      return parseDOCX(filePath);
    case 'text/plain':
    case 'text/markdown':
      return parsePlainText(filePath);
    case 'text/csv':
      return parseCSV(filePath);
    default:
      throw new Error(`Unsupported file type: ${mimeType}`);
  }
}
