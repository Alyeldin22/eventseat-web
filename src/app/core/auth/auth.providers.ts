import {
  type EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import { AuthStore } from './auth.store';

/**
 * Starts the silent session restore at bootstrap without blocking the first
 * paint; guards wait for it through AuthStore.whenResolved().
 */
export function provideAuth(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideAppInitializer(() => {
      inject(AuthStore).restoreSession().subscribe();
    }),
  ]);
}
