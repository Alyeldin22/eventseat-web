import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';

/** The part of the Shape Detection API used here (not in TypeScript's DOM types yet). */
interface DetectedBarcode {
  rawValue: string;
}
interface BarcodeDetectorLike {
  detect(source: HTMLVideoElement): Promise<DetectedBarcode[]>;
}
type BarcodeDetectorConstructor = new (options: { formats: string[] }) => BarcodeDetectorLike;

const SCAN_INTERVAL_MS = 250;

function detectorClass(win: Window | null): BarcodeDetectorConstructor | null {
  const candidate = (win as unknown as { BarcodeDetector?: BarcodeDetectorConstructor } | null)
    ?.BarcodeDetector;
  return typeof candidate === 'function' ? candidate : null;
}

/**
 * Camera QR scanning as a progressive enhancement: uses the browser's
 * BarcodeDetector where it exists (Chrome on Android, for example). Elsewhere
 * the door uses the text field, which also works with USB and Bluetooth
 * scanners that type the code and press Enter.
 */
@Component({
  selector: 'es-qr-scanner',
  imports: [TranslocoDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *transloco="let t" class="space-y-3">
      @if (supported) {
        <div
          class="relative aspect-square w-full overflow-hidden rounded-xl bg-slate-900"
          [class.hidden]="!active()"
        >
          <video #video class="size-full object-cover" muted playsinline></video>
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-[15%] rounded-xl border-4 border-white/70"
          ></div>
        </div>
        <button
          type="button"
          class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
          data-testid="camera-toggle"
          (click)="active() ? stop() : start()"
        >
          {{ active() ? t('checkIn.camera.stop') : t('checkIn.camera.start') }}
        </button>
        @if (errorKey(); as key) {
          <p class="text-sm text-rose-700" role="alert">{{ t(key) }}</p>
        }
      } @else {
        <p class="text-sm text-slate-600" data-testid="camera-unsupported">
          {{ t('checkIn.camera.unsupported') }}
        </p>
      }
    </div>
  `,
})
export class QrScanner {
  /** Raw text of every QR code seen; the store ignores quick repeats. */
  readonly scanned = output<string>();

  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly Detector = detectorClass(this.window);
  protected readonly supported =
    this.Detector !== null && !!this.window?.navigator.mediaDevices?.getUserMedia;
  protected readonly active = signal(false);
  protected readonly errorKey = signal<string | null>(null);
  private stream: MediaStream | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  protected async start(): Promise<void> {
    const video = this.video()?.nativeElement;
    if (!this.Detector || !video || !this.window) return;
    this.errorKey.set(null);
    try {
      this.stream = await this.window.navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
    } catch {
      this.errorKey.set('checkIn.camera.denied');
      return;
    }
    video.srcObject = this.stream;
    await video.play().catch(() => undefined);
    const detector = new this.Detector({ formats: ['qr_code'] });
    this.active.set(true);
    this.timer = setInterval(() => {
      detector
        .detect(video)
        .then((codes) => {
          const value = codes[0]?.rawValue;
          if (value) this.scanned.emit(value);
        })
        .catch(() => undefined);
    }, SCAN_INTERVAL_MS);
  }

  protected stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.active.set(false);
  }
}
