import { Request } from 'express';

export function extractUsername(req: Request): string {
  return (req.headers['x-username'] as string) || '';
}
