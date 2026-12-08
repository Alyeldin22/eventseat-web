import { type ValidationErrors } from '@angular/forms';

export interface ValidationMessage {
  key: string;
  params?: Record<string, unknown>;
}

/**
 * Turns Angular validation errors into translation keys, in priority order,
 * so templates never contain error-specific logic.
 */
export function firstValidationMessage(errors: ValidationErrors | null): ValidationMessage | null {
  if (!errors) {
    return null;
  }
  if (errors['required']) return { key: 'auth.validation.required' };
  if (errors['email']) return { key: 'auth.validation.email' };
  const minLength = errors['minlength'] as { requiredLength: number } | undefined;
  if (minLength)
    return { key: 'auth.validation.minLength', params: { min: minLength.requiredLength } };
  const maxLength = errors['maxlength'] as { requiredLength: number } | undefined;
  if (maxLength)
    return { key: 'auth.validation.maxLength', params: { max: maxLength.requiredLength } };
  if (errors['passwordStrength']) return { key: 'auth.validation.passwordStrength' };
  if (errors['passwordMismatch']) return { key: 'auth.validation.passwordMismatch' };
  return null;
}
