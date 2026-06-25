import { useEffect, useRef, useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useSessionStore } from '../stores/sessionStore';
import { useSession } from '../hooks/useSession';

interface SessionPanelProps {
  onNewChat: () => void;
}

export default function SessionPanel({ onNewChat }: SessionPanelProps) {
  const { selectedAgent, agents, setSelectedAgent } = useAuthStore();
  const { sessions, currentSessionId, isLoading } = useSessionStore();
  const { selectSession, deleteSession, loadSessions } = useSession();
  const [contextMenu, setContextMenu] = useState<string | null>(null);
  const [showAgentDropdown, setShowAgentDropdown] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!contextMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [contextMenu]);

  useEffect(() => {
    if (!showAgentDropdown) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowAgentDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showAgentDropdown]);

  const handleContextMenu = (e: React.MouseEvent, sessionId: string) => {
    e.preventDefault();
    setContextMenu(contextMenu === sessionId ? null : sessionId);
  };

  const handleDelete = async (sessionId: string) => {
    setContextMenu(null);
    await deleteSession(sessionId);
  };

  // 只显示当前选中 Agent 的对话
  const filteredSessions = sessions.filter(s => !selectedAgent || s.agent_id === selectedAgent.id);
  const sortedSessions = [...filteredSessions].sort((a, b) =>
    new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime()
  );

  return (
    <div className="w-[210px] h-full p-4 pl-4 pr-0 shrink-0">
      <div className="h-full rounded-2xl bg-white border border-border shadow-sm flex flex-col gap-5 p-3">
        {/* Agent card */}
        <div className="flex items-center gap-3 relative">
          <div className="relative shrink-0">
            <div className="w-10 h-10 rounded-full bg-[#3550FF] flex items-center justify-center text-white font-bold text-sm">
              {selectedAgent?.name?.charAt(0)?.toUpperCase() || 'A'}
            </div>
            <span className="absolute right-0 bottom-0 w-3 h-3 rounded-full bg-[#48CD00] ring-2 ring-white" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[12px] leading-4 font-semibold text-text break-words [overflow-wrap:anywhere]">
              {selectedAgent?.name || 'Qoder Agent'}
            </div>
          </div>
          {agents.length > 1 && (
            <button
              onClick={() => setShowAgentDropdown(!showAgentDropdown)}
              className="shrink-0 p-1 rounded-md hover:bg-gray-100 transition"
              aria-label="切换Agent"
            >
              <svg className="w-4 h-4 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="m19.5 8.25-7.5 7.5-7.5-7.5" />
              </svg>
            </button>
          )}
          {showAgentDropdown && (
            <div ref={dropdownRef} className="absolute top-full left-0 mt-1 w-full bg-white rounded-lg border border-border shadow-lg py-1 z-50">
              {agents.map(agent => (
                <button
                  key={agent.id}
                  onClick={async () => {
                    setSelectedAgent(agent);
                    setShowAgentDropdown(false);
                    // 切换 Agent 时重新加载会话列表并自动选中最近的对话
                    selectSession(null);
                    await loadSessions();
                    // 在最新的 sessions 中找该 agent 的最近对话
                    const agentSessions = useSessionStore.getState().sessions
                      .filter(s => s.agent_id === agent.id)
                      .sort((a, b) => new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime());
                    if (agentSessions.length > 0) {
                      selectSession(agentSessions[0].id);
                    }
                  }}
                  className={`w-full text-left px-3 py-1.5 text-xs transition ${
                    selectedAgent?.id === agent.id ? 'bg-primary-light text-primary font-medium' : 'text-text-secondary hover:bg-gray-50'
                  }`}
                >
                  {agent.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={onNewChat}
            className="flex-1 h-9 rounded-full bg-primary-light flex items-center justify-center gap-1 text-xs font-medium text-text hover:bg-primary/15 transition"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            新对话
          </button>
        </div>

        {/* Sessions */}
        <div className="flex-1 flex flex-col gap-1 min-h-0 overflow-hidden">
          <div className="px-2 text-xs font-medium text-text-hint">最近对话</div>
          <div className="flex-1 overflow-y-auto space-y-0.5">
            {isLoading && (
              <div className="text-xs text-text-hint text-center py-4">Loading...</div>
            )}
            {!isLoading && sortedSessions.length === 0 && (
              <div className="text-xs text-text-hint text-center py-4">暂无对话</div>
            )}
            {sortedSessions.map((session) => (
              <div key={session.id} className="relative group">
                <div
                  className={`w-full text-left px-2 py-2 rounded-xl text-xs transition truncate flex items-center justify-between
                    ${currentSessionId === session.id
                      ? 'bg-primary-light font-medium text-text'
                      : 'text-text-secondary hover:bg-gray-50'
                    }`}
                  onContextMenu={(e) => handleContextMenu(e, session.id)}
                >
                  <button
                    onClick={() => selectSession(session.id)}
                    className="min-w-0 flex-1 text-left flex items-center gap-1.5"
                  >
                    {session.status === 'running' && (
                      <span className="relative shrink-0 flex h-2 w-2" title="任务执行中">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                      </span>
                    )}
                    <span className="min-w-0 truncate">{session.title || session.id}</span>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleContextMenu(e, session.id); }}
                    className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-gray-200 rounded transition shrink-0"
                    aria-label="打开会话菜单"
                    title="打开会话菜单"
                  >
                    <svg className="w-3 h-3 text-text-muted" fill="currentColor" viewBox="0 0 16 16">
                      <circle cx="8" cy="3" r="1.5" />
                      <circle cx="8" cy="8" r="1.5" />
                      <circle cx="8" cy="13" r="1.5" />
                    </svg>
                  </button>
                </div>

                {contextMenu === session.id && (
                  <div ref={menuRef} className="absolute right-0 top-full mt-1 bg-white rounded-lg border border-border shadow-lg py-1 z-50 min-w-[100px]">
                    <button
                      onClick={() => handleDelete(session.id)}
                      className="w-full text-left px-3 py-1.5 text-xs text-red-500 hover:bg-red-50 transition"
                    >
                      删除
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
