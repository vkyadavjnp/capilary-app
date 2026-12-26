import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';

type Orientation = 'vertical' | 'horizontal';
type ContentMode = 'liquid' | 'ball';
type MotionPhase = 'down' | 'bottom-pause' | 'up' | 'top-pause';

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
  readonly durationSeconds = signal(8);
  readonly bottomPauseDurationSeconds = signal(8);
  readonly upwardDurationSeconds = signal(8);
  readonly topPauseDurationSeconds = signal(8);
  readonly durationInput = signal('8');
  readonly bottomPauseDurationInput = signal('8');
  readonly upwardDurationInput = signal('8');
  readonly topPauseDurationInput = signal('8');
  readonly durationError = signal<string | null>(null);
  readonly bottomPauseDurationError = signal<string | null>(null);
  readonly upwardDurationError = signal<string | null>(null);
  readonly topPauseDurationError = signal<string | null>(null);
  readonly direction = signal<MotionPhase>('down');
  readonly bottomPauseElapsed = signal(0);
  readonly topPauseElapsed = signal(0);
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
      const bottomPauseDuration = this.bottomPauseDurationSeconds();
      const upDuration = this.upwardDurationSeconds();
      const topPauseDuration = this.topPauseDurationSeconds();
      const currentPhase = this.direction() === 'down'
        ? (1 - this.progress()) * downDuration
        : this.direction() === 'bottom-pause'
          ? downDuration + this.bottomPauseElapsed()
          : this.direction() === 'up'
            ? downDuration + bottomPauseDuration + this.progress() * upDuration
            : downDuration + bottomPauseDuration + upDuration + this.topPauseElapsed();
      const nextPhase = (currentPhase + elapsedSeconds) %
        (downDuration + bottomPauseDuration + upDuration + topPauseDuration);

      if (nextPhase < downDuration) {
        this.direction.set('down');
        this.progress.set(1 - nextPhase / downDuration);
        this.bottomPauseElapsed.set(0);
        this.topPauseElapsed.set(0);
      } else if (nextPhase < downDuration + bottomPauseDuration) {
        this.direction.set('bottom-pause');
        this.progress.set(0);
        this.bottomPauseElapsed.set(nextPhase - downDuration);
        this.topPauseElapsed.set(0);
      } else if (nextPhase < downDuration + bottomPauseDuration + upDuration) {
        this.direction.set('up');
        this.progress.set((nextPhase - downDuration - bottomPauseDuration) / upDuration);
        this.bottomPauseElapsed.set(0);
        this.topPauseElapsed.set(0);
      } else {
        this.direction.set('top-pause');
        this.progress.set(1);
        this.bottomPauseElapsed.set(0);
        this.topPauseElapsed.set(nextPhase - downDuration - bottomPauseDuration - upDuration);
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
    this.bottomPauseElapsed.set(0);
    this.topPauseElapsed.set(0);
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

  updateBottomPauseDurationInput(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) return;
    this.bottomPauseDurationInput.set(event.target.value);
    this.bottomPauseDurationError.set(null);
  }

  applyBottomPauseDuration(): void {
    const duration = Number(this.bottomPauseDurationInput());
    if (!Number.isFinite(duration) || duration <= 0) {
      this.bottomPauseDurationError.set('Enter a duration greater than zero.');
      return;
    }

    this.bottomPauseDurationSeconds.set(duration);
    this.bottomPauseDurationError.set(null);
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

  updateTopPauseDurationInput(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) return;
    this.topPauseDurationInput.set(event.target.value);
    this.topPauseDurationError.set(null);
  }

  applyTopPauseDuration(): void {
    const duration = Number(this.topPauseDurationInput());
    if (!Number.isFinite(duration) || duration <= 0) {
      this.topPauseDurationError.set('Enter a duration greater than zero.');
      return;
    }

    this.topPauseDurationSeconds.set(duration);
    this.topPauseDurationError.set(null);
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
