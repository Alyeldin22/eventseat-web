import { Pipe, type PipeTransform } from '@angular/core';
import { formatMoney } from '../format/money';

/**
 * `{{ event.priceFrom | money: event.pricing.currency : language.current() }}`.
 * Pure: the language is an argument, so switching language re-renders it.
 */
@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform(amountMinor: number | null | undefined, currency: string, language: string): string {
    return amountMinor === null || amountMinor === undefined
      ? ''
      : formatMoney(amountMinor, currency, language);
  }
}
