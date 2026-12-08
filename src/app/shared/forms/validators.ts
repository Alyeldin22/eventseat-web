import { type AbstractControl, type ValidationErrors, type ValidatorFn } from '@angular/forms';

/** Mirrors the API password policy: at least one letter and one digit (any script). */
export const passwordStrength: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const value: unknown = control.value;
  if (typeof value !== 'string' || value.length === 0) {
    return null; // `required` reports empty values
  }
  return /\p{L}/u.test(value) && /\p{N}/u.test(value) ? null : { passwordStrength: true };
};

/** Group validator: `confirmKey` must equal `key`. Sets the error on the confirm control. */
export function matchFields(key: string, confirmKey: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const confirm = group.get(confirmKey);
    const mismatch = group.get(key)?.value !== confirm?.value;
    if (!confirm) {
      return null;
    }
    const others: ValidationErrors = { ...(confirm.errors ?? {}) };
    delete others['passwordMismatch'];
    if (mismatch && confirm.value) {
      confirm.setErrors({ ...others, passwordMismatch: true });
    } else if (confirm.hasError('passwordMismatch')) {
      confirm.setErrors(Object.keys(others).length > 0 ? others : null);
    }
    return null;
  };
}
