/**
 * animation-controller.js
 * Deterministic step playback engine supporting Play, Pause, Next, Previous,
 * Restart, Finish, Reset, timeline scrubbing, and speeds 0.25x - 3x.
 */
(function (global) {
  'use strict';

  var TTV = global.TreeTraversalViz;

  var BASE_INTERVAL_MS = 780;

  function AnimationController(options) {
    this.options = options || {};
    this.steps = [];
    this.index = -1; // -1 means initial state (before step 0)
    this.playing = false;
    this.speed = 1;
    this._timer = null;
    this.onStep = this.options.onStep || function () {};
    this.onStateChange = this.options.onStateChange || function () {};
  }

  AnimationController.prototype.loadSteps = function (steps, autoJumpFirst) {
    this.pause();
    this.steps = Array.isArray(steps) ? steps : [];
    this.index = (autoJumpFirst && this.steps.length > 0) ? 0 : -1;
    this._notify();
  };

  AnimationController.prototype.setSpeed = function (mult) {
    var val = parseFloat(mult);
    if (!isNaN(val) && val > 0) {
      this.speed = val;
      if (this.playing) {
        this._stopTimer();
        this._startTimer();
      }
      this._notify();
    }
  };

  AnimationController.prototype.getCurrentStep = function () {
    if (this.index < 0 || this.index >= this.steps.length) return null;
    return this.steps[this.index];
  };

  AnimationController.prototype.getTotalSteps = function () {
    return this.steps.length;
  };

  AnimationController.prototype.isAtEnd = function () {
    return this.steps.length === 0 || this.index >= this.steps.length - 1;
  };

  AnimationController.prototype.play = function () {
    if (this.steps.length === 0) return;
    if (this.isAtEnd()) {
      this.index = -1;
    }
    if (this.playing) return;
    this.playing = true;
    this._startTimer();
    this._notify();
  };

  AnimationController.prototype.pause = function () {
    if (!this.playing && !this._timer) return;
    this.playing = false;
    this._stopTimer();
    this._notify();
  };

  AnimationController.prototype.togglePlay = function () {
    if (this.playing) this.pause();
    else this.play();
  };

  AnimationController.prototype.nextStep = function () {
    if (this.steps.length === 0) return false;
    if (this.index < this.steps.length - 1) {
      this.index++;
      this._notify();
      return true;
    } else {
      this.pause();
      return false;
    }
  };

  AnimationController.prototype.prevStep = function () {
    this.pause();
    if (this.index >= 0) {
      this.index--;
      this._notify();
      return true;
    }
    return false;
  };

  AnimationController.prototype.restart = function () {
    this.pause();
    this.index = this.steps.length > 0 ? 0 : -1;
    this._notify();
  };

  AnimationController.prototype.reset = function () {
    this.pause();
    this.index = -1;
    this._notify();
  };

  AnimationController.prototype.finish = function () {
    this.pause();
    if (this.steps.length > 0) {
      this.index = this.steps.length - 1;
    }
    this._notify();
  };

  AnimationController.prototype.seek = function (idx) {
    this.pause();
    if (this.steps.length === 0) {
      this.index = -1;
    } else {
      this.index = Math.max(-1, Math.min(this.steps.length - 1, idx));
    }
    this._notify();
  };

  AnimationController.prototype._startTimer = function () {
    var self = this;
    var delay = Math.max(120, Math.round(BASE_INTERVAL_MS / this.speed));
    this._timer = setInterval(function () {
      if (!self.nextStep()) {
        self.pause();
      }
    }, delay);
  };

  AnimationController.prototype._stopTimer = function () {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  };

  AnimationController.prototype._notify = function () {
    var step = this.getCurrentStep();
    this.onStep(step, this.index, this.steps.length);
    this.onStateChange({
      playing: this.playing,
      index: this.index,
      total: this.steps.length,
      speed: this.speed,
      step: step
    });
  };

  TTV.AnimationController = AnimationController;

})(typeof window !== 'undefined' ? window : globalThis);
