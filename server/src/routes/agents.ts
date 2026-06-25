import { Router } from 'express';
import { qoderRequest } from '../utils/qoderClient.js';

const router = Router();

// 列出Agents
router.post('/api/agents/list', async (req, res) => {
  try {
    const { limit, after_id, before_id } = req.body;
    const params = new URLSearchParams();
    if (limit) params.set('limit', String(limit));
    if (after_id) params.set('after_id', after_id);
    if (before_id) params.set('before_id', before_id);
    const query = params.toString() ? `?${params.toString()}` : '';
    const result = await qoderRequest('GET', `/agents${query}`);
    res.json(result);
  } catch (error: any) {
    res.status(error.status || 500).json({ error: { message: error.apiMessage || error.message } });
  }
});

// 获取单个Agent
router.post('/api/agents/get', async (req, res) => {
  try {
    const { agent_id } = req.body;
    const result = await qoderRequest('GET', `/agents/${agent_id}`);
    res.json(result);
  } catch (error: any) {
    res.status(error.status || 500).json({ error: { message: error.apiMessage || error.message } });
  }
});

// 列出所有 Skills
router.post('/api/skills/list', async (req, res) => {
  try {
    const result = await qoderRequest('GET', '/skills');
    res.json(result);
  } catch (error: any) {
    res.status(error.status || 500).json({ error: { message: error.apiMessage || error.message } });
  }
});

export default router;
