import { DOCUMENT } from '@angular/common';
import { inject, InjectionToken } from '@angular/core';

export type ConfirmFn = (message: string) => boolean;

/**
 * Asks the user to confirm a destructive action. Defaults to the browser's
 * native dialog (accessible, translated message); tests provide a stub.
 */
export const CONFIRM = new InjectionToken<ConfirmFn>('CONFIRM', {
  providedIn: 'root',
  factory: () => {
    const view = inject(DOCUMENT).defaultView;
    return (message: string) => view?.confirm(message) ?? false;
  },
});
