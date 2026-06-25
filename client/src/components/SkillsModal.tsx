import { useState, useEffect } from 'react';
import { listSkills } from '../services/api';
import type { Skill } from '../types/api';

interface SkillsModalProps {
  agentName: string;
  agentSkills: { skill_id: string; type: string; version: string }[];
  onClose: () => void;
}

export default function SkillsModal({ agentName, agentSkills, onClose }: SkillsModalProps) {
  const [allSkills, setAllSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listSkills()
      .then((res) => setAllSkills(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Match agentSkills with full skill details
  const matchedSkills = agentSkills.map((as) => {
    const detail = allSkills.find((s) => s.id === as.skill_id);
    return {
      ...as,
      name: detail?.name || as.skill_id,
      description: detail?.description || '',
      skill_type: detail?.skill_type || as.type,
    };
  });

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
            <span className="text-sm text-gray-400 ml-1">的技能</span>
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
          {loading && (
            <div className="text-center text-sm text-gray-400 py-8">加载中...</div>
          )}
          {!loading && matchedSkills.length === 0 && (
            <div className="text-center text-sm text-gray-400 py-8">暂无技能</div>
          )}
          {!loading && matchedSkills.map((skill, idx) => (
            <div key={idx} className="flex items-center gap-3 py-3 border-b border-gray-50 last:border-b-0">
              {/* Icon */}
              <div className="w-[36px] h-[36px] rounded-lg shrink-0 flex items-center justify-center bg-gray-100">
                <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-black truncate">{skill.name}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">
                    {skill.skill_type === 'builtin' ? '内置' : '自定义'}
                  </span>
                </div>
                {skill.description && (
                  <p className="text-xs text-gray-400 mt-0.5 truncate">{skill.description}</p>
                )}
              </div>
              {/* Toggle indicator */}
              <div className="shrink-0">
                <div className="w-10 h-5 rounded-full bg-[#3550FF] flex items-center justify-end px-0.5">
                  <div className="w-4 h-4 rounded-full bg-white shadow-sm" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-5 pt-3 border-t border-gray-100">
          <span className="text-sm text-gray-400">{agentSkills.length} 个技能</span>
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
