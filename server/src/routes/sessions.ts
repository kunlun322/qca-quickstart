import { Router } from 'express';
import { qoderRequest } from '../utils/qoderClient.js';
import { addSessionForUser, getSessionsForUser } from '../utils/userSessionStore.js';
import { extractUsername } from '../utils/extractApiKey.js';

const router = Router();

// 创建会话
router.post('/api/sessions/create', async (req, res) => {
  try {
    const username = extractUsername(req);
    const { skip_register, ...body } = req.body; // 剥离 skip_register，不转发给 Qoder API
    const result = await qoderRequest('POST', '/sessions', body);
    // 兼容前端类型：补齐 agent_id 字符串字段
    if (result.agent && typeof result.agent === 'object') {
      result.agent_id = result.agent.id;
      result.agent_version = result.agent.version || result.agent_version;
    }
    // 记录 username-sessionId 映射（skip_register 时不注册，预创建会话不进入列表）
    if (username && result.id && !skip_register) {
      addSessionForUser(username, result.id);
    }
    res.json(result);
  } catch (error: any) {
    res.status(error.status || 500).json({ error: { message: error.apiMessage || error.message } });
  }
});

// 列出会话（只返回当前用户的）
router.post('/api/sessions/list', async (req, res) => {
  try {
    const username = extractUsername(req);
    const { limit, after_id, before_id, order, agent_id, statuses } = req.body;
    const params = new URLSearchParams();
    if (limit) params.set('limit', String(limit));
    if (after_id) params.set('after_id', after_id);
    if (before_id) params.set('before_id', before_id);
    if (order) params.set('order', order);
    if (agent_id) params.set('agent_id', agent_id);
    if (statuses) statuses.forEach((s: string) => params.append('statuses[]', s));
    const query = params.toString() ? `?${params.toString()}` : '';
    const result = await qoderRequest('GET', `/sessions${query}`);

    // 按用户过滤会话
    if (username && result.data) {
      const userSessions = getSessionsForUser(username);
      const userSessionIds = userSessions.map(s => s.id);
      result.data = result.data
        .filter((s: any) => userSessionIds.includes(s.id))
        .map((s: any) => {
          const stored = userSessions.find(us => us.id === s.id);
          if (stored?.title) s.title = stored.title; // 用存储的 title 覆盖
          if (s.agent && typeof s.agent === 'object') {
            s.agent_id = s.agent.id;
            s.agent_version = s.agent.version || s.agent_version;
          }
          return s;
        });
    }

    res.json(result);
  } catch (error: any) {
    res.status(error.status || 500).json({ error: { message: error.apiMessage || error.message } });
  }
});

// 获取单个会话
router.post('/api/sessions/get', async (req, res) => {
  try {
    const { session_id } = req.body;
    const result = await qoderRequest('GET', `/sessions/${session_id}`);
    // 兼容前端类型：补齐 agent_id 字符串字段
    if (result.agent && typeof result.agent === 'object') {
      result.agent_id = result.agent.id;
      result.agent_version = result.agent.version || result.agent_version;
    }
    res.json(result);
  } catch (error: any) {
    res.status(error.status || 500).json({ error: { message: error.apiMessage || error.message } });
  }
});

// 取消会话
router.post('/api/sessions/cancel', async (req, res) => {
  try {
    const { session_id } = req.body;
    const result = await qoderRequest('POST', `/sessions/${session_id}/cancel`);
    res.json(result);
  } catch (error: any) {
    res.status(error.status || 500).json({ error: { message: error.apiMessage || error.message } });
  }
});

// 归档会话
router.post('/api/sessions/archive', async (req, res) => {
  try {
    const { session_id } = req.body;
    const result = await qoderRequest('POST', `/sessions/${session_id}/archive`);
    res.json(result);
  } catch (error: any) {
    res.status(error.status || 500).json({ error: { message: error.apiMessage || error.message } });
  }
});

// 添加 Session 资源（文件挂载）
router.post('/api/sessions/:session_id/resources', async (req, res) => {
  try {
    const { session_id } = req.params;
    const result = await qoderRequest('POST', `/sessions/${session_id}/resources`, req.body);
    res.json(result);
  } catch (error: any) {
    res.status(error.status || 500).json({ error: { message: error.apiMessage || error.message } });
  }
});

export default router;
