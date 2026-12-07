/**
 * Step-by-Step Animation Controller
 * Manages immutable snapshot playback (Play, Pause, Next, Previous, Restart, Finish, Reset, Speed 0.25x-3x),
 * timeline scrubbing, mutation locking during playback, and full snapshot restoration on Previous Step.
 */
(function (global) {
  'use strict';

  const LLV = global.LLV || {};

  class AnimationController {
    constructor(onRenderSnapshot, onStateChange) {
      this.steps = [];
      this.index = -1;
      this.playing = false;
      this.speed = 1; // 0.25, 0.5, 1, 1.5, 2, 3
      this.baseDelayMs = 900;
      this._timer = null;
      this.onRenderSnapshot = onRenderSnapshot || function () {};
      this.onStateChange = onStateChange || function () {};
      this._initialSnapshot = null;
    }

    setInitialSnapshot(snapshot) {
      this._initialSnapshot = snapshot;
    }

    loadTrace(steps, autoPlay = true) {
      this.stopTimer();
      this.steps = Array.isArray(steps) ? steps : [];
      if (this.steps.length === 0) {
        this.index = -1;
        this.playing = false;
        this._emit();
        return;
      }
      this.index = 0;
      this.onRenderSnapshot(this.steps[0]);
      if (autoPlay && this.steps.length > 1) {
        this.play();
      } else {
        this.playing = false;
        this._emit();
      }
    }

    showIdleSnapshot(snapshot) {
      this.stopTimer();
      this.steps = snapshot ? [snapshot] : [];
      this.index = snapshot ? 0 : -1;
      this.playing = false;
      if (snapshot) this.onRenderSnapshot(snapshot);
      this._emit();
    }

    isAnimating() {
      return this.playing;
    }

    setSpeed(mult) {
      const valid = [0.25, 0.5, 1, 1.5, 2, 3];
      this.speed = valid.includes(Number(mult)) ? Number(mult) : 1;
      if (this.playing) {
        this.stopTimer();
        this._scheduleNext();
      }
      this._emit();
    }

    play() {
      if (this.steps.length <= 1) return;
      if (this.index >= this.steps.length - 1) {
        this.index = 0;
        this.onRenderSnapshot(this.steps[0]);
      }
      this.playing = true;
      this._emit();
      this._scheduleNext();
    }

    pause() {
      this.playing = false;
      this.stopTimer();
      this._emit();
    }

    togglePlay() {
      if (this.playing) this.pause();
      else this.play();
    }

    nextStep() {
      this.pause();
      if (this.index < this.steps.length - 1) {
        this.index += 1;
        this.onRenderSnapshot(this.steps[this.index]);
        this._emit();
        return true;
      }
      return false;
    }

    prevStep() {
      this.pause();
      if (this.index > 0) {
        this.index -= 1;
        this.onRenderSnapshot(this.steps[this.index]);
        this._emit();
        return true;
      }
      return false;
    }

    jumpTo(idx) {
      this.pause();
      if (this.steps.length === 0) return;
      const clamped = Math.max(0, Math.min(this.steps.length - 1, Number(idx) || 0));
      this.index = clamped;
      this.onRenderSnapshot(this.steps[this.index]);
      this._emit();
    }

    restart() {
      this.pause();
      if (this.steps.length === 0) return;
      this.index = 0;
      this.onRenderSnapshot(this.steps[0]);
      this._emit();
    }

    finish() {
      this.pause();
      if (this.steps.length === 0) return;
      this.index = this.steps.length - 1;
      this.onRenderSnapshot(this.steps[this.index]);
      this._emit();
    }

    reset() {
      this.pause();
      if (this._initialSnapshot) {
        this.showIdleSnapshot(this._initialSnapshot);
      } else {
        this.restart();
      }
    }

    stopTimer() {
      if (this._timer) {
        clearTimeout(this._timer);
        this._timer = null;
      }
    }

    _scheduleNext() {
      this.stopTimer();
      if (!this.playing) return;
      if (this.index >= this.steps.length - 1) {
        this.playing = false;
        this._emit();
        return;
      }
      const delay = Math.max(120, Math.round(this.baseDelayMs / this.speed));
      this._timer = setTimeout(() => {
        if (!this.playing) return;
        this.index += 1;
        this.onRenderSnapshot(this.steps[this.index]);
        if (this.index >= this.steps.length - 1) {
          this.playing = false;
        }
        this._emit();
        if (this.playing) this._scheduleNext();
      }, delay);
    }

    getCurrentSnapshot() {
      return this.index >= 0 && this.index < this.steps.length ? this.steps[this.index] : null;
    }

    getState() {
      return {
        totalSteps: this.steps.length,
        currentStep: this.index >= 0 ? this.index + 1 : 0,
        index: this.index,
        playing: this.playing,
        speed: this.speed,
        hasPrev: this.index > 0,
        hasNext: this.index < this.steps.length - 1
      };
    }

    _emit() {
      this.onStateChange(this.getState(), this.getCurrentSnapshot());
    }
  }

  LLV.AnimationController = AnimationController;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AnimationController;
  }
})(typeof window !== 'undefined' ? window : globalThis);
