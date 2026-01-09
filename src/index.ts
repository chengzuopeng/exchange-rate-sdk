// 主入口文件
export { ExchangeRateSDK } from './client';
export { default } from './client';
export { createError, isSDKError } from './error';
export type {
  ExchangeRateSDKOptions,
  Currency,
  RatesResponse,
  ConvertResult,
  CacheEntry,
  ErrorCode,
  SDKError,
} from './types';
