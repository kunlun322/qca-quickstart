import dotenv from 'dotenv';
import path from 'path';
import { existsSync } from 'node:fs';

// Load .env from project root (try current dir first, then parent)
const candidates = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '..', '.env'),
];

for (const p of candidates) {
  if (existsSync(p)) {
    dotenv.config({ path: p, override: true });
    console.log(`Loaded .env from ${p}`);
    break;
  }
}

export function getApiKey(): string {
  const key = process.env.QODER_API_KEY;
  if (!key) throw new Error('QODER_API_KEY environment variable is required');
  return key;
}

export const QODER_API_BASE = 'https://api.qoder.com/api/v1/cloud';
