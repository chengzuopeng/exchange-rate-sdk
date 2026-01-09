import { parseCurrenciesCSV, getBuiltInCurrencies } from '../src/currencies';

describe('currencies', () => {
  describe('parseCurrenciesCSV', () => {
    it('should parse valid CSV correctly', () => {
      const csv = `code,name,name_cn,country,country_cn
USD,United States Dollar,美元,United States,美国
CNY,Chinese Renminbi,人民币,China,中国`;

      const result = parseCurrenciesCSV(csv);

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        code: 'USD',
        name: 'United States Dollar',
        name_cn: '美元',
        country: 'United States',
        country_cn: '美国',
      });
      expect(result[1]).toEqual({
        code: 'CNY',
        name: 'Chinese Renminbi',
        name_cn: '人民币',
        country: 'China',
        country_cn: '中国',
      });
    });

    it('should handle empty lines', () => {
      const csv = `code,name,name_cn,country,country_cn
USD,United States Dollar,美元,United States,美国

CNY,Chinese Renminbi,人民币,China,中国
`;

      const result = parseCurrenciesCSV(csv);
      expect(result).toHaveLength(2);
    });

    it('should handle Windows line endings', () => {
      const csv = `code,name,name_cn,country,country_cn\r\nUSD,United States Dollar,美元,United States,美国\r\n`;

      const result = parseCurrenciesCSV(csv);
      expect(result).toHaveLength(1);
      expect(result[0].code).toBe('USD');
    });

    it('should skip header line', () => {
      const csv = `CODE,name,name_cn,country,country_cn
USD,United States Dollar,美元,United States,美国`;

      const result = parseCurrenciesCSV(csv);
      expect(result).toHaveLength(1);
    });

    it('should skip lines with insufficient columns', () => {
      const csv = `code,name,name_cn,country,country_cn
USD,United States Dollar,美元,United States,美国
INVALID,Only Two
CNY,Chinese Renminbi,人民币,China,中国`;

      const result = parseCurrenciesCSV(csv);
      expect(result).toHaveLength(2);
    });
  });

  describe('getBuiltInCurrencies', () => {
    it('should return built-in currencies', () => {
      const currencies = getBuiltInCurrencies();

      expect(Array.isArray(currencies)).toBe(true);
      expect(currencies.length).toBeGreaterThan(0);
      
      // Check structure
      const usd = currencies.find((c) => c.code === 'USD');
      expect(usd).toBeDefined();
      expect(usd!.name).toBe('United States Dollar');
      expect(usd!.name_cn).toBe('美元');
    });
  });
});
