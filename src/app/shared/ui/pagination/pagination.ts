import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

/**
 * Previous / next pager. Uses logical "previous/next" wording rather than
 * arrows, so it reads correctly in both directions; the chevrons flip in RTL.
 */
@Component({
  selector: 'es-pagination',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (totalPages() > 1) {
      <nav
        *transloco="let t"
        [attr.aria-label]="t('pagination.label')"
        class="flex items-center justify-between gap-4 text-sm"
      >
        <button
          type="button"
          class="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          [disabled]="!hasPrevious()"
          data-testid="page-previous"
          (click)="pageChange.emit(page() - 1)"
        >
          <span aria-hidden="true" class="inline-block rtl:rotate-180">‹</span>
          {{ t('pagination.previous') }}
        </button>
        <p aria-live="polite" data-testid="page-status">
          {{ t('pagination.status', { page: page(), total: totalPages() }) }}
        </p>
        <button
          type="button"
          class="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          [disabled]="!hasNext()"
          data-testid="page-next"
          (click)="pageChange.emit(page() + 1)"
        >
          {{ t('pagination.next') }}
          <span aria-hidden="true" class="inline-block rtl:rotate-180">›</span>
        </button>
      </nav>
    }
  `,
})
export class Pagination {
  readonly page = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly pageChange = output<number>();

  protected readonly hasPrevious = computed(() => this.page() > 1);
  protected readonly hasNext = computed(() => this.page() < this.totalPages());
}
