import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import { formatBasisPoints } from '../../../shared/format/percent';
import { type PriceAdjustment } from '../data-access/pricing.models';

/** Small badges that explain why a price moved ("Early bird -20%", "High demand +10%"). */
@Component({
  selector: 'es-price-adjustments',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container *transloco="let t">
      @if (adjustments().length) {
        <ul class="flex flex-wrap justify-end gap-1" data-testid="price-adjustments">
          @for (a of adjustments(); track a.code) {
            <li
              class="rounded-full px-2 py-0.5 text-xs font-medium"
              [class]="
                a.basisPoints < 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
              "
            >
              {{
                t('pricing.adjustment.' + a.code, {
                  percent: percent(a.basisPoints),
                })
              }}
            </li>
          }
        </ul>
      }
    </ng-container>
  `,
})
export class PriceAdjustments {
  readonly adjustments = input.required<readonly PriceAdjustment[]>();

  private readonly language = inject(LanguageService);

  protected percent(basisPoints: number): string {
    return formatBasisPoints(basisPoints, this.language.current());
  }
}
