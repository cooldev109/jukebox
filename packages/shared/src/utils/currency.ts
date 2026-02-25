/**
 * Format cents to BRL currency string.
 * @param cents Amount in cents
 * @param locale Locale for number formatting (default: 'pt-BR')
 * @example formatBRL(1500) => "R$ 15,00"
 * @example formatBRL(1500, 'en-US') => "R$15.00"
 */
export function formatBRL(cents: number, locale: string = 'pt-BR'): string {
  const value = cents / 100;
  return value.toLocaleString(locale, {
    style: 'currency',
    currency: 'BRL',
  });
}

/**
 * Convert reais to cents.
 * @example reaisToCents(15.50) => 1550
 */
export function reaisToCents(reais: number): number {
  return Math.round(reais * 100);
}

/**
 * Convert cents to reais.
 * @example centsToReais(1550) => 15.50
 */
export function centsToReais(cents: number): number {
  return cents / 100;
}
