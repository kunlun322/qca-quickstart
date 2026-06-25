import { useCallback, useRef } from 'react';
import { useChatStore } from '../stores/chatStore';
import { useSessionStore } from '../stores/sessionStore';
import { useAuthStore } from '../stores/authStore';
import { createSession, sendEvent, listEvents, uploadFile, addSessionResource, listFiles } from '../services/api';
import { connectEventStream } from '../services/sse';
import { parseContent, parseContentBlocks } from '../utils/parseContent';
import type { DisplayMessage, ToolCallInfo, SessionEvent } from '../types/api';

export function useChat() {
  const chatStore = useChatStore();
  const sessionStore = useSessionStore();
  const authStore = useAuthStore();
  const streamRef = useRef<{ close: () => void } | null>(null);
  // 当前 SSE 已连接的 sessionId，用于避免重复连接同一会话（避免后端重放历史 agent.message 事件造成答案重复）
  const currentStreamSessionId = useRef<string | null>(null);

  // 跟踪正在实时发送/运行中的会话集合
  const liveSessions = useRef<Set<string>>(new Set());
  // 记录每个会话已处理过的 agent.message event.id（防重，避免后端重发同一事件造成答案拼接）
  const processedEventIds = useRef<Record<string, Set<string>>>({});
  // 跟踪每个会话已展示过的 artifact file_id（避免跨轮次重复）
  const knownArtifactIds = useRef<Record<string, Set<string>>>({});

  // 打字机缓冲区：每个 session 的待显示文本队列
  const typewriterBuffers = useRef<Record<string, string>>({});
  // 打字机定时器
  const typewriterTimers = useRef<Record<string, number>>({});
  // 记录哪些 session 已收到流结束信号但 typewriter 还未完成
  const pendingDone = useRef<Set<string>>(new Set());

  // 启动/确保打字机定时器运行（幂等）
  const startTypewriter = useCallback((sessionId: string) => {
    if (typewriterTimers.current[sessionId]) return; // 已有定时器

    const CHUNK_SIZE = 3;   // 每次追加3个字符
    const INTERVAL = 16;    // ~60fps 对齐

    const timer = window.setInterval(() => {
      const buffer = typewriterBuffers.current[sessionId] || '';
      if (buffer.length === 0) {
        clearInterval(timer);
        delete typewriterTimers.current[sessionId];
        // 缓冲区清空后，如果流已结束，执行完成逻辑
        if (pendingDone.current.has(sessionId)) {
          pendingDone.current.delete(sessionId);
          chatStore.setStreaming(sessionId, false);
          chatStore.finalizeToolCalls(sessionId);
          chatStore.markLastAssistantDone(sessionId);
        }
        return;
      }
      const chunk = buffer.slice(0, CHUNK_SIZE);
      typewriterBuffers.current[sessionId] = buffer.slice(CHUNK_SIZE);
      chatStore.appendToLastAssistant(sessionId, 'content', chunk);
    }, INTERVAL);

    typewriterTimers.current[sessionId] = timer;
  }, []);

  // 将缓冲区剩余文本一次性输出（流结束时调用）
  const flushTypewriter = useCallback((sessionId: string) => {
    if (typewriterTimers.current[sessionId]) {
      clearInterval(typewriterTimers.current[sessionId]);
      delete typewriterTimers.current[sessionId];
    }
    const remaining = typewriterBuffers.current[sessionId] || '';
    if (remaining) {
      chatStore.appendToLastAssistant(sessionId, 'content', remaining);
      typewriterBuffers.current[sessionId] = '';
    }
  }, []);

  // 查询会话关联文件并添加到 artifacts（去重）
  const fetchSessionArtifacts = useCallback(async (sessionId: string) => {
    try {
      const fileResult = await listFiles({ session_id: sessionId, limit: 50 });
      if (fileResult.data && fileResult.data.length > 0) {
        const agentFiles = fileResult.data
          .filter((f: any) => f.status === 'ready' && f.purpose !== 'user_upload')
          .map((f: any) => ({
            file_id: f.file_id || f.id || '',
            filename: f.filename || f.name,
          }))
          .filter((f: any) => f.file_id);

        if (agentFiles.length > 0) {
          // 使用会话级已知集合去重
          const known = knownArtifactIds.current[sessionId] || new Set<string>();
          const newFiles = agentFiles.filter(f => !known.has(f.file_id));

          if (newFiles.length > 0) {
            // 更新已知集合
            newFiles.forEach(f => known.add(f.file_id));
            knownArtifactIds.current[sessionId] = known;
            // 添加到最后一条 assistant 消息
            chatStore.addArtifacts(sessionId, newFiles);
          }
        }
      }
    } catch (err) {
      console.warn('Failed to fetch session artifacts:', err);
    }
  }, []);

  // 加载会话历史
  const loadHistory = useCallback(async (sessionId: string) => {
    chatStore.setLoadingHistory(true);
    try {
      const result = await listEvents(sessionId, { limit: 100, order: 'asc' });
      const messages = eventsToMessages(result.data);
      chatStore.setMessages(sessionId, messages);
      // 历史事件同时记录到去重集合，避免 SSE 连接后重复拼接
      const seen = processedEventIds.current[sessionId] || new Set<string>();
      for (const ev of result.data) {
        if (ev && (ev as any).id) seen.add((ev as any).id);
      }
      processedEventIds.current[sessionId] = seen;

      // 将历史消息中已有的 artifacts 注册到已知集合
      const allMessages = useChatStore.getState().sessionMessages[sessionId] || [];
      const existingIds = new Set<string>();
      allMessages.forEach(m => {
        (m.artifacts || []).forEach(a => existingIds.add(a.file_id));
      });
      knownArtifactIds.current[sessionId] = existingIds;

      // 补充加载会话关联文件（agent 生成的文件可能不在历史事件 content blocks 中）
      await fetchSessionArtifacts(sessionId);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      chatStore.setLoadingHistory(false);
    }
  }, []);

  // 发送消息
  const sendMessage = useCallback(async (text: string, files?: File[]) => {
    const { selectedAgent } = authStore;
    if (!selectedAgent) return;
  
    // 防御性检查：确保 selectedEnvironmentId 存在
    const environmentId = useAuthStore.getState().selectedEnvironmentId;
    if (!environmentId) {
      console.error('无法获取环境信息，请重新登录');
      return;
    }
  
    let sessionId = sessionStore.currentSessionId;
    const needCreateSession = !sessionId;
  
    // 如果需要创建新会话，用临时 ID 先更新 UI
    const tempSessionId = needCreateSession ? `temp_${Date.now()}` : sessionId!;
  
    // 立即添加用户消息到UI（不等 createSession）
    const userMsg: DisplayMessage = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
      files: files ? files.map(f => ({ name: f.name, file_id: '' })) : undefined,
    };
    chatStore.addMessage(tempSessionId, userMsg);
  
    // 立即添加空的助手消息（等待流式填充）
    const assistantMsg: DisplayMessage = {
      id: `msg_${Date.now() + 1}`,
      role: 'assistant',
      content: '',
      isStreaming: true,
      timestamp: Date.now(),
    };
    chatStore.addMessage(tempSessionId, assistantMsg);
    chatStore.setStreaming(tempSessionId, true);
  
    // 标记为实时会话
    liveSessions.current.add(tempSessionId);

    // 上传文件并获取 file_id（如果有文件）
    let fileIds: string[] = [];
    if (files && files.length > 0) {
      try {
        const uploadResults = await Promise.all(
          files.map(f => uploadFile(f))
        );
        fileIds = uploadResults.map(r => r.file_id || r.id || '');
        // 上传成功后更新 userMsg 的 files 字段（带真实 file_id）
        const updatedFiles = files.map((f, i) => ({ name: f.name, file_id: fileIds[i] || '' }));
        chatStore.updateMessageFiles(tempSessionId, userMsg.id, updatedFiles);
      } catch (err) {
        console.error('Failed to upload files:', err);
        // 上传失败不阻塞消息发送，继续发送纯文本
      }
    }

    // 构造包含文件路径信息的消息（让 AI 知道文件位置）
    const messageText = (fileIds.length > 0 && files && files.length > 0)
      ? `[用户已上传以下文件到工作环境，可通过 Read 工具读取：\n${files.map(f => `- /data/inputs/${f.name}`).join('\n')}]\n\n${text}`
      : text;

    if (needCreateSession) {
      // 立即将 currentSessionId 设为临时 ID，让 ChatArea 立刻显示用户消息
      sessionStore.setCurrentSession(tempSessionId);

      try {
        const session = await createSession({
          agent: selectedAgent.id,
          environment_id: environmentId,
          title: text.slice(0, 50),
        });
        sessionId = session.id;
  
        // 将临时 sessionId 的消息迁移到真实 sessionId
        const tempMessages = useChatStore.getState().sessionMessages[tempSessionId] || [];
        chatStore.setMessages(sessionId, tempMessages);
        chatStore.clearMessages(tempSessionId);
  
        // 迁移 streaming 状态
        chatStore.setStreaming(sessionId, true);
        chatStore.setStreaming(tempSessionId, false);
  
        // 迁移 liveSessions
        liveSessions.current.delete(tempSessionId);
        liveSessions.current.add(sessionId);
  
        // 更新 session store
        sessionStore.addSession(session);
        sessionStore.setCurrentSession(sessionId);
  
        // 连接 SSE 并发送事件（fire-and-forget，不阻塞 UI）
        connectToStream(sessionId);

        // 先将文件挂载到 session，再发送消息
        if (fileIds.length > 0) {
          try {
            await Promise.all(
              fileIds.map((fid, i) => addSessionResource(sessionId!, fid, files![i].name))
            );
          } catch (err) {
            console.error('Failed to add file resources:', err);
          }
        }

        sendEvent(sessionId!, { type: 'user.message', content: messageText }).catch((err) => {
          console.error('Failed to send event:', err);
          chatStore.setStreaming(sessionId, false);
        });
      } catch (err) {
        console.error('Failed to create session:', err);
        // 失败时清理临时状态
        chatStore.clearMessages(tempSessionId);
        chatStore.setStreaming(tempSessionId, false);
        sessionStore.setCurrentSession(null);
      }
    } else {
      // 已有会话，直接连接和发送（fire-and-forget）
      connectToStream(sessionId);

      // 先将文件挂载到 session，再发送消息
      if (fileIds.length > 0 && sessionId) {
        try {
          await Promise.all(
            fileIds.map((fid, i) => addSessionResource(sessionId!, fid, files![i].name))
          );
        } catch (err) {
          console.error('Failed to add file resources:', err);
        }
      }

      sendEvent(sessionId!, { type: 'user.message', content: messageText }).catch((err) => {
        console.error('Failed to send event:', err);
        chatStore.setStreaming(sessionId, false);
      });
    }
  }, [authStore.selectedAgent, sessionStore.currentSessionId]);

  // 连接事件流（非阻塞）
  // 如果已连接到同一 sessionId，复用已有连接，避免重复连接导致后端重放历史事件
  const connectToStream = useCallback((sessionId: string) => {
    if (currentStreamSessionId.current === sessionId && streamRef.current) {
      // 同一会话已有连接，不重连
      return;
    }
    // 会话切换或首次连接：关闭之前的连接
    if (streamRef.current) {
      streamRef.current.close();
      streamRef.current = null;
    }
    currentStreamSessionId.current = sessionId;

    streamRef.current = connectEventStream(sessionId, {
      onEvent: (event: SessionEvent) => {
        handleStreamEvent(sessionId, event);
      },
      onError: (err) => {
        console.error('SSE error:', err);
      },
      onDone: () => {
        if (typewriterTimers.current[sessionId] || (typewriterBuffers.current[sessionId] || '').length > 0) {
          pendingDone.current.add(sessionId);
        } else {
          chatStore.setStreaming(sessionId, false);
          chatStore.finalizeToolCalls(sessionId);
          chatStore.markLastAssistantDone(sessionId);
        }
      },
    });
  }, []);

  // 处理流式事件
  const handleStreamEvent = useCallback((sessionId: string, event: SessionEvent) => {
    // 跳过系统提示词事件
    if ((event as any).role === 'system') return;

    // 去重：后端 SSE 可能重发历史事件，同一 event.id 已处理过则忽略
    const evId = (event as any).id;
    if (evId) {
      const seen = processedEventIds.current[sessionId] || new Set<string>();
      if (seen.has(evId)) return;
      seen.add(evId);
      processedEventIds.current[sessionId] = seen;
    }

    switch (event.type) {
      case 'agent.message':
        if (event.content) {
          const { text, files } = parseContentBlocks(event.content);
          // 文本照旧走打字机
          if (text) {
            if (liveSessions.current.has(sessionId)) {
              // 实时会话：追加到缓冲区，启动打字机
              typewriterBuffers.current[sessionId] = (typewriterBuffers.current[sessionId] || '') + text;
              startTypewriter(sessionId);
            } else {
              // 历史回放：直接追加
              chatStore.appendToLastAssistant(sessionId, 'content', text);
            }
          }
          // 文件块追加到消息的 artifacts
          if (files.length > 0) {
            chatStore.addArtifacts(sessionId, files);
          }
        }
        break;
      case 'agent.thinking':
        if (event.content) {
          chatStore.appendToLastAssistant(sessionId, 'thinking', parseContent(event.content));
        }
        break;
      case 'agent.tool_use': {
        const toolCall: ToolCallInfo = {
          id: event.tool_use_id || event.id,
          name: event.name || 'unknown',
          status: 'calling',
          input: typeof event.input === 'string' ? event.input : JSON.stringify(event.input),
        };
        chatStore.addToolCall(sessionId, toolCall);
        break;
      }
      case 'agent.tool_result':
        if (event.tool_use_id) {
          chatStore.updateToolCallOutput(sessionId, event.tool_use_id, parseContent(event.output));
        }
        break;
      case 'session.status_idle':
        // 如果是实时会话，查询会话文件（异步，不阻塞主流程）
        if (liveSessions.current.has(sessionId)) {
          fetchSessionArtifacts(sessionId);
        }
        sessionStore.updateSession(sessionId, { status: 'idle' });
        liveSessions.current.delete(sessionId);
        // 检查是否还有缓冲区未输出
        if (typewriterTimers.current[sessionId] || (typewriterBuffers.current[sessionId] || '').length > 0) {
          // typewriter 还在运行或还有内容，标记待完成，让其自然完成
          pendingDone.current.add(sessionId);
        } else {
          // 缓冲区已空，直接完成
          chatStore.setStreaming(sessionId, false);
          chatStore.finalizeToolCalls(sessionId);
          chatStore.markLastAssistantDone(sessionId);
        }
        break;
      case 'session.status_running':
        sessionStore.updateSession(sessionId, { status: 'running' });
        break;
      case 'session.error':
        chatStore.setStreaming(sessionId, false);
        if (event.content) {
          chatStore.appendToLastAssistant(sessionId, 'content', `\n\n⚠️ Error: ${parseContent(event.content)}`);
        }
        break;
    }
  }, []);

  // 停止会话
  const stopSession = useCallback(async (sessionId: string) => {
    try {
      await sendEvent(sessionId, { type: 'user.interrupt' });
      chatStore.setStreaming(sessionId, false);
    } catch (err) {
      console.error('Failed to stop session:', err);
    }
  }, []);

  // 断开SSE连接
  const disconnect = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.close();
      streamRef.current = null;
    }
    currentStreamSessionId.current = null;
    // 清理所有打字机定时器和缓冲区
    Object.values(typewriterTimers.current).forEach(t => clearInterval(t));
    typewriterTimers.current = {};
    typewriterBuffers.current = {};
    pendingDone.current.clear();
    knownArtifactIds.current = {};
  }, []);

  return {
    sendMessage,
    loadHistory,
    stopSession,
    disconnect,
    connectToStream,
  };
}

