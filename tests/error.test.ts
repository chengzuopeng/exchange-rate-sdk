import { createError, isSDKError } from '../src/error';

describe('error', () => {
  describe('createError', () => {
    it('should create error with code and message', () => {
      const error = createError('INVALID_CURRENCY_CODE', 'Invalid currency');

      expect(error).toBeInstanceOf(Error);
      expect(error.code).toBe('INVALID_CURRENCY_CODE');
      expect(error.message).toBe('Invalid currency');
      expect(error.name).toBe('ExchangeRateSDKError');
    });

    it('should include details when provided', () => {
      const details = { currency: 'XYZ' };
      const error = createError('INVALID_CURRENCY_CODE', 'Invalid', details);

      expect(error.details).toEqual(details);
    });

    it('should not include details when not provided', () => {
      const error = createError('NETWORK_ERROR', 'Network failed');

      expect(error.details).toBeUndefined();
    });
  });

  describe('isSDKError', () => {
    it('should return true for SDK errors', () => {
      const error = createError('API_ERROR', 'API failed');
      expect(isSDKError(error)).toBe(true);
    });

    it('should return false for regular errors', () => {
      const error = new Error('Regular error');
      expect(isSDKError(error)).toBe(false);
    });

    it('should return false for non-error values', () => {
      expect(isSDKError(null)).toBe(false);
      expect(isSDKError(undefined)).toBe(false);
      expect(isSDKError('string')).toBe(false);
      expect(isSDKError(123)).toBe(false);
      expect(isSDKError({})).toBe(false);
    });
  });
});
