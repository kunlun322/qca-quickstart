import { useState } from 'react';
import type { Agent } from '../types/api';
import { formatModel } from '../utils/formatModel';
import McpModal from './McpModal';
import SkillsModal from './SkillsModal';
import ToolsModal from './ToolsModal';

interface AgentDetailSheetProps {
  agent: Agent;
  onClose: () => void;
}

export default function AgentDetailSheet({ agent, onClose }: AgentDetailSheetProps) {
  const [showMcp, setShowMcp] = useState(false);
  const [showSkills, setShowSkills] = useState(false);
  const [showTools, setShowTools] = useState(false);

  const mcpCount = agent.mcp_servers?.length || 0;
  const skillCount = agent.skills?.length || 0;
  const toolCount = agent.tools?.[0]?.enabled_tools?.length || 0;

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hour = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${year}/${month}/${day} ${hour}:${min}`;
  };

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center"
        onClick={onClose}
      >
        {/* Modal */}
        <div
          className="bg-white rounded-2xl shadow-xl w-[400px] max-w-[90vw] p-6 relative"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header: Avatar + Name + Close */}
          <div className="flex items-center gap-3 mb-2">
            <div className="w-[44px] h-[44px] rounded-full shrink-0 flex items-center justify-center text-base font-bold bg-[#EEEFFF] text-[#3550FF]">
              {agent.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex items-center gap-1 flex-1 min-w-0">
              <span className="text-lg font-bold text-black truncate">{agent.name}</span>
              <svg className="w-4 h-4 text-black/40 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center text-black/40 hover:text-black/70 transition"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Badges */}
          <div className="flex items-center gap-2 ml-[56px] mb-5">
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">云端</span>
            <span className="text-xs font-medium text-[#F56C6C]">在线</span>
          </div>

          {/* MCP + Skills row */}
          <div className="grid grid-cols-2 gap-3 mb-3">
            <button
              onClick={() => setShowMcp(true)}
              className="border border-gray-200 rounded-xl p-4 text-left hover:bg-gray-50 transition flex items-center justify-between"
            >
              <div>
                <div className="text-xs text-gray-500 mb-1">MCP</div>
                <div className="text-lg font-bold text-[#3550FF]">{mcpCount} 个</div>
              </div>
              <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <button
              onClick={() => setShowSkills(true)}
              className="border border-gray-200 rounded-xl p-4 text-left hover:bg-gray-50 transition flex items-center justify-between"
            >
              <div>
                <div className="text-xs text-gray-500 mb-1">技能</div>
                <div className="text-lg font-bold text-[#3550FF]">{skillCount} 个</div>
              </div>
              <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* Tools row */}
          {toolCount > 0 && (
            <button
              onClick={() => setShowTools(true)}
              className="w-full border border-gray-200 rounded-xl p-4 text-left hover:bg-gray-50 transition flex items-center justify-between mb-4"
            >
              <div>
                <div className="text-xs text-gray-500 mb-1">工具</div>
                <div className="text-lg font-bold text-[#3550FF]">{toolCount} 个</div>
              </div>
              <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}

          {/* Model config */}
          <div className="border border-gray-200 rounded-xl p-4 mb-3">
            <div className="text-xs text-gray-500 mb-1">模型配置</div>
            <div className="text-sm font-medium text-black">{formatModel(agent.model)}</div>
          </div>

          {/* Time info */}
          <div className="border border-gray-200 rounded-xl p-4">
            <div className="text-xs font-bold text-black mb-2">时间信息</div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">创建时间</span>
              <span className="text-xs text-black">{formatDate(agent.created_at)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-modals */}
      {showMcp && (
        <McpModal
          agentName={agent.name}
          mcpServers={agent.mcp_servers || []}
          onClose={() => setShowMcp(false)}
        />
      )}
      {showSkills && (
        <SkillsModal
          agentName={agent.name}
          agentSkills={agent.skills || []}
          onClose={() => setShowSkills(false)}
        />
      )}
      {showTools && (
        <ToolsModal
          agentName={agent.name}
          tools={agent.tools || []}
          onClose={() => setShowTools(false)}
        />
      )}
    </>
  );
}
