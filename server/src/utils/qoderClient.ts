import { getApiKey, QODER_API_BASE } from './env.js';

/** 请求超时时间（毫秒） */
const REQUEST_TIMEOUT = 30_000;

export async function qoderRequest(
  method: string,
  path: string,
  body?: any,
  options?: { headers?: Record<string, string> }
): Promise<any> {
  const url = `${QODER_API_BASE}${path}`;
  const apiKey = getApiKey();

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });
  } catch (error: any) {
    // 网络层错误（超时、DNS失败、连接拒绝等）
    const cause = error.cause;
    const isTimeout =
      error.name === 'TimeoutError' ||
      cause?.code === 'UND_ERR_CONNECT_TIMEOUT';
    const networkErr: any = new Error(
      isTimeout
        ? '连接上游API超时，请稍后重试'
        : `网络错误: ${cause?.message || error.message}`
    );
    networkErr.status = 502;
    networkErr.apiMessage = networkErr.message;
    throw networkErr;
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    const err: any = new Error(error.message || res.statusText);
    err.status = res.status;
    err.code = error.code;
    err.apiMessage = error.message;
    throw err;
  }

  return res.json();
}

// 用于SSE流转发的方法
export function qoderStreamUrl(path: string): string {
  return `${QODER_API_BASE}${path}`;
}

export { getApiKey, QODER_API_BASE, REQUEST_TIMEOUT };
