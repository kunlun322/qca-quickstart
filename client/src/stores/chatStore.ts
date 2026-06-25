import { create } from 'zustand';
import type { DisplayMessage, ToolCallInfo } from '../types/api';

interface ChatState {
  // 会话消息映射
  sessionMessages: Record<string, DisplayMessage[]>;
  // 流式接收状态
  isStreamingMap: Record<string, boolean>;
  // 附件文件
  attachedFiles: File[];
  // 草稿文本
  draftText: string;
  // 是否加载历史中
  isLoadingHistory: boolean;

  // 消息操作
  setMessages: (sessionId: string, messages: DisplayMessage[]) => void;
  addMessage: (sessionId: string, message: DisplayMessage) => void;
  appendToLastAssistant: (sessionId: string, field: 'content' | 'thinking', text: string) => void;
  addToolCall: (sessionId: string, toolCall: ToolCallInfo) => void;
  updateToolCallOutput: (sessionId: string, toolCallId: string, output: string) => void;
  finalizeToolCalls: (sessionId: string) => void;
  updateMessageFiles: (sessionId: string, messageId: string, files: { name: string; file_id: string }[]) => void;
  addArtifacts: (sessionId: string, files: { file_id: string; filename?: string }[]) => void;
  clearMessages: (sessionId: string) => void;
  clearAllMessages: () => void;

  // 流式状态
  setStreaming: (sessionId: string, streaming: boolean) => void;
  markLastAssistantDone: (sessionId: string) => void;
  
  // 附件管理
  addAttachedFiles: (files: File[]) => void;
  removeAttachedFile: (index: number) => void;
  clearAttachedFiles: () => void;
  
  // 草稿
  setDraftText: (text: string) => void;
  
  // 历史加载
  setLoadingHistory: (loading: boolean) => void;
}

export const useChatStore = create<ChatState>((set, _get) => ({
  sessionMessages: {},
  isStreamingMap: {},
  attachedFiles: [],
  draftText: '',
  isLoadingHistory: false,

  setMessages: (sessionId, messages) => {
    set(state => ({
      sessionMessages: { ...state.sessionMessages, [sessionId]: messages }
    }));
  },

  addMessage: (sessionId, message) => {
    set(state => {
      const existing = state.sessionMessages[sessionId] || [];
      return {
        sessionMessages: { ...state.sessionMessages, [sessionId]: [...existing, message] }
      };
    });
  },

  appendToLastAssistant: (sessionId, field, text) => {
    set(state => {
      const messages = [...(state.sessionMessages[sessionId] || [])];
      const lastIdx = messages.length - 1;
      if (lastIdx >= 0 && messages[lastIdx].role === 'assistant') {
        messages[lastIdx] = {
          ...messages[lastIdx],
          [field]: (messages[lastIdx][field] || '') + text,
        };
      }
      return { sessionMessages: { ...state.sessionMessages, [sessionId]: messages } };
    });
  },

  addToolCall: (sessionId, toolCall) => {
    set(state => {
      const messages = [...(state.sessionMessages[sessionId] || [])];
      const lastIdx = messages.length - 1;
      if (lastIdx >= 0 && messages[lastIdx].role === 'assistant') {
        const existing = messages[lastIdx].toolCalls || [];
        messages[lastIdx] = {
          ...messages[lastIdx],
          toolCalls: [...existing, toolCall],
        };
      }
      return { sessionMessages: { ...state.sessionMessages, [sessionId]: messages } };
    });
  },

  updateToolCallOutput: (sessionId, toolCallId, output) => {
    set(state => {
      const messages = [...(state.sessionMessages[sessionId] || [])];
      const lastIdx = messages.length - 1;
      if (lastIdx >= 0 && messages[lastIdx].role === 'assistant') {
        const toolCalls = (messages[lastIdx].toolCalls || []).map(tc =>
          tc.id === toolCallId ? { ...tc, output, status: 'completed' as const } : tc
        );
        messages[lastIdx] = { ...messages[lastIdx], toolCalls };
      }
      return { sessionMessages: { ...state.sessionMessages, [sessionId]: messages } };
    });
  },

  finalizeToolCalls: (sessionId) => {
    set(state => {
      const messages = [...(state.sessionMessages[sessionId] || [])];
      const lastIdx = messages.length - 1;
      if (lastIdx >= 0 && messages[lastIdx].role === 'assistant') {
        const toolCalls = (messages[lastIdx].toolCalls || []).map(tc => ({
          ...tc, status: 'completed' as const
        }));
        messages[lastIdx] = { ...messages[lastIdx], toolCalls };
      }
      return { sessionMessages: { ...state.sessionMessages, [sessionId]: messages } };
    });
  },

  updateMessageFiles: (sessionId, messageId, files) => {
    set(state => {
      const messages = [...(state.sessionMessages[sessionId] || [])];
      const idx = messages.findIndex(m => m.id === messageId);
      if (idx >= 0) {
        messages[idx] = { ...messages[idx], files };
      }
      return { sessionMessages: { ...state.sessionMessages, [sessionId]: messages } };
    });
  },

  addArtifacts: (sessionId, files) => {
    set(state => {
      const messages = [...(state.sessionMessages[sessionId] || [])];
      const lastIdx = messages.length - 1;
      if (lastIdx >= 0 && messages[lastIdx].role === 'assistant') {
        const existing = messages[lastIdx].artifacts || [];
        messages[lastIdx] = {
          ...messages[lastIdx],
          artifacts: [...existing, ...files],
        };
      }
      return { sessionMessages: { ...state.sessionMessages, [sessionId]: messages } };
    });
  },

  clearMessages: (sessionId) => {
    set(state => {
      const copy = { ...state.sessionMessages };
      delete copy[sessionId];
      return { sessionMessages: copy };
    });
  },

  clearAllMessages: () => {
    set({ sessionMessages: {}, isStreamingMap: {} });
  },

  setStreaming: (sessionId, streaming) => {
    set(state => ({
      isStreamingMap: { ...state.isStreamingMap, [sessionId]: streaming }
    }));
  },

  markLastAssistantDone: (sessionId) => {
    set(state => {
      const messages = [...(state.sessionMessages[sessionId] || [])];
      const lastIdx = messages.length - 1;
      if (lastIdx >= 0 && messages[lastIdx].role === 'assistant') {
        messages[lastIdx] = { ...messages[lastIdx], isStreaming: false };
      }
      return { sessionMessages: { ...state.sessionMessages, [sessionId]: messages } };
    });
  },

  addAttachedFiles: (files) => {
    set(state => ({ attachedFiles: [...state.attachedFiles, ...files] }));
  },

  removeAttachedFile: (index) => {
    set(state => ({
      attachedFiles: state.attachedFiles.filter((_, i) => i !== index)
    }));
  },

  clearAttachedFiles: () => set({ attachedFiles: [] }),

  setDraftText: (text) => set({ draftText: text }),

  setLoadingHistory: (loading) => set({ isLoadingHistory: loading }),
}));
