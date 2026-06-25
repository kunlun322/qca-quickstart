import { getEventStreamUrl } from './api';
import type { SessionEvent, EventType } from '../types/api';

export interface SSECallbacks {
  onEvent: (event: SessionEvent) => void;
  onError: (error: any) => void;
  onDone: () => void;
  onOpen?: () => void;
}

export function connectEventStream(
  sessionId: string,
  callbacks: SSECallbacks,
  _lastEventId?: string
): { close: () => void } {
  const url = getEventStreamUrl(sessionId);
  
  const eventSource = new EventSource(url);
  
  eventSource.onopen = () => {
    callbacks.onOpen?.();
  };

  eventSource.onerror = (err) => {
    callbacks.onError(err);
  };

  // 监听所有事件类型
  const eventTypes: EventType[] = [
    'user.message',
    'session.status_running',
    'session.status_idle',
    'session.error',
    'agent.thinking',
    'agent.message',
    'agent.tool_use',
    'agent.tool_result',
    'agent.artifact_delivered',
  ];

  const handler = (e: MessageEvent) => {
    try {
      const data = JSON.parse(e.data) as SessionEvent;
      callbacks.onEvent(data);
    } catch (err) {
      // ignore parse errors
    }
  };

  // EventSource默认只监听 "message" event类型
  // Qoder API 使用event类型名称作为SSE event field
  eventTypes.forEach(type => {
    eventSource.addEventListener(type, handler);
  });
  
  // 也监听默认的message事件（以防服务端不指定event field）
  eventSource.onmessage = handler;

  return {
    close: () => {
      eventSource.close();
    }
  };
}
