import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import {
  allSeats,
  SEAT_COLORS,
  seatBounds,
  seatsByCategory,
  viewBoxFor,
} from '../data-access/seat-map';
import { type LayoutType, type Section } from '../data-access/venue.models';

const STAGE_SPACE = 4;

/**
 * Read-only overview of a venue: one dot per seat, coloured by seat type.
 * The drawing is a physical plan (the stage does not move for Arabic), so the
 * SVG is always laid out left-to-right; the legend follows the page direction.
 * Interactive selection replaces this on the booking screen.
 */
@Component({
  selector: 'es-seat-map-preview',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure *transloco="let t" class="space-y-3">
      <svg
        dir="ltr"
        role="img"
        [attr.aria-label]="
          t('events.details.seatMapLabel', { venue: venueName(), count: seats().length })
        "
        [attr.viewBox]="viewBox()"
        class="h-auto max-h-[28rem] w-full rounded-xl bg-slate-50"
        preserveAspectRatio="xMidYMid meet"
      >
        @if (layoutType() === 'THEATER') {
          <rect
            [attr.x]="bounds().minX"
            [attr.y]="bounds().minY - stageSpace + 0.5"
            [attr.width]="bounds().maxX - bounds().minX"
            height="1.6"
            rx="0.4"
            fill="#cbd5e1"
          />
          <text
            [attr.x]="(bounds().minX + bounds().maxX) / 2"
            [attr.y]="bounds().minY - stageSpace + 1.75"
            text-anchor="middle"
            font-size="1.1"
            fill="#334155"
          >
            {{ t('events.details.stage') }}
          </text>
        }
        @if (layoutType() === 'STADIUM') {
          <ellipse cx="0" cy="0" rx="36" ry="24" fill="#bbf7d0" stroke="#86efac" />
          <text x="0" y="1" text-anchor="middle" font-size="4" fill="#166534">
            {{ t('events.details.field') }}
          </text>
        }
        @for (seat of seats(); track seat.id) {
          <circle
            [attr.cx]="seat.x"
            [attr.cy]="seat.y"
            r="0.38"
            [attr.fill]="colors[seat.category]"
          />
        }
      </svg>
      <figcaption>
        <ul class="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-700">
          @for (entry of legend(); track entry.category) {
            <li class="flex items-center gap-2">
              <span
                aria-hidden="true"
                class="inline-block size-3 rounded-full"
                [style.background]="colors[entry.category]"
              ></span>
              {{ t('venues.seatCategories.' + entry.category) }} ({{ entry.count }})
            </li>
          }
        </ul>
      </figcaption>
    </figure>
  `,
})
export class SeatMapPreview {
  readonly sections = input.required<Section[]>();
  readonly layoutType = input.required<LayoutType>();
  readonly venueName = input('');

  protected readonly colors = SEAT_COLORS;
  protected readonly stageSpace = STAGE_SPACE;
  protected readonly seats = computed(() => allSeats(this.sections()));
  protected readonly legend = computed(() => seatsByCategory(this.sections()));
  protected readonly bounds = computed(() => seatBounds(this.sections()));
  protected readonly viewBox = computed(() =>
    viewBoxFor(this.bounds(), 2, this.layoutType() === 'THEATER' ? STAGE_SPACE : 0),
  );
}
