import { Router } from 'express';
import { qoderRequest } from '../utils/qoderClient.js';

const router = Router();

// 获取环境列表
router.post('/api/environments/list', async (req, res) => {
  try {
    const data = await qoderRequest('GET', '/environments');
    res.json(data);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: { message: err.apiMessage || err.message } });
  }
});

export default router;
