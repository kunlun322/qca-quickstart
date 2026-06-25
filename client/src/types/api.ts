// ===== 认证 =====
export interface AuthConfig {
  username: string;
}

// ===== Agent =====
export interface Agent {
  id: string;
  name: string;
  model: string | { id: string; effort?: string };
  description?: string;
  system?: string;
  version: number;
  created_at: string;
  updated_at: string;
  metadata?: Record<string, string>;
  skills?: { skill_id: string; type: string; version: string }[];
  tools?: { type: string; enabled_tools: string[]; default_config?: any }[];
  mcp_servers?: { name: string; type: string; url: string }[];
}

export interface AgentListResponse {
  data: Agent[];
  first_id: string | null;
  last_id: string | null;
  has_more: boolean;
}

// ===== Skill =====
export interface Skill {
  id: string;
  name: string;
  skill_type: string;
  description?: string;
  status: string;
  version: number;
  created_at: string;
  updated_at: string;
  content_size?: number;
  metadata?: Record<string, string>;
}

export interface SkillListResponse {
  data: Skill[];
  first_id: string | null;
  last_id: string | null;
  has_more: boolean;
}

// ===== Session =====
export interface Session {
  id: string;
  agent_id: string;
  agent_version: number;
  environment_id?: string;
  title?: string;
  status: 'running' | 'idle' | 'archived';
  created_at: string;
  updated_at: string;
  metadata?: Record<string, string>;
}

export interface SessionListResponse {
  data: Session[];
  first_id: string | null;
  last_id: string | null;
  has_more: boolean;
}

// ===== Events =====
export type EventType = 
  | 'user.message'
  | 'user.interrupt'
  | 'user.tool_confirmation'
  | 'session.status_running'
  | 'session.status_idle'
  | 'session.error'
  | 'agent.thinking'
  | 'agent.message'
  | 'agent.tool_use'
  | 'agent.tool_result'
  | 'agent.artifact_delivered';

export interface SessionEvent {
  id: string;
  type: EventType;
  session_id: string;
  content?: any;  // API 返回的 content 可能是字符串或 content blocks 数组
  thinking?: string;
  tool_name?: string;
  tool_input?: string;
  tool_result?: string;
  error?: string;
  created_at: string;
  // agent.tool_use specific
  tool_use_id?: string;
  name?: string;
  input?: any;
  // agent.tool_result specific
  output?: any;  // 可能是字符串或 content blocks 数组
  is_error?: boolean;
}

export interface EventListResponse {
  data: SessionEvent[];
  first_id: string | null;
  last_id: string | null;
  has_more: boolean;
}

// ===== Files =====
export interface FileObject {
  id?: string;
  file_id?: string;
  name?: string;
  filename?: string;
  size: number;
  purpose: string;
  status: 'uploading' | 'ready' | 'error' | 'deleted';
  created_at: string;
  metadata?: Record<string, string>;
}

export interface FileListResponse {
  data: FileObject[];
  first_id: string | null;
  last_id: string | null;
  has_more: boolean;
}

export interface FileDownloadResponse {
  url: string;
  expires_at: string;
}

// ===== Display types (UI用) =====
export interface DisplayMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  thinking?: string;
  isStreaming?: boolean;
  timestamp: number;
  files?: { name: string; file_id: string }[];
  toolCalls?: ToolCallInfo[];
  artifacts?: { file_id: string; filename?: string }[];
}

export interface ToolCallInfo {
  id: string;
  name: string;
  status: 'calling' | 'completed';
  input?: string;
  output?: string;
}

// ===== Models =====
export interface Model {
  id: string;
  display_name: string;
  source: string;
  is_enabled: boolean;
}
