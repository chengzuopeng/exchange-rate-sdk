import { createError } from './error';

/**
 * 延迟函数
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 带超时的 fetch 请求
 */
async function fetchWithTimeout(
  url: string,
  timeout: number
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'ExchangeRateSDK/1.0.0',
      },
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * 判断是否应该重试
 */
function shouldRetry(error: unknown, statusCode?: number): boolean {
  // 网络错误或超时应该重试
  if (error instanceof Error) {
    if (error.name === 'AbortError') return true;
    if (error.message.includes('network')) return true;
    if (error.message.includes('timeout')) return true;
  }

  // 5xx 错误应该重试
  if (statusCode && statusCode >= 500 && statusCode < 600) {
    return true;
  }

  // 429 Too Many Requests 应该重试
  if (statusCode === 429) {
    return true;
  }

  return false;
}

/**
 * 带重试的请求函数
 */
export async function requestWithRetry<T>(
  url: string,
  options: {
    timeout: number;
    maxRetries: number;
    retryDelay: number;
  }
): Promise<T> {
  let lastError: unknown;
  let lastStatusCode: number | undefined;

  for (let attempt = 0; attempt <= options.maxRetries; attempt++) {
    try {
      const response = await fetchWithTimeout(url, options.timeout);
      lastStatusCode = response.status;

      if (!response.ok) {
        if (shouldRetry(null, response.status) && attempt < options.maxRetries) {
          // 指数退避
          const delay = options.retryDelay * Math.pow(2, attempt);
          await sleep(delay);
          continue;
        }

        throw createError(
          'API_ERROR',
          `API request failed with status ${response.status}`,
          { status: response.status }
        );
      }

      const data = await response.json();
      return data as T;
    } catch (error) {
      lastError = error;

      // 如果是已经创建的 SDK 错误且不应重试，直接抛出
      if (
        error instanceof Error &&
        error.name === 'ExchangeRateSDKError' &&
        !shouldRetry(null, lastStatusCode)
      ) {
        throw error;
      }

      // 处理超时
      if (error instanceof Error && error.name === 'AbortError') {
        lastError = createError('TIMEOUT_ERROR', 'Request timeout');
      }

      // 判断是否应该重试
      if (shouldRetry(error, lastStatusCode) && attempt < options.maxRetries) {
        const delay = options.retryDelay * Math.pow(2, attempt);
        await sleep(delay);
        continue;
      }

      // 不再重试，抛出错误
      if (error instanceof Error && error.name === 'ExchangeRateSDKError') {
        throw error;
      }

      throw createError(
        'NETWORK_ERROR',
        error instanceof Error ? error.message : 'Network request failed',
        error
      );
    }
  }

  // 所有重试都失败了
  if (lastError instanceof Error && lastError.name === 'ExchangeRateSDKError') {
    throw lastError;
  }

  throw createError(
    'NETWORK_ERROR',
    'All retry attempts failed',
    lastError
  );
}
