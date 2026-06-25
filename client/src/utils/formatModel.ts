/**
 * 安全格式化 Agent model 字段（通用容错）
 * - null/undefined → "未设置"
 * - 字符串 → 直接返回
 * - 对象 → 取 model.id 作为基础名，有 effort 则附加显示
 * - 其他类型 → String() 兜底，绝不让渲染崩溃
 */
export function formatModel(model: unknown): string {
  if (model == null) {
    return '未设置';
  }
  if (typeof model === 'string') {
    return model;
  }
  if (typeof model === 'object') {
    const obj = model as Record<string, unknown>;
    const base = typeof obj.id === 'string' ? obj.id : '未知模型';
    const effort = typeof obj.effort === 'string' ? obj.effort : null;
    return effort ? `${base} · effort: ${effort}` : base;
  }
  return String(model);
}
