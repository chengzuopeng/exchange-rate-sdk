import type { ErrorCode, SDKError } from './types';

/**
 * 创建 SDK 错误
 */
export function createError(
  code: ErrorCode,
  message: string,
  details?: unknown
): SDKError {
  const error = new Error(message) as SDKError;
  error.code = code;
  error.name = 'ExchangeRateSDKError';
  if (details !== undefined) {
    error.details = details;
  }
  return error;
}

/**
 * 检查是否为 SDK 错误
 */
export function isSDKError(error: unknown): error is SDKError {
  return (
    error instanceof Error &&
    'code' in error &&
    error.name === 'ExchangeRateSDKError'
  );
}
