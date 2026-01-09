import type { Currency } from './types';
import { currencyList } from './currency-list';

/**
 * 解析 CSV 字符串为货币列表
 */
export function parseCurrenciesCSV(csvText: string): Currency[] {
  const lines = csvText.split(/\r?\n/);
  const currencies: Currency[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    // 跳过标题行
    if (i === 0 && line.toLowerCase().startsWith('code,')) continue;

    const parts = line.split(',');
    if (parts.length >= 5) {
      currencies.push({
        code: parts[0].trim(),
        name: parts[1].trim(),
        name_cn: parts[2].trim(),
        country: parts[3].trim(),
        country_cn: parts[4].trim(),
      });
    }
  }

  return currencies;
}

/**
 * 获取内置货币列表
 */
export function getBuiltInCurrencies(): Currency[] {
  return parseCurrenciesCSV(currencyList);
}
