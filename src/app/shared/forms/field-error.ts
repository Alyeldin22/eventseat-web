import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { type ValidationMessage } from './validation-messages';

/** Accessible inline error: referenced by the input's aria-describedby. */
@Component({
  selector: 'es-field-error',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (message(); as m) {
      <p *transloco="let t" [id]="errorId()" class="mt-1 text-sm text-rose-600">
        {{ t(m.key, m.params) }}
      </p>
    }
  `,
})
export class FieldError {
  readonly errorId = input.required<string>();
  readonly message = input<ValidationMessage | null>(null);
}
