/**
 * SDK 配置选项
 */
export interface ExchangeRateClientOptions {
  /** 缓存过期时间（毫秒），默认 24 小时 */
  cacheTTL?: number;
  /** 请求超时时间（毫秒），默认 10 秒 */
  timeout?: number;
  /** API 基础 URL */
  baseUrl?: string;
  /** 最大重试次数，默认 3 */
  maxRetries?: number;
  /** 重试延迟基数（毫秒），默认 1000 */
  retryDelay?: number;
}

/**
 * 货币信息
 */
export interface Currency {
  /** 货币代码 e.g. 'USD' */
  code: string;
  /** 英文名称 */
  name: string;
  /** 中文名称 */
  name_cn: string;
  /** 国家/地区英文名 */
  country: string;
  /** 国家/地区中文名 */
  country_cn: string;
}

/**
 * 汇率响应
 */
export interface RatesResponse {
  /** 基准货币 */
  base: string;
  /** 汇率日期 */
  date: string;
  /** 汇率映射 */
  rates: Record<string, number>;
}

/**
 * 货币转换结果
 */
export interface ConvertResult {
  /** 转换后金额 */
  amount: number;
  /** 源货币 */
  from: string;
  /** 目标货币 */
  to: string;
  /** 使用的汇率 */
  rate: number;
}

/**
 * 缓存数据结构
 */
export interface CacheEntry<T> {
  /** 缓存数据 */
  data: T;
  /** 过期时间戳 */
  expiresAt: number;
}

/**
 * SDK 错误类型
 */
export type ErrorCode =
  | 'INVALID_CURRENCY_CODE'
  | 'NETWORK_ERROR'
  | 'TIMEOUT_ERROR'
  | 'API_ERROR'
  | 'PARSE_ERROR'
  | 'UNKNOWN_ERROR';

/**
 * SDK 错误响应
 */
export interface SDKError extends Error {
  code: ErrorCode;
  details?: unknown;
}
