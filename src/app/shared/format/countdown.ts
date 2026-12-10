import { localeFor } from './locale';

/**
 * `mm:ss` for a remaining duration, in the language's digits ("09:05",
 * "٠٩:٠٥"). Seconds round up, so "00:00" only shows once time is really up.
 * Durations of an hour or more keep counting minutes ("75:00").
 */
export function formatCountdown(remainingMs: number, language: string): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1_000));
  const two = new Intl.NumberFormat(localeFor(language), {
    minimumIntegerDigits: 2,
    useGrouping: false,
  });
  return `${two.format(Math.floor(totalSeconds / 60))}:${two.format(totalSeconds % 60)}`;
}
