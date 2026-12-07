/**
 * Step-by-Step Playback Controller:
 * Supports Play, Pause, Next Step, Previous Step, Restart, Skip-to-End,
 * Timeline scrubbing, and speeds: 0.25x, 0.5x, 1x, 1.5x, 2x, 3x.
 * Locks conflicting tree mutations while playing.
 */

export class StepAnimationController {
  constructor({ onStep, onStateChange, onComplete } = {}) {
    this.steps = [];
    this.currentIndex = 0;
    this.isPlaying = false;
    this.speed = 1;
    this.baseMs = 950;
    this._timer = null;

    this.onStep = onStep || (() => {});
    this.onStateChange = onStateChange || (() => {});
    this.onComplete = onComplete || (() => {});
  }

  get hasSteps() {
    return this.steps.length > 0;
  }

  get currentStep() {
    return this.steps[this.currentIndex] || null;
  }

  load(steps, { autoPlay = true } = {}) {
    this._clearTimer();
    this.steps = Array.isArray(steps) ? steps : [];
    this.currentIndex = 0;
    this.isPlaying = false;

    if (!this.steps.length) {
      this._emitState();
      return;
    }

    this._emitStep();

    if (autoPlay && this.steps.length > 1) {
      this.play();
    } else {
      this._emitState();
      if (this.steps.length === 1) this.onComplete();
    }
  }

  play() {
    if (!this.hasSteps) return;
    if (this.currentIndex >= this.steps.length - 1) {
      this.currentIndex = 0;
      this._emitStep();
    }
    this._clearTimer();
    this.isPlaying = true;
    this._emitState();
    this._tick();
  }

  pause() {
    this._clearTimer();
    this.isPlaying = false;
    this._emitState();
  }

  next() {
    if (!this.hasSteps) return;
    this.pause();
    if (this.currentIndex < this.steps.length - 1) {
      this.currentIndex++;
      this._emitStep();
      if (this.currentIndex === this.steps.length - 1) this.onComplete();
    }
  }

  prev() {
    if (!this.hasSteps) return;
    this.pause();
    if (this.currentIndex > 0) {
      this.currentIndex--;
      this._emitStep();
    }
  }

  restart() {
    if (!this.hasSteps) return;
    this.pause();
    this.currentIndex = 0;
    this._emitStep();
  }

  seek(index) {
    if (!this.hasSteps) return;
    this.pause();
    this.currentIndex = Math.max(0, Math.min(this.steps.length - 1, Number(index) || 0));
    this._emitStep();
  }

  skipToEnd() {
    if (!this.hasSteps) return;
    this.pause();
    this.currentIndex = this.steps.length - 1;
    this._emitStep();
    this.onComplete();
  }

  setSpeed(mult) {
    this.speed = Math.max(0.25, Math.min(3, Number(mult) || 1));
    if (this.isPlaying) {
      this._clearTimer();
      this._tick();
    }
    this._emitState();
  }

  clear() {
    this._clearTimer();
    this.steps = [];
    this.currentIndex = 0;
    this.isPlaying = false;
    this._emitState();
  }

  _tick() {
    const delay = Math.max(180, Math.round(this.baseMs / this.speed));
    this._timer = setTimeout(() => {
      if (!this.isPlaying) return;
      if (this.currentIndex < this.steps.length - 1) {
        this.currentIndex++;
        this._emitStep();
        if (this.currentIndex === this.steps.length - 1) {
          this.isPlaying = false;
          this._emitState();
          this.onComplete();
        } else {
          this._tick();
        }
      } else {
        this.isPlaying = false;
        this._emitState();
        this.onComplete();
      }
    }, delay);
  }

  _clearTimer() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  }

  _emitStep() {
    const step = this.steps[this.currentIndex];
    if (step) this.onStep(step, this.currentIndex, this.steps.length);
    this._emitState();
  }

  _emitState() {
    this.onStateChange({
      isPlaying: this.isPlaying,
      index: this.currentIndex,
      total: this.steps.length,
      speed: this.speed,
      hasSteps: this.hasSteps,
    });
  }
}
