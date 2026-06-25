import { Router } from 'express';
import { qoderRequest } from '../utils/qoderClient.js';

const router = Router();

// 用户名登录 - 信任模式，只验证用户名非空
// 同时加载 agents 和 environments 供前端使用
router.post('/api/auth/login', async (req, res) => {
  const { username } = req.body ?? {};
  if (!username || typeof username !== 'string' || !username.trim()) {
    res.status(400).json({ success: false, message: '请输入用户名' });
    return;
  }

  try {
    // 使用服务端 API Key 获取 agents 和 environments
    const [agents, environments] = await Promise.all([
      qoderRequest('GET', '/agents'),
      qoderRequest('GET', '/environments'),
    ]);

    res.json({
      success: true,
      username: username.trim(),
      agents: agents.data || agents,
      environments: environments.data || environments,
    });
  } catch (err: any) {
    res.status(err.status || 500).json({
      success: false,
      message: err.apiMessage || err.message,
    });
  }
});

export default router;
