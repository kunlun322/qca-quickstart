import { useCallback } from 'react';
import { useSessionStore } from '../stores/sessionStore';
import { useAuthStore } from '../stores/authStore';
import { useChatStore } from '../stores/chatStore';
import { listSessions, archiveSession, cancelSession } from '../services/api';

export function useSession() {
  const sessionStore = useSessionStore();
  const authStore = useAuthStore();
  const chatStore = useChatStore();

  // 加载会话列表
  const loadSessions = useCallback(async () => {
    if (!authStore.isAuthenticated) return;
    sessionStore.setLoading(true);
    try {
      const result = await listSessions({ limit: 50, order: 'desc' });
      sessionStore.setSessions(result.data || []);
    } catch (err) {
      console.error('Failed to load sessions:', err);
    } finally {
      sessionStore.setLoading(false);
    }
  }, [authStore.isAuthenticated]);

  // 选择会话
  const selectSession = useCallback((sessionId: string | null) => {
    sessionStore.setCurrentSession(sessionId);
  }, []);

  // 创建新对话（清空当前选择）
  const newChat = useCallback(() => {
    sessionStore.setCurrentSession(null);
  }, []);

  // 归档会话
  const deleteSession = useCallback(async (sessionId: string) => {
    try {
      await archiveSession(sessionId);
      sessionStore.removeSession(sessionId);
      chatStore.clearMessages(sessionId);
    } catch (err) {
      console.error('Failed to archive session:', err);
    }
  }, []);

  // 取消/停止会话
  const stopCurrentSession = useCallback(async (sessionId: string) => {
    try {
      await cancelSession(sessionId);
      sessionStore.updateSession(sessionId, { status: 'idle' });
    } catch (err) {
      console.error('Failed to cancel session:', err);
    }
  }, []);

  return {
    sessions: sessionStore.sessions,
    currentSessionId: sessionStore.currentSessionId,
    isLoading: sessionStore.isLoading,
    loadSessions,
    selectSession,
    newChat,
    deleteSession,
    stopCurrentSession,
  };
}
