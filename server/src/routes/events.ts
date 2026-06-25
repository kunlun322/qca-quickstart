import { Router } from 'express';
import { qoderRequest, qoderStreamUrl, getApiKey, REQUEST_TIMEOUT } from '../utils/qoderClient.js';
import { addSessionForUser } from '../utils/userSessionStore.js';
import { extractUsername } from '../utils/extractApiKey.js';

const router = Router();

// 发送事件（用户消息等）
router.post('/api/sessions/:session_id/events', async (req, res) => {
  try {
    const { session_id } = req.params;
    const username = extractUsername(req);

    // 注册会话（确保预创建会话在实际使用时被登记）
    if (username) {
      let title: string | undefined;
      const events = req.body.events;
      if (events?.[0]?.type === 'user.message') {
        const textBlock = events[0].content?.find((b: any) => b.type === 'text');
        if (textBlock?.text) {
          title = textBlock.text.slice(0, 50);
        }
      }
      addSessionForUser(username, session_id, title);
    }

    const result = await qoderRequest('POST', `/sessions/${session_id}/events`, req.body);
    res.json(result);
  } catch (error: any) {
    res.status(error.status || 500).json({ error: { message: error.apiMessage || error.message } });
  }
});

// 列出事件（会话历史）
router.post('/api/sessions/:session_id/events/list', async (req, res) => {
  try {
    const { session_id } = req.params;
    const { limit, after_id, before_id, order, type } = req.body;
    const params = new URLSearchParams();
    if (limit) params.set('limit', String(limit));
    if (after_id) params.set('after_id', after_id);
    if (before_id) params.set('before_id', before_id);
    if (order) params.set('order', order);
    if (type) params.set('type', type);
    const query = params.toString() ? `?${params.toString()}` : '';
    const result = await qoderRequest('GET', `/sessions/${session_id}/events${query}`);
    res.json(result);
  } catch (error: any) {
    res.status(error.status || 500).json({ error: { message: error.apiMessage || error.message } });
  }
});

// SSE事件流代理
router.get('/api/sessions/:session_id/events/stream', async (req, res) => {
  const { session_id } = req.params;
  // 信任模式：username 通过 query param 传递（EventSource 不支持自定义 header）
  // 实际认证使用服务端 .env 中的 API Key
  const apiKey = getApiKey();
  const url = qoderStreamUrl(`/sessions/${session_id}/events/stream`);
  
  try {
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${apiKey}`,
      'Accept': 'text/event-stream',
    };
    
    // 支持Last-Event-ID恢复
    const lastEventId = req.headers['last-event-id'] as string;
    if (lastEventId) {
      headers['Last-Event-ID'] = lastEventId;
    }

    // 使用 AbortController 实现连接超时，连接建立后取消定时器以保持长连接
    const controller = new AbortController();
    const connectTimer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

    let upstream: Response;
    try {
      upstream = await fetch(url, { headers, signal: controller.signal });
    } catch (fetchErr: any) {
      clearTimeout(connectTimer);
      const isTimeout = fetchErr.name === 'AbortError' || fetchErr.cause?.code === 'UND_ERR_CONNECT_TIMEOUT';
      res.status(502).json({ error: isTimeout ? '连接上游事件流超时' : 'Stream connection failed' });
      return;
    }
    clearTimeout(connectTimer);

    if (!upstream.ok || !upstream.body) {
      res.status(upstream.status).json({ error: 'Failed to connect to event stream' });
      return;
    }

    // 设置SSE响应头
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    // 管道转发
    const reader = (upstream.body as any).getReader();
    const decoder = new TextDecoder();
    
    const pump = async () => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          res.write(chunk);
          // 强制刷新缓冲区，确保每个 chunk 立即发送给客户端
          if (typeof (res as any).flush === 'function') {
            (res as any).flush();
          }
        }
        res.end();
      } catch (err) {
        if (!res.destroyed) res.end();
      }
    };

    pump();

    // 客户端断开时清理
    req.on('close', () => {
      reader.cancel().catch(() => {});
    });
  } catch (error) {
    if (!res.headersSent) {
      res.status(500).json({ error: 'Stream connection failed' });
    }
  }
});

export default router;
