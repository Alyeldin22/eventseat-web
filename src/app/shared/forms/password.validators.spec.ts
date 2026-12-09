import { FormControl } from '@angular/forms';
import { passwordStrength, passwordValidators } from './password.validators';

describe('password validators', () => {
  const errorsFor = (value: string) => new FormControl(value, passwordValidators).errors;

  it('accepts a password with a letter and a digit', () => {
    expect(errorsFor('Secret123')).toBeNull();
  });

  it('accepts non-Latin letters', () => {
    expect(errorsFor('كلمةسر2026')).toBeNull();
  });

  it('reports missing letters and digits separately', () => {
    expect(passwordStrength(new FormControl('12345678', { nonNullable: true }))).toEqual({
      passwordLetter: true,
    });
    expect(passwordStrength(new FormControl('abcdefgh', { nonNullable: true }))).toEqual({
      passwordDigit: true,
    });
  });

  it('enforces the minimum length', () => {
    expect(errorsFor('a1')).toEqual(jasmine.objectContaining({ minlength: jasmine.anything() }));
  });

  it('leaves empty values to the required validator', () => {
    expect(errorsFor('')).toEqual({ required: true });
  });
});
