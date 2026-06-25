interface ToolsModalProps {
  agentName: string;
  tools: { type: string; enabled_tools: string[]; default_config?: any }[];
  onClose: () => void;
}

export default function ToolsModal({ agentName, tools, onClose }: ToolsModalProps) {
  const enabledTools = tools[0]?.enabled_tools || [];

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/30 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-[520px] max-w-[90vw] flex flex-col max-h-[70vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 p-5 pb-3 border-b border-gray-100">
          <div className="w-[32px] h-[32px] rounded-full shrink-0 flex items-center justify-center text-sm font-bold bg-[#EEEFFF] text-[#3550FF]">
            {agentName.charAt(0).toUpperCase()}
          </div>
          <div className="flex items-center gap-1 flex-1 min-w-0">
            <span className="text-base font-bold text-black truncate">{agentName}</span>
            <span className="text-sm text-gray-400 ml-1">的工具</span>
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

        {/* List */}
        <div className="flex-1 overflow-auto p-5 space-y-1">
          {enabledTools.length === 0 && (
            <div className="text-center text-sm text-gray-400 py-8">暂无工具</div>
          )}
          {enabledTools.map((toolName, idx) => (
            <div key={idx} className="flex items-center gap-3 py-3 border-b border-gray-50 last:border-b-0">
              {/* Icon */}
              <div className="w-[36px] h-[36px] rounded-lg shrink-0 flex items-center justify-center bg-gray-100">
                <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              {/* Tool name */}
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium text-black">{toolName}</span>
              </div>
              {/* Status badge */}
              <span className="text-xs font-medium text-[#48CD00] shrink-0">已启用</span>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-5 pt-3 border-t border-gray-100">
          <span className="text-sm text-gray-400">{enabledTools.length} 个工具</span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg border border-gray-200 text-sm font-medium text-black hover:bg-gray-50 transition"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}
