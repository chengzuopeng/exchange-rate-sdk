import type {
  ExchangeRateSDKOptions,
  Currency,
  RatesResponse,
  ConvertResult,
} from './types';
import { CacheManager } from './cache';
import { getBuiltInCurrencies } from './currencies';
import { createError } from './error';
import { requestWithRetry } from './request';

/** 默认缓存时间：24 小时 */
const DEFAULT_CACHE_TTL = 24 * 60 * 60 * 1000;
/** 默认请求超时：10 秒 */
const DEFAULT_TIMEOUT = 10000;
/** API 基础 URL */
const API_BASE_URL = 'https://api.exchangerate-api.com/v4/latest';
/** 默认最大重试次数 */
const DEFAULT_MAX_RETRIES = 3;
/** 默认重试延迟基数 */
const DEFAULT_RETRY_DELAY = 1000;

/**
 * 汇率查询 SDK 核心类
 */
export class ExchangeRateSDK {
  private cacheTTL: number;
  private timeout: number;
  private maxRetries: number;
  private retryDelay: number;
  private cache: CacheManager;
  private currencies: Currency[];
  private currencyCodeSet: Set<string>;

  constructor(options: ExchangeRateSDKOptions = {}) {
    this.cacheTTL = options.cacheTTL ?? DEFAULT_CACHE_TTL;
    this.timeout = options.timeout ?? DEFAULT_TIMEOUT;
    this.maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
    this.retryDelay = options.retryDelay ?? DEFAULT_RETRY_DELAY;

    // 初始化缓存
    this.cache = new CacheManager(this.cacheTTL);

    // 初始化时解析货币列表并存入内存
    this.currencies = getBuiltInCurrencies();
    this.currencyCodeSet = new Set(this.currencies.map((c) => c.code));
  }

  /**
   * 验证货币代码是否有效
   */
  private validateCurrencyCode(code: string): void {
    const upperCode = code.toUpperCase();
    if (!this.currencyCodeSet.has(upperCode)) {
      throw createError(
        'INVALID_CURRENCY_CODE',
        `Invalid currency code: ${code}. The currency code is not in the supported list.`,
        { code }
      );
    }
  }

  /**
   * 获取指定基准货币的所有汇率
   */
  async getRates(base: string): Promise<RatesResponse> {
    const upperBase = base.toUpperCase();
    this.validateCurrencyCode(upperBase);

    // 尝试从缓存获取
    const cacheKey = `rates_${upperBase}`;
    const cached = this.cache.get<RatesResponse>(cacheKey);
    if (cached) {
      return cached;
    }

    // 发起请求
    const url = `${API_BASE_URL}/${encodeURIComponent(upperBase)}`;
    const data = await requestWithRetry<RatesResponse>(url, {
      timeout: this.timeout,
      maxRetries: this.maxRetries,
      retryDelay: this.retryDelay,
    });

    // 验证响应
    if (!data || !data.rates || data.base !== upperBase) {
      throw createError(
        'API_ERROR',
        'Invalid API response format',
        { response: data }
      );
    }

    // 提取并精简需要返回和缓存的数据，去除 API 响应中的无关字段（如 provider, terms 等）
    const ratesResponse: RatesResponse = {
      base: data.base,
      date: data.date,
      rates: data.rates,
    };

    // 缓存精简后的结果
    this.cache.set(cacheKey, ratesResponse);

    return ratesResponse;
  }

  /**
   * 获取两种货币间的汇率
   */
  async getRate(from: string, to: string): Promise<number> {
    const upperFrom = from.toUpperCase();
    const upperTo = to.toUpperCase();

    this.validateCurrencyCode(upperFrom);
    this.validateCurrencyCode(upperTo);

    // 如果相同货币，直接返回 1
    if (upperFrom === upperTo) {
      return 1;
    }

    const rates = await this.getRates(upperFrom);
    const rate = rates.rates[upperTo];

    if (rate === undefined) {
      throw createError(
        'API_ERROR',
        `Exchange rate not found for ${upperFrom} to ${upperTo}`,
        { from: upperFrom, to: upperTo }
      );
    }

    return rate;
  }

  /**
   * 货币转换
   */
  async convert(
    amount: number,
    from: string,
    to: string
  ): Promise<ConvertResult> {
    const rate = await this.getRate(from, to);
    const convertedAmount = amount * rate;

    return {
      amount: convertedAmount,
      from: from.toUpperCase(),
      to: to.toUpperCase(),
      rate,
    };
  }

  /**
   * 获取单个货币信息（离线可用）
   */
  getCurrency(code: string): Currency | undefined {
    const upperCode = code.toUpperCase();
    this.validateCurrencyCode(upperCode);
    return this.currencies.find((c) => c.code === upperCode);
  }

  /**
   * 获取所有货币列表（离线可用）
   */
  getCurrencies(): Currency[] {
    return [...this.currencies];
  }

  /**
   * 搜索货币（支持中英文，离线可用）
   */
  searchCurrency(keyword: string): Currency[] {
    const lowerKeyword = keyword.toLowerCase();
    return this.currencies.filter(
      (c) =>
        c.code.toLowerCase().includes(lowerKeyword) ||
        c.name.toLowerCase().includes(lowerKeyword) ||
        c.name_cn.includes(keyword) ||
        c.country.toLowerCase().includes(lowerKeyword) ||
        c.country_cn.includes(keyword)
    );
  }

  /**
   * 清空缓存
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * 更新缓存 TTL
   */
  setCacheTTL(ttl: number): void {
    this.cacheTTL = ttl;
    this.cache.setTTL(ttl);
  }
}

export default ExchangeRateSDK;
