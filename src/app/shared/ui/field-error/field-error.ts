import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { type ValidationErrors } from '@angular/forms';
import { TranslocoDirective } from '@jsverse/transloco';

interface Message {
  key: string;
  params?: Record<string, unknown>;
}

/** Order matters: the first matching error is the one shown. */
function toMessage(errors: ValidationErrors): Message | null {
  if (errors['required']) return { key: 'validation.required' };
  if (errors['email']) return { key: 'validation.email' };
  const min = errors['minlength'] as { requiredLength: number } | undefined;
  if (min) return { key: 'validation.minLength', params: { min: min.requiredLength } };
  const max = errors['maxlength'] as { requiredLength: number } | undefined;
  if (max) return { key: 'validation.maxLength', params: { max: max.requiredLength } };
  if (errors['passwordLetter']) return { key: 'validation.passwordLetter' };
  if (errors['passwordDigit']) return { key: 'validation.passwordDigit' };
  if (typeof errors['server'] === 'string') return { key: errors['server'] };
  return null;
}

/**
 * Shows the first validation error of a form control, translated. The parent
 * passes `errors` and `show` (usually `touched`), and links the input to `id`
 * with `aria-describedby`.
 */
@Component({
  selector: 'es-field-error',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (message(); as m) {
      <p *transloco="let t" [id]="id()" class="mt-1 text-sm text-rose-600" role="alert">
        {{ t(m.key, m.params) }}
      </p>
    }
  `,
})
export class FieldError {
  readonly id = input.required<string>();
  readonly errors = input<ValidationErrors | null>(null);
  readonly show = input(false);

  protected readonly message = computed(() => {
    const errors = this.errors();
    return this.show() && errors ? toMessage(errors) : null;
  });
}
