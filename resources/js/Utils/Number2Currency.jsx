import General from './General';
import { getActiveCurrency, getCurrencySymbol } from './PriceHelper';

const Number2Currency = (number, currency = 'en-US') => {
  return (Number(number) || 0)
    .toLocaleString(currency, {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2
    })
}

export const CurrencySymbol = (customCurrency = null) => {
  return getCurrencySymbol(customCurrency);
}

export default Number2Currency