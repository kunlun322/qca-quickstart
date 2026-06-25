import { useState } from 'react';
import { useAuthStore } from '../stores/authStore';
import type { Agent } from '../types/api';
import AgentDetailSheet from './AgentDetailSheet';

interface ExpertsViewProps {
  onStartChat?: () => void;
}

export default function ExpertsView({ onStartChat }: ExpertsViewProps) {
  const { agents, selectedAgent, setSelectedAgent, refreshAgents } = useAuthStore();
  const [detailAgent, setDetailAgent] = useState<Agent | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshAgents();
    setRefreshing(false);
  };

  const handleChat = (agent: Agent) => {
    setSelectedAgent(agent);
    if (onStartChat) {
      onStartChat();
    }
  };

  return (
    <div className="h-full w-full overflow-auto bg-[#FAFBFF]">
      <div className="p-6 flex flex-col gap-4 max-w-[1440px]">
        <div className="flex flex-col gap-4 px-1">
          <h1 className="text-xl font-bold text-black">我的专家</h1>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-black/60">我的专家</span>
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className={`text-black/40 hover:text-black/60 transition ${refreshing ? 'animate-spin' : ''}`}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
            </div>
            <span className="text-sm text-black/40">{agents.length} 个专家</span>
          </div>
        </div>

        {agents.length === 0 && (
          <div className="rounded-[20px] bg-white shadow-[inset_0_0_0_1px_#2F3A801A] px-5 py-16 text-center">
            <div className="text-sm text-black/40">暂无可用的专家</div>
            <div className="text-xs text-black/30 mt-2">请在 qoder.com 创建 Agent 后刷新</div>
          </div>
        )}

        {agents.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {agents.map((agent) => (
              <AgentCard
                key={agent.id}
                agent={agent}
                selected={selectedAgent?.id === agent.id}
                onChat={() => handleChat(agent)}
                onDetail={() => setDetailAgent(agent)}
              />
            ))}
          </div>
        )}
      </div>

      {detailAgent && (
        <AgentDetailSheet agent={detailAgent} onClose={() => setDetailAgent(null)} />
      )}
    </div>
  );
}

function AgentCard({
  agent,
  selected,
  onChat,
  onDetail,
}: {
  agent: Agent;
  selected: boolean;
  onChat: () => void;
  onDetail: () => void;
}) {
  const skillCount = agent.skills?.length || 0;

  return (
    <div
      className={`rounded-[20px] bg-white flex flex-col gap-4 p-4 overflow-hidden min-h-[160px] transition
        ${selected
          ? 'border-2 border-dashed border-[#3550FF]/40 shadow-[0_0_12px_rgba(53,80,255,0.1)]'
          : 'border border-gray-200 hover:shadow-md'
        }`}
    >
      {/* Top section: Avatar + Info + Status */}
      <div className="w-full flex items-start gap-3">
        {/* Avatar */}
        <div className="w-[48px] h-[48px] rounded-full shrink-0 flex items-center justify-center text-lg font-bold bg-[#EEEFFF] text-[#3550FF]">
          {agent.name.charAt(0).toUpperCase()}
        </div>
        {/* Name + Badge + Skill count */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-black truncate">{agent.name}</span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 whitespace-nowrap">云端</span>
          </div>
          <p className="text-xs text-black/50 mt-1">{skillCount} 个 Skill</p>
        </div>
        {/* Status */}
        <div className="flex flex-col items-end gap-0.5 shrink-0">
          <span className="text-xs font-medium text-[#F56C6C]">在线</span>
          {selected && (
            <span className="text-[10px] font-medium text-[#3550FF]">当前</span>
          )}
        </div>
      </div>

      {/* Bottom action bar */}
      <div className="w-full flex items-center gap-2 mt-auto">
        <button
          onClick={(e) => { e.stopPropagation(); onChat(); }}
          className="flex-1 h-10 rounded-[20px] bg-[#EDEEF6] flex items-center justify-center gap-2 hover:bg-[#e2e3f0] transition"
        >
          <svg className="w-4 h-4 text-black/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 0 1-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          <span className="text-xs font-medium text-black/70">对话</span>
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDetail(); }}
          className="w-10 h-10 rounded-full bg-[#EDEEF6] flex items-center justify-center hover:bg-[#e2e3f0] transition"
        >
          <svg className="w-4 h-4 text-black/60" fill="currentColor" viewBox="0 0 24 24">
            <circle cx="12" cy="5" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="12" cy="19" r="2" />
          </svg>
        </button>
      </div>
    </div>
  );
}
