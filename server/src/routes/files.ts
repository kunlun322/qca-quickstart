import { Router } from 'express';
import { qoderRequest, getApiKey, QODER_API_BASE } from '../utils/qoderClient.js';

const router = Router();

// 上传文件 (multipart/form-data转发)
router.post('/api/files/upload', async (req, res) => {
  try {
    const apiKey = getApiKey();
    const url = `${QODER_API_BASE}/files`;
    const contentType = req.headers['content-type'] || '';
    
    const upstream = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': contentType,
      },
      body: req.body,
      duplex: 'half',
    } as any);
    
    const result = await upstream.json();
    res.status(upstream.status).json(result);
  } catch (error: any) {
    res.status(500).json({ error: { message: 'File upload failed' } });
  }
});

// 列出文件
router.post('/api/files/list', async (req, res) => {
  try {
    const { limit, after_id, before_id, session_id, purpose } = req.body;
    const params = new URLSearchParams();
    if (limit) params.set('limit', String(limit));
    if (after_id) params.set('after_id', after_id);
    if (before_id) params.set('before_id', before_id);
    if (session_id) params.set('session_id', session_id);
    if (purpose) params.set('purpose', purpose);
    const query = params.toString() ? `?${params.toString()}` : '';
    const result = await qoderRequest('GET', `/files${query}`);
    res.json(result);
  } catch (error: any) {
    res.status(error.status || 500).json({ error: { message: error.apiMessage || error.message } });
  }
});

// 获取文件元数据
router.post('/api/files/get', async (req, res) => {
  try {
    const { file_id } = req.body;
    const result = await qoderRequest('GET', `/files/${file_id}`);
    res.json(result);
  } catch (error: any) {
    res.status(error.status || 500).json({ error: { message: error.apiMessage || error.message } });
  }
});

// 获取文件下载URL
router.post('/api/files/download-url', async (req, res) => {
  try {
    const { file_id } = req.body;
    const result = await qoderRequest('GET', `/files/${file_id}/content`);
    res.json(result);
  } catch (error: any) {
    res.status(error.status || 500).json({ error: { message: error.apiMessage || error.message } });
  }
});

export default router;
