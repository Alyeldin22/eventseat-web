import { localeFor } from './locale';

/** A share (0..1) as a percentage in the UI language: 0.62 → "62%" / "٦٢٪". */
export function formatShare(share: number, language: string): string {
  return new Intl.NumberFormat(localeFor(language), {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(share);
}

/** A price change in basis points with its sign: 1500 → "+15%", -2000 → "-20%". */
export function formatBasisPoints(basisPoints: number, language: string): string {
  return new Intl.NumberFormat(localeFor(language), {
    style: 'percent',
    maximumFractionDigits: 2,
    signDisplay: 'exceptZero',
  }).format(basisPoints / 10_000);
}