// 辅助函数：将事件列表转换为DisplayMessage
function eventsToMessages(events: SessionEvent[]): DisplayMessage[] {
  const messages: DisplayMessage[] = [];
  let currentAssistant: DisplayMessage | null = null;

  for (const event of events) {
    // 跳过系统提示词事件
    if ((event as any).role === 'system') continue;

    switch (event.type) {
      case 'user.message':
        // 完成之前的助手消息
        if (currentAssistant) {
          messages.push(currentAssistant);
          currentAssistant = null;
        }
        messages.push({
          id: event.id,
          role: 'user',
          content: parseContent(event.content),
          timestamp: new Date(event.created_at).getTime(),
        });
        break;
      case 'agent.message':
        // 过滤掉系统提示词（可能以 agent.message 形式返回但带 role=system）
        if ((event as any).role === 'system') break;
        if (!currentAssistant) {
          currentAssistant = {
            id: event.id,
            role: 'assistant',
            content: '',
            timestamp: new Date(event.created_at).getTime(),
            toolCalls: [],
          };
        }
        {
          const { text: msgText, files: msgFiles } = parseContentBlocks(event.content);
          currentAssistant.content += msgText;
          if (msgFiles.length > 0) {
            currentAssistant.artifacts = [...(currentAssistant.artifacts || []), ...msgFiles];
          }
        }
        break;
      case 'agent.thinking':
        if (!currentAssistant) {
          currentAssistant = {
            id: event.id,
            role: 'assistant',
            content: '',
            timestamp: new Date(event.created_at).getTime(),
            toolCalls: [],
          };
        }
        currentAssistant.thinking = (currentAssistant.thinking || '') + parseContent(event.content);
        break;
      case 'agent.tool_use':
        if (!currentAssistant) {
          currentAssistant = {
            id: event.id,
            role: 'assistant',
            content: '',
            timestamp: new Date(event.created_at).getTime(),
            toolCalls: [],
          };
        }
        currentAssistant.toolCalls = currentAssistant.toolCalls || [];
        currentAssistant.toolCalls.push({
          id: event.tool_use_id || event.id,
          name: event.name || 'unknown',
          status: 'completed',
          input: typeof event.input === 'string' ? event.input : JSON.stringify(event.input),
        });
        break;
      case 'agent.tool_result':
        if (currentAssistant && currentAssistant.toolCalls) {
          const tc = currentAssistant.toolCalls.find(t => t.id === event.tool_use_id);
          if (tc) tc.output = parseContent(event.output);
        }
        break;
      case 'session.status_idle':
        // 完成当前助手消息
        if (currentAssistant) {
          messages.push(currentAssistant);
          currentAssistant = null;
        }
        break;
    }
  }

  // 不要忘记最后一个助手消息
  if (currentAssistant) {
    messages.push(currentAssistant);
  }

  return messages;
}
