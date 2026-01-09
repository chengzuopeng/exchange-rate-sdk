import type { CacheEntry } from './types';

const CACHE_PREFIX = 'exchange_rate_sdk_';

/**
 * 检测是否为浏览器环境
 */
function isBrowser(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.localStorage !== 'undefined'
  );
}

/**
 * 缓存管理器
 * 浏览器环境使用 localStorage + 内存双层缓存
 * Node.js 环境使用内存缓存
 */
export class CacheManager {
  private memoryCache: Map<string, CacheEntry<unknown>> = new Map();
  private ttl: number;

  constructor(ttl: number) {
    this.ttl = ttl;
  }

  /**
   * 获取缓存
   */
  get<T>(key: string): T | null {
    const fullKey = CACHE_PREFIX + key;

    // 先尝试从内存获取
    const memEntry = this.memoryCache.get(fullKey) as CacheEntry<T> | undefined;
    if (memEntry) {
      if (Date.now() < memEntry.expiresAt) {
        return memEntry.data;
      }
      // 过期则删除
      this.memoryCache.delete(fullKey);
    }

    // 浏览器环境尝试从 localStorage 获取
    if (isBrowser()) {
      try {
        const stored = localStorage.getItem(fullKey);
        if (stored) {
          const entry: CacheEntry<T> = JSON.parse(stored);
          if (Date.now() < entry.expiresAt) {
            // 回填内存缓存
            this.memoryCache.set(fullKey, entry);
            return entry.data;
          }
          // 过期则删除
          localStorage.removeItem(fullKey);
        }
      } catch {
        // localStorage 可能不可用或解析失败
      }
    }

    return null;
  }

  /**
   * 设置缓存
   */
  set<T>(key: string, data: T): void {
    const fullKey = CACHE_PREFIX + key;
    const entry: CacheEntry<T> = {
      data,
      expiresAt: Date.now() + this.ttl,
    };

    // 写入内存缓存
    this.memoryCache.set(fullKey, entry);

    // 浏览器环境同时写入 localStorage
    if (isBrowser()) {
      try {
        localStorage.setItem(fullKey, JSON.stringify(entry));
      } catch {
        // localStorage 可能已满或不可用
      }
    }
  }

  /**
   * 删除指定缓存
   */
  delete(key: string): void {
    const fullKey = CACHE_PREFIX + key;
    this.memoryCache.delete(fullKey);

    if (isBrowser()) {
      try {
        localStorage.removeItem(fullKey);
      } catch {
        // 忽略
      }
    }
  }

  /**
   * 清空所有缓存
   */
  clear(): void {
    this.memoryCache.clear();

    if (isBrowser()) {
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith(CACHE_PREFIX)) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach((key) => localStorage.removeItem(key));
      } catch {
        // 忽略
      }
    }
  }

  /**
   * 更新 TTL
   */
  setTTL(ttl: number): void {
    this.ttl = ttl;
  }
}
