import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { LanguageService } from '../../../core/i18n/language.service';
import {
  SEAT_COLORS,
  seatBounds,
  seatsByCategory,
  viewBoxFor,
} from '../../venues/data-access/seat-map';
import {
  type LayoutType,
  type Seat,
  type Section,
  type SectionKind,
} from '../../venues/data-access/venue.models';
import {
  isSelectable,
  SEAT_KEYS,
  SeatGrid,
  type SeatKey,
  type SeatState,
} from '../data-access/seat-selection';

const STAGE_SPACE = 4;

interface PlacedSeat {
  seat: Seat;
  row: string;
  sectionKind: SectionKind;
  sectionIndex: number;
}

/** Fill per state; available seats show their category colour. */
const STATE_FILL: Record<Exclude<SeatState, 'available'>, string> = {
  selected: '#0f172a',
  mine: '#7c3aed',
  held: '#e2e8f0',
  sold: '#94a3b8',
};

const LEGEND: readonly SeatState[] = ['selected', 'mine', 'held', 'sold'];

/**
 * Interactive seat map. Each seat is a focusable checkbox; one roving
 * tabindex keeps the map a single Tab stop, and the arrow keys move between
 * seats (see `SeatGrid` for the direction rules). The drawing is a physical
 * plan and stays left-to-right in Arabic; labels and the legend follow the
 * page language and direction.
 *
 * Presentational only: it reports toggles and owns no booking state.
 */
@Component({
  selector: 'es-seat-picker',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <figure *transloco="let t" class="space-y-3">
      <p [id]="helpId" class="sr-only">{{ t('bookings.picker.instructions') }}</p>
      <svg
        dir="ltr"
        role="group"
        [attr.aria-label]="t('bookings.picker.mapLabel', { venue: venueName() })"
        [attr.aria-describedby]="helpId"
        [attr.viewBox]="viewBox()"
        class="h-auto max-h-[32rem] w-full touch-manipulation rounded-xl bg-slate-50"
        preserveAspectRatio="xMidYMid meet"
        data-testid="seat-picker"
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
            aria-hidden="true"
          >
            {{ t('events.details.stage') }}
          </text>
        }
        @if (layoutType() === 'STADIUM') {
          <ellipse cx="0" cy="0" rx="36" ry="24" fill="#bbf7d0" stroke="#86efac" />
          <text x="0" y="1" text-anchor="middle" font-size="4" fill="#166534" aria-hidden="true">
            {{ t('events.details.field') }}
          </text>
        }
        @for (placed of seats(); track placed.seat.id) {
          @let seat = placed.seat;
          @let state = stateOf(seat.id);
          <circle
            [attr.data-seat-id]="seat.id"
            [attr.data-state]="state"
            [attr.cx]="seat.x"
            [attr.cy]="seat.y"
            r="0.42"
            role="checkbox"
            [attr.aria-checked]="state === 'selected'"
            [attr.aria-disabled]="!selectable(state)"
            [attr.aria-label]="
              t('bookings.seatLabel', {
                section: t('venues.sections.' + placed.sectionKind, {
                  index: placed.sectionIndex,
                }),
                row: placed.row,
                number: seat.number,
                category: t('venues.seatCategories.' + seat.category),
                state: t('bookings.seatState.' + state),
              })
            "
            [attr.tabindex]="seat.id === activeId() ? 0 : -1"
            [attr.fill]="fill(seat, state)"
            [attr.stroke]="state === 'selected' ? colors[seat.category] : 'transparent'"
            stroke-width="0.16"
            class="outline-none focus-visible:stroke-sky-500"
            [class.cursor-pointer]="selectable(state)"
            [class.cursor-not-allowed]="!selectable(state)"
            (click)="choose(seat.id, state)"
            (keydown)="onKeydown($event, seat.id, state)"
            (focus)="focused.set(seat.id)"
          />
        }
      </svg>
      <figcaption class="space-y-2 text-sm text-slate-700">
        <ul class="flex flex-wrap gap-x-5 gap-y-2">
          @for (entry of categories(); track entry.category) {
            <li class="flex items-center gap-2">
              <span
                aria-hidden="true"
                class="inline-block size-3 rounded-full"
                [style.background]="colors[entry.category]"
              ></span>
              {{ t('venues.seatCategories.' + entry.category) }}
            </li>
          }
        </ul>
        <ul class="flex flex-wrap gap-x-5 gap-y-2" [attr.aria-label]="t('bookings.legend.label')">
          @for (state of legend; track state) {
            <li class="flex items-center gap-2">
              <span
                aria-hidden="true"
                class="inline-block size-3 rounded-full"
                [style.background]="stateFill[state]"
              ></span>
              {{ t('bookings.legend.' + state) }}
            </li>
          }
        </ul>
      </figcaption>
    </figure>
  `,
})
export class SeatPicker {
  private static nextId = 0;

  readonly sections = input.required<Section[]>();
  readonly layoutType = input.required<LayoutType>();
  readonly venueName = input('');
  /** Non-available seats only; missing seats are available. */
  readonly states = input<ReadonlyMap<string, SeatState>>(new Map());
  readonly seatToggle = output<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly language = inject(LanguageService);

  protected readonly helpId = `seat-picker-help-${SeatPicker.nextId++}`;
  protected readonly colors = SEAT_COLORS;
  protected readonly stateFill = STATE_FILL;
  protected readonly legend = LEGEND;
  protected readonly stageSpace = STAGE_SPACE;
  protected readonly focused = signal<string | null>(null);

  protected readonly seats = computed<PlacedSeat[]>(() =>
    this.sections().flatMap((section) =>
      section.rows.flatMap((row) =>
        row.seats.map((seat) => ({
          seat,
          row: row.label,
          sectionKind: section.kind,
          sectionIndex: section.index,
        })),
      ),
    ),
  );
  protected readonly grid = computed(() => new SeatGrid(this.sections()));
  protected readonly categories = computed(() => seatsByCategory(this.sections()));
  protected readonly bounds = computed(() => seatBounds(this.sections()));
  protected readonly viewBox = computed(() =>
    viewBoxFor(this.bounds(), 2, this.layoutType() === 'THEATER' ? STAGE_SPACE : 0),
  );
  /** The one seat reachable with Tab. */
  protected readonly activeId = computed(() => {
    const focused = this.focused();
    return focused && this.grid().has(focused)
      ? focused
      : this.grid().first(this.language.direction());
  });

  protected stateOf(seatId: string): SeatState {
    return this.states().get(seatId) ?? 'available';
  }

  protected selectable(state: SeatState): boolean {
    return isSelectable(state);
  }

  protected fill(seat: Seat, state: SeatState): string {
    return state === 'available' ? SEAT_COLORS[seat.category] : STATE_FILL[state];
  }

  protected choose(seatId: string, state: SeatState): void {
    this.focused.set(seatId);
    if (isSelectable(state)) this.seatToggle.emit(seatId);
  }

  protected onKeydown(event: KeyboardEvent, seatId: string, state: SeatState): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.choose(seatId, state);
      return;
    }
    if (!SEAT_KEYS.includes(event.key)) return;
    event.preventDefault();
    const next = this.grid().move(seatId, event.key as SeatKey, this.language.direction());
    this.focused.set(next);
    this.host.nativeElement
      .querySelector<SVGElement>(`[data-seat-id="${CSS.escape(next)}"]`)
      ?.focus();
  }
}
