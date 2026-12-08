import { FormControl, FormGroup, Validators } from '@angular/forms';
import { firstValidationMessage } from './validation-messages';
import { matchFields, passwordStrength } from './validators';

describe('form validators', () => {
  describe('passwordStrength', () => {
    it('requires a letter and a digit in any script', () => {
      const check = (value: string) => passwordStrength(new FormControl(value));

      expect(check('Passw0rd')).toBeNull();
      expect(check('كلمةسر١٢٣')).toBeNull();
      expect(check('password')).toEqual({ passwordStrength: true });
      expect(check('12345678')).toEqual({ passwordStrength: true });
      expect(check('')).toBeNull();
    });
  });

  describe('matchFields', () => {
    const build = () =>
      new FormGroup(
        {
          password: new FormControl('Passw0rd'),
          confirm: new FormControl('', Validators.required),
        },
        { validators: matchFields('password', 'confirm') },
      );

    it('flags a mismatch on the confirm control', () => {
      const form = build();
      form.controls.confirm.setValue('other');

      expect(form.controls.confirm.hasError('passwordMismatch')).toBeTrue();
    });

    it('clears the mismatch once the values agree', () => {
      const form = build();
      form.controls.confirm.setValue('other');
      form.controls.confirm.setValue('Passw0rd');

      expect(form.controls.confirm.errors).toBeNull();
      expect(form.valid).toBeTrue();
    });
  });

  describe('firstValidationMessage', () => {
    it('maps errors to translation keys in priority order', () => {
      expect(firstValidationMessage(null)).toBeNull();
      expect(firstValidationMessage({ required: true, email: true })?.key).toBe(
        'auth.validation.required',
      );
      expect(firstValidationMessage({ minlength: { requiredLength: 8, actualLength: 3 } })).toEqual(
        {
          key: 'auth.validation.minLength',
          params: { min: 8 },
        },
      );
      expect(firstValidationMessage({ passwordMismatch: true })?.key).toBe(
        'auth.validation.passwordMismatch',
      );
    });
  });
});
