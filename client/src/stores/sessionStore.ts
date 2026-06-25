import { create } from 'zustand';
import type { Session } from '../types/api';

interface SessionState {
  sessions: Session[];
  currentSessionId: string | null;
  isLoading: boolean;
  setSessions: (sessions: Session[]) => void;
  setCurrentSession: (sessionId: string | null) => void;
  addSession: (session: Session) => void;
  updateSession: (sessionId: string, updates: Partial<Session>) => void;
  removeSession: (sessionId: string) => void;
  setLoading: (loading: boolean) => void;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  sessions: [],
  currentSessionId: null,
  isLoading: false,
  setSessions: (sessions) => set({ sessions }),

  setCurrentSession: (sessionId) => set({ currentSessionId: sessionId }),

  addSession: (session) => {
    const { sessions } = get();
    // 添加到列表顶部
    set({ sessions: [session, ...sessions] });
  },

  updateSession: (sessionId, updates) => {
    const { sessions } = get();
    set({
      sessions: sessions.map(s => s.id === sessionId ? { ...s, ...updates } : s)
    });
  },

  removeSession: (sessionId) => {
    const { sessions, currentSessionId } = get();
    set({
      sessions: sessions.filter(s => s.id !== sessionId),
      currentSessionId: currentSessionId === sessionId ? null : currentSessionId,
    });
  },

  setLoading: (loading) => set({ isLoading: loading }),
}));
