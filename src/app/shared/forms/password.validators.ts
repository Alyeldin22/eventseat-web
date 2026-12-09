import { type AbstractControl, type ValidationErrors, Validators } from '@angular/forms';

/** Mirrors the API's password rule (eventseat-api/src/modules/auth/auth.schemas.ts). */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export function passwordStrength(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value ?? '';
  if (!value) return null;
  const errors: ValidationErrors = {};
  if (!/\p{L}/u.test(value)) errors['passwordLetter'] = true;
  if (!/\d/.test(value)) errors['passwordDigit'] = true;
  return Object.keys(errors).length > 0 ? errors : null;
}

export const passwordValidators = [
  Validators.required,
  Validators.minLength(PASSWORD_MIN_LENGTH),
  Validators.maxLength(PASSWORD_MAX_LENGTH),
  passwordStrength,
];
