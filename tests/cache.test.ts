import { CacheManager } from '../src/cache';

describe('CacheManager', () => {
  let cache: CacheManager;

  beforeEach(() => {
    cache = new CacheManager(1000); // 1 second TTL
  });

  afterEach(() => {
    cache.clear();
  });

  describe('get/set', () => {
    it('should store and retrieve values', () => {
      cache.set('test-key', { value: 123 });
      const result = cache.get<{ value: number }>('test-key');

      expect(result).toEqual({ value: 123 });
    });

    it('should return null for non-existent keys', () => {
      const result = cache.get('non-existent');
      expect(result).toBeNull();
    });

    it('should store different data types', () => {
      cache.set('string', 'hello');
      cache.set('number', 42);
      cache.set('array', [1, 2, 3]);
      cache.set('object', { a: 1, b: 2 });

      expect(cache.get('string')).toBe('hello');
      expect(cache.get('number')).toBe(42);
      expect(cache.get('array')).toEqual([1, 2, 3]);
      expect(cache.get('object')).toEqual({ a: 1, b: 2 });
    });
  });

  describe('expiration', () => {
    it('should return null for expired entries', async () => {
      cache = new CacheManager(50); // 50ms TTL
      cache.set('short-lived', 'value');

      // Should be available immediately
      expect(cache.get('short-lived')).toBe('value');

      // Wait for expiration
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Should be expired now
      expect(cache.get('short-lived')).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete specific keys', () => {
      cache.set('key1', 'value1');
      cache.set('key2', 'value2');

      cache.delete('key1');

      expect(cache.get('key1')).toBeNull();
      expect(cache.get('key2')).toBe('value2');
    });
  });

  describe('clear', () => {
    it('should clear all cached values', () => {
      cache.set('key1', 'value1');
      cache.set('key2', 'value2');

      cache.clear();

      expect(cache.get('key1')).toBeNull();
      expect(cache.get('key2')).toBeNull();
    });
  });

  describe('setTTL', () => {
    it('should update TTL for new entries', async () => {
      cache.setTTL(50); // 50ms
      cache.set('short', 'value');

      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(cache.get('short')).toBeNull();
    });
  });
});
