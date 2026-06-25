import { useAuthStore } from '../stores/authStore';
import type { AgentListResponse, Agent, SessionListResponse, Session, EventListResponse, FileListResponse, FileObject, FileDownloadResponse, SkillListResponse } from '../types/api';

function getUsername(): string {
  return useAuthStore.getState().username || '';
}

async function post<T>(url: string, body?: any): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'X-Username': getUsername(),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw error;
  }
  return res.json();
}

// ===== Agents =====
export async function listAgents(params?: { limit?: number; after_id?: string; before_id?: string }): Promise<AgentListResponse> {
  return post('/api/agents/list', params || {});
}

export async function getAgent(agent_id: string): Promise<Agent> {
  return post('/api/agents/get', { agent_id });
}

// ===== Environments =====
export async function listEnvironments(): Promise<any> {
  return post('/api/environments/list', {});
}

// ===== Sessions =====
export async function createSession(params: { agent: string; environment_id: string; title?: string; metadata?: Record<string, string>; skip_register?: boolean }): Promise<Session> {
  return post('/api/sessions/create', params);
}

export async function listSessions(params?: { limit?: number; after_id?: string; order?: string; agent_id?: string }): Promise<SessionListResponse> {
  return post('/api/sessions/list', params || {});
}

export async function getSession(session_id: string): Promise<Session> {
  return post('/api/sessions/get', { session_id });
}

export async function cancelSession(session_id: string): Promise<void> {
  return post('/api/sessions/cancel', { session_id });
}

export async function archiveSession(session_id: string): Promise<void> {
  return post('/api/sessions/archive', { session_id });
}

// ===== Session Resources =====
// 将文件作为资源挂载到 Session
export async function addSessionResource(sessionId: string, fileId: string, filename?: string): Promise<any> {
  const mountPath = filename ? `/data/inputs/${filename}` : undefined;
  return post(`/api/sessions/${sessionId}/resources`, {
    type: 'file',
    file_id: fileId,
    ...(mountPath ? { mount_path: mountPath } : {}),
  });
}

// ===== Events =====
export async function sendEvent(sessionId: string, event: { type: string; content?: string }): Promise<any> {
  // 将 content 字符串转换为内容块数组
  const contentBlocks: Array<any> = [];

  // 添加文本内容块
  if (event.content) {
    contentBlocks.push({ type: 'text', text: event.content });
  }

  // 包装为 events 数组格式
  const body: any = {
    events: [
      {
        type: event.type,
        ...(contentBlocks.length > 0 ? { content: contentBlocks } : {})
      }
    ]
  };

  return post(`/api/sessions/${sessionId}/events`, body);
}

export async function listEvents(session_id: string, params?: { limit?: number; after_id?: string; order?: string; type?: string }): Promise<EventListResponse> {
  return post(`/api/sessions/${session_id}/events/list`, params || {});
}

// SSE URL 需要带 username 参数（EventSource 不支持自定义header）
export function getEventStreamUrl(session_id: string): string {
  const username = getUsername();
  return `/api/sessions/${session_id}/events/stream?username=${encodeURIComponent(username)}`;
}

// ===== Files =====
export async function uploadFile(file: File): Promise<FileObject> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('name', file.name);
  
  const res = await fetch('/api/files/upload', {
    method: 'POST',
    headers: { 'X-Username': getUsername() },
    body: formData,
  });
  if (!res.ok) throw await res.json();
  return res.json();
}

export async function listFiles(params?: { limit?: number; session_id?: string; purpose?: string }): Promise<FileListResponse> {
  return post('/api/files/list', params || {});
}

export async function getFileDownloadUrl(file_id: string): Promise<FileDownloadResponse> {
  return post('/api/files/download-url', { file_id });
}

// ===== Skills =====
export async function listSkills(): Promise<SkillListResponse> {
  return post('/api/skills/list', {});
}
