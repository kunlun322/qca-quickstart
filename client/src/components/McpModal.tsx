interface McpModalProps {
  agentName: string;
  mcpServers: { name: string; type: string; url: string }[];
  onClose: () => void;
}

export default function McpModal({ agentName, mcpServers, onClose }: McpModalProps) {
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
            <span className="text-sm text-gray-400 ml-1">的 MCP</span>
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
        <div className="flex-1 overflow-auto p-5 space-y-3">
          {mcpServers.length === 0 && (
            <div className="text-center text-sm text-gray-400 py-8">暂无 MCP 配置</div>
          )}
          {mcpServers.map((mcp, idx) => (
            <div key={idx} className="border border-gray-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-black">{mcp.name}</span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">{mcp.type}</span>
                </div>
                <span className="text-xs font-medium text-[#48CD00]">已启用</span>
              </div>
              <div className="text-xs text-gray-500 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-gray-400">URL</span>
                  <span className="text-black/70 truncate">{mcp.url}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-400">Timeout</span>
                  <span className="text-black/70">30s</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-5 pt-3 border-t border-gray-100">
          <span className="text-sm text-gray-400">{mcpServers.length} 个 MCP</span>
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
