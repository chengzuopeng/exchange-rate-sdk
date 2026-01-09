import { jest } from '@jest/globals';
import { ExchangeRateClient } from '../src/client';
import { isSDKError } from '../src/error';

// Mock fetch globally - use any to simplify mock typing
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mockFetch = jest.fn<() => Promise<any>>();
global.fetch = mockFetch as unknown as typeof fetch;

describe('ExchangeRateClient', () => {
  let client: ExchangeRateClient;

  beforeEach(() => {
    client = new ExchangeRateClient({
      cacheTTL: 60000,
      timeout: 5000,
      maxRetries: 1,
      retryDelay: 100,
    });
    mockFetch.mockReset();
    client.clearCache();
  });

  describe('constructor', () => {
    it('should create instance with default options', () => {
      const defaultClient = new ExchangeRateClient();
      expect(defaultClient).toBeInstanceOf(ExchangeRateClient);
    });

    it('should accept custom options', () => {
      const customClient = new ExchangeRateClient({
        cacheTTL: 3600000,
        timeout: 15000,
        baseUrl: 'https://custom-api.com',
        maxRetries: 5,
        retryDelay: 2000,
      });
      expect(customClient).toBeInstanceOf(ExchangeRateClient);
    });
  });

  describe('getCurrencies', () => {
    it('should return list of currencies', () => {
      const currencies = client.getCurrencies();

      expect(Array.isArray(currencies)).toBe(true);
      expect(currencies.length).toBeGreaterThan(0);

      const usd = currencies.find((c) => c.code === 'USD');
      expect(usd).toBeDefined();
    });

    it('should return a copy of currencies array', () => {
      const currencies1 = client.getCurrencies();
      const currencies2 = client.getCurrencies();

      expect(currencies1).not.toBe(currencies2);
      expect(currencies1).toEqual(currencies2);
    });
  });

  describe('getCurrency', () => {
    it('should return currency info for valid code', () => {
      const usd = client.getCurrency('USD');

      expect(usd).toBeDefined();
      expect(usd!.code).toBe('USD');
      expect(usd!.name).toBe('United States Dollar');
      expect(usd!.name_cn).toBe('美元');
    });

    it('should be case-insensitive', () => {
      const usd1 = client.getCurrency('usd');
      const usd2 = client.getCurrency('USD');
      const usd3 = client.getCurrency('Usd');

      expect(usd1).toEqual(usd2);
      expect(usd2).toEqual(usd3);
    });

    it('should throw error for invalid currency code', () => {
      expect(() => client.getCurrency('INVALID')).toThrow();

      try {
        client.getCurrency('XYZ');
      } catch (error) {
        expect(isSDKError(error)).toBe(true);
        if (isSDKError(error)) {
          expect(error.code).toBe('INVALID_CURRENCY_CODE');
        }
      }
    });
  });

  describe('searchCurrency', () => {
    it('should search by currency code', () => {
      const results = client.searchCurrency('USD');
      expect(results.length).toBeGreaterThan(0);
      expect(results.some((c) => c.code === 'USD')).toBe(true);
    });

    it('should search by English name', () => {
      const results = client.searchCurrency('Dollar');
      expect(results.length).toBeGreaterThan(0);
    });

    it('should search by Chinese name', () => {
      const results = client.searchCurrency('人民币');
      expect(results.length).toBeGreaterThan(0);
      expect(results.some((c) => c.code === 'CNY')).toBe(true);
    });

    it('should search by country name', () => {
      const results = client.searchCurrency('United States');
      expect(results.length).toBeGreaterThan(0);
    });

    it('should search by Chinese country name', () => {
      const results = client.searchCurrency('中国');
      expect(results.length).toBeGreaterThan(0);
    });

    it('should be case-insensitive for English search', () => {
      const results1 = client.searchCurrency('dollar');
      const results2 = client.searchCurrency('DOLLAR');
      expect(results1).toEqual(results2);
    });

    it('should return empty array for no matches', () => {
      const results = client.searchCurrency('ZZZZZZZ');
      expect(results).toEqual([]);
    });
  });

  describe('getRates', () => {
    it('should fetch rates from API', async () => {
      const mockResponse = {
        base: 'USD',
        date: '2024-01-01',
        rates: { CNY: 7.25, EUR: 0.92 },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await client.getRates('USD');

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should use cached rates on subsequent calls', async () => {
      const mockResponse = {
        base: 'USD',
        date: '2024-01-01',
        rates: { CNY: 7.25 },
      };

      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockResponse),
      });

      await client.getRates('USD');
      await client.getRates('USD');
      await client.getRates('USD');

      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should throw error for invalid currency code', async () => {
      await expect(client.getRates('INVALID')).rejects.toThrow();
    });

    it('should be case-insensitive', async () => {
      const mockResponse = {
        base: 'USD',
        date: '2024-01-01',
        rates: { CNY: 7.25 },
      };

      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockResponse),
      });

      await client.getRates('usd');
      await client.getRates('USD');

      expect(mockFetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('getRate', () => {
    it('should return exchange rate between two currencies', async () => {
      const mockResponse = {
        base: 'USD',
        date: '2024-01-01',
        rates: { CNY: 7.25, EUR: 0.92 },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockResponse),
      });

      const rate = await client.getRate('USD', 'CNY');
      expect(rate).toBe(7.25);
    });

    it('should return 1 for same currency', async () => {
      const rate = await client.getRate('USD', 'USD');
      expect(rate).toBe(1);
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('should throw error for invalid from currency', async () => {
      await expect(client.getRate('INVALID', 'USD')).rejects.toThrow();
    });

    it('should throw error for invalid to currency', async () => {
      await expect(client.getRate('USD', 'INVALID')).rejects.toThrow();
    });
  });

  describe('convert', () => {
    it('should convert amount between currencies', async () => {
      const mockResponse = {
        base: 'USD',
        date: '2024-01-01',
        rates: { CNY: 7.25 },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await client.convert(100, 'USD', 'CNY');

      expect(result).toEqual({
        amount: 725,
        from: 'USD',
        to: 'CNY',
        rate: 7.25,
      });
    });

    it('should handle decimal amounts', async () => {
      const mockResponse = {
        base: 'USD',
        date: '2024-01-01',
        rates: { EUR: 0.92 },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await client.convert(50.5, 'USD', 'EUR');

      expect(result.from).toBe('USD');
      expect(result.to).toBe('EUR');
      expect(result.rate).toBe(0.92);
      expect(result.amount).toBeCloseTo(46.46);
    });
  });

  describe('clearCache', () => {
    it('should clear cached rates', async () => {
      const mockResponse = {
        base: 'USD',
        date: '2024-01-01',
        rates: { CNY: 7.25 },
      };

      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockResponse),
      });

      await client.getRates('USD');
      expect(mockFetch).toHaveBeenCalledTimes(1);

      client.clearCache();

      await client.getRates('USD');
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });
  });

  describe('error handling', () => {
    it('should throw API_ERROR for non-200 responses', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 404,
      });

      await expect(client.getRates('USD')).rejects.toThrow();
    });

    it('should throw NETWORK_ERROR for fetch failures', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      await expect(client.getRates('USD')).rejects.toThrow();
    });

    it('should throw API_ERROR for invalid response format', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ invalid: 'response' }),
      });

      await expect(client.getRates('USD')).rejects.toThrow();
    });
  });

  describe('retry mechanism', () => {
    it('should retry on 500 errors', async () => {
      const mockResponse = {
        base: 'USD',
        date: '2024-01-01',
        rates: { CNY: 7.25 },
      };

      mockFetch
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: () => Promise.resolve(mockResponse),
        });

      const result = await client.getRates('USD');
      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should retry on 429 errors', async () => {
      const mockResponse = {
        base: 'USD',
        date: '2024-01-01',
        rates: { CNY: 7.25 },
      };

      mockFetch
        .mockResolvedValueOnce({
          ok: false,
          status: 429,
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: () => Promise.resolve(mockResponse),
        });

      const result = await client.getRates('USD');
      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });
  });
});
