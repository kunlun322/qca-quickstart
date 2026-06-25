import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const STORE_PATH = resolve(__dirname, '../../../.user-sessions.json');

interface SessionEntry {
  id: string;
  title?: string;
}

interface UserSessionMap {
  [username: string]: SessionEntry[];
}

function load(): UserSessionMap {
  if (!existsSync(STORE_PATH)) return {};
  try {
    const raw = JSON.parse(readFileSync(STORE_PATH, 'utf-8'));
    // 兼容旧格式：如果值是 string[]，自动迁移为 SessionEntry[]
    const migrated: UserSessionMap = {};
    for (const [username, sessions] of Object.entries(raw)) {
      if (Array.isArray(sessions)) {
        migrated[username] = (sessions as any[]).map(s =>
          typeof s === 'string' ? { id: s } : s
        );
      } else {
        migrated[username] = [];
      }
    }
    return migrated;
  } catch { return {}; }
}

function save(data: UserSessionMap): void {
  writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

export function addSessionForUser(username: string, sessionId: string, title?: string): void {
  const data = load();
  if (!data[username]) data[username] = [];
  const existing = data[username].find(s => s.id === sessionId);
  if (existing) {
    // 幂等：已存在则只更新 title（如果提供了）
    if (title && existing.title !== title) {
      existing.title = title;
      save(data);
    }
  } else {
    data[username].push({ id: sessionId, ...(title ? { title } : {}) });
    save(data);
  }
}

export function getSessionsForUser(username: string): SessionEntry[] {
  const data = load();
  return data[username] || [];
}

export function removeSessionForUser(username: string, sessionId: string): void {
  const data = load();
  if (data[username]) {
    data[username] = data[username].filter(s => s.id !== sessionId);
    save(data);
  }
}
