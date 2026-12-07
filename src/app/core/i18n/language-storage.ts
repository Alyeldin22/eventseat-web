import { InjectionToken } from '@angular/core';

/** Minimal key-value storage so the language preference is testable. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const memoryStorage = (): KeyValueStorage => {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
  };
};

/** localStorage when available (it throws in some privacy modes), memory otherwise. */
export const LANGUAGE_STORAGE = new InjectionToken<KeyValueStorage>('LANGUAGE_STORAGE', {
  providedIn: 'root',
  factory: () => {
    try {
      const probe = '__es_probe__';
      localStorage.setItem(probe, probe);
      localStorage.removeItem(probe);
      return localStorage;
    } catch {
      return memoryStorage();
    }
  },
});
