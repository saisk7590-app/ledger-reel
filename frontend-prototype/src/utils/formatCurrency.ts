const SYMBOLS: Record<string, string> = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };

export function formatCurrency(value: number, currency: string = 'INR'): string {
  const symbol = SYMBOLS[currency] ?? currency;
  return `${symbol}${value.toLocaleString('en-IN')}`;
}
