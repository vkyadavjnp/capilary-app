import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';

type Orientation = 'vertical' | 'horizontal';
type ContentMode = 'liquid' | 'ball';
type MotionDirection = 'down' | 'up';

interface ColorPreset {
  readonly name: string;
  readonly value: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppComponent {
  readonly isRunning = signal(false);
  readonly progress = signal(1);
  readonly durationSeconds = signal(10);
  readonly upwardDurationSeconds = signal(10);
  readonly durationInput = signal('10');
  readonly upwardDurationInput = signal('10');
  readonly durationError = signal<string | null>(null);
  readonly upwardDurationError = signal<string | null>(null);
  readonly direction = signal<MotionDirection>('down');
  readonly orientation = signal<Orientation>('vertical');
  readonly contentMode = signal<ContentMode>('liquid');
  readonly contentColor = signal('#3b82f6');
  readonly tubeColor = signal('#94a3b8');

  readonly liquidPresets: readonly ColorPreset[] = [
    { name: 'Ocean blue', value: '#3b82f6' },
    { name: 'Mint', value: '#2dd4bf' },
    { name: 'Violet', value: '#a78bfa' },
    { name: 'Rose', value: '#fb7185' },
    { name: 'Amber', value: '#fbbf24' }
  ];

  readonly glassPresets: readonly ColorPreset[] = [
    { name: 'Slate', value: '#94a3b8' },
    { name: 'Ice blue', value: '#7dd3fc' },
    { name: 'Lavender', value: '#c4b5fd' },
    { name: 'Rose', value: '#fda4af' }
  ];

  readonly graduations = Array.from({ length: 13 }, (_, index) => ({
    id: index,
    major: index % 3 === 0
  }));

  readonly percentage = computed(() => Math.round(this.progress() * 100));
  readonly verticalLiquidTop = computed(() => 85 + (1 - this.progress()) * 410);
  readonly horizontalLiquidStart = computed(() => 82 + (1 - this.progress()) * 410);
  readonly verticalBallY = computed(() => 102 + (1 - this.progress()) * 376);
  readonly horizontalBallX = computed(() => 99 + (1 - this.progress()) * 374);

  private readonly destroyRef = inject(DestroyRef);
  private animationFrameId: number | null = null;
  private previousFrameTime: number | null = null;

  private readonly animate = (timestamp: number): void => {
    this.animationFrameId = null;
    if (!this.isRunning()) return;

    if (this.previousFrameTime !== null) {
      const elapsedSeconds = Math.max(0, (timestamp - this.previousFrameTime) / 1000);
      const downDuration = this.durationSeconds();
      const upDuration = this.upwardDurationSeconds();
      const currentPhase = this.direction() === 'down'
        ? (1 - this.progress()) * downDuration
        : downDuration + this.progress() * upDuration;
      const nextPhase = (currentPhase + elapsedSeconds) % (downDuration + upDuration);

      if (nextPhase < downDuration) {
        this.direction.set('down');
        this.progress.set(1 - nextPhase / downDuration);
      } else {
        this.direction.set('up');
        this.progress.set((nextPhase - downDuration) / upDuration);
      }
    }

    this.previousFrameTime = timestamp;
    this.animationFrameId = requestAnimationFrame(this.animate);
  };

  constructor() {
    effect(() => {
      if (this.isRunning()) {
        this.previousFrameTime = null;
        this.scheduleFrame();
      } else {
        this.cancelFrame();
      }
    });

    this.destroyRef.onDestroy(() => this.cancelFrame());
  }

  start(): void {
    if (!this.isRunning()) this.isRunning.set(true);
  }

  stop(): void {
    this.cancelFrame();
    this.previousFrameTime = null;
    this.isRunning.set(false);
  }

  reset(): void {
    this.stop();
    this.progress.set(1);
    this.direction.set('down');
  }

  updateDurationInput(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) return;
    this.durationInput.set(event.target.value);
    this.durationError.set(null);
  }

  setContentColorFromInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.contentColor.set(event.target.value);
  }

  setTubeColorFromInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.tubeColor.set(event.target.value);
  }

  applyDuration(): void {
    const duration = Number(this.durationInput());
    if (!Number.isFinite(duration) || duration <= 0) {
      this.durationError.set('Enter a duration greater than zero.');
      return;
    }

    this.durationSeconds.set(duration);
    this.durationError.set(null);
  }

  updateUpwardDurationInput(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) return;
    this.upwardDurationInput.set(event.target.value);
    this.upwardDurationError.set(null);
  }

  applyUpwardDuration(): void {
    const duration = Number(this.upwardDurationInput());
    if (!Number.isFinite(duration) || duration <= 0) {
      this.upwardDurationError.set('Enter a duration greater than zero.');
      return;
    }

    this.upwardDurationSeconds.set(duration);
    this.upwardDurationError.set(null);
  }

  private scheduleFrame(): void {
    this.cancelFrame();
    this.animationFrameId = requestAnimationFrame(this.animate);
  }

  private cancelFrame(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }
}
