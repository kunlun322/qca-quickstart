import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Agent } from '../types/api';
import { useChatStore } from './chatStore';
import { useSessionStore } from './sessionStore';

const STORAGE_KEY = 'qca_user';

interface AuthState {
  username: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  agents: Agent[];
  selectedAgent: Agent | null;
  environments: any[];
  selectedEnvironmentId: string | null;

  login: (username: string) => Promise<void>;
  logout: () => void;
  setSelectedAgent: (agent: Agent | null) => void;
  refreshAgents: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      username: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      agents: [],
      selectedAgent: null,
      environments: [],
      selectedEnvironmentId: null,

      login: async (username: string) => {
        // 清空旧用户数据，防止残留
        useChatStore.getState().clearAllMessages();
        useSessionStore.getState().setSessions([]);
        useSessionStore.getState().setCurrentSession(null);

        set({ isLoading: true, error: null });
        try {
          const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username }),
          });
          const result = await res.json();
          if (result.success) {
            const agents = result.agents || [];
            const environments = result.environments || [];
            set({
              username: result.username,
              isAuthenticated: true,
              isLoading: false,
              agents,
              environments,
            });
            // 默认选第一个 agent
            if (!get().selectedAgent && agents.length > 0) {
              set({ selectedAgent: agents[0] });
            }
            // 默认选第一个 environment
            if (!get().selectedEnvironmentId && environments.length > 0) {
              set({ selectedEnvironmentId: environments[0].id });
            }
          } else {
            set({ error: result.message || '登录失败', isLoading: false });
          }
        } catch (err: any) {
          set({ error: err.message || '连接失败，请稍后重试', isLoading: false });
        }
      },

      logout: () => {
        // 先清空聊天和会话数据
        useChatStore.getState().clearAllMessages();
        useSessionStore.getState().setSessions([]);
        useSessionStore.getState().setCurrentSession(null);

        set({
          username: null,
          isAuthenticated: false,
          agents: [],
          selectedAgent: null,
          environments: [],
          selectedEnvironmentId: null,
          error: null,
        });
      },

      setSelectedAgent: (agent) => {
        set({ selectedAgent: agent });
      },

      refreshAgents: async () => {
        try {
          const res = await fetch('/api/agents/list', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ limit: 100 }),
          });
          const result = await res.json();
          if (result.data) {
            const agents: Agent[] = result.data;
            set({ agents });
            // 如果当前选中的 agent 在新列表中仍存在则更新，否则保留
            const current = get().selectedAgent;
            if (current) {
              const updated = agents.find((a) => a.id === current.id);
              if (updated) {
                set({ selectedAgent: updated });
              }
            }
          }
        } catch (err) {
          console.error('刷新 Agent 列表失败', err);
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: STORAGE_KEY,
      partialize: (state) => ({
        username: state.username,
        isAuthenticated: state.isAuthenticated,
        agents: state.agents,
        environments: state.environments,
        selectedAgent: state.selectedAgent,
        selectedEnvironmentId: state.selectedEnvironmentId,
      }),
    }
  )
);
