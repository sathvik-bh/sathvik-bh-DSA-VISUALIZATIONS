/**
 * Animation Controller — Snapshot Playback, Timeline & Speed Management
 * ----------------------------------------------------------------------
 * Namespace: window.AVLApp.Animator
 */
(function (global) {
  'use strict';

  var AVLApp = global.AVLApp = global.AVLApp || {};

  function AnimationController(options) {
    this.frames = [];
    this.index = 0;
    this.playing = false;
    this.speed = 1;
    this.timerId = null;
    this.onFrame = (options && options.onFrame) || function () {};
    this.onStateChange = (options && options.onStateChange) || function () {};
    this.onComplete = (options && options.onComplete) || function () {};
  }

  AnimationController.prototype.load = function (frames, autoPlay) {
    this.pause();
    this.frames = Array.isArray(frames) ? frames : [];
    this.index = 0;
    if (this.frames.length > 0) {
      this.onFrame(this.frames[0], 0, this.frames.length);
    }
    this.onStateChange(this.getStatus());
    if (autoPlay && this.frames.length > 1) {
      this.play();
    }
  };

  AnimationController.prototype.clear = function () {
    this.pause();
    this.frames = [];
    this.index = 0;
    this.onStateChange(this.getStatus());
  };

  AnimationController.prototype.setSpeed = function (speed) {
    this.speed = Math.max(0.25, Math.min(3, Number(speed) || 1));
    if (this.playing) {
      this.pause();
      this.play();
    } else {
      this.onStateChange(this.getStatus());
    }
  };

  AnimationController.prototype.getStepDelay = function () {
    var baseMs = 950;
    // Give rotation steps slightly more breathing room so smooth transitions shine
    var frame = this.frames[this.index];
    if (frame && (frame.phase === 'imbalance' || frame.phase === 'rotate_intermediate' || frame.phase === 'rotate_done')) {
      baseMs = 1250;
    }
    return Math.round(baseMs / this.speed);
  };

  AnimationController.prototype.play = function () {
    if (this.frames.length <= 1) return;
    if (this.index >= this.frames.length - 1) {
      this.index = 0;
      this.onFrame(this.frames[0], 0, this.frames.length);
    }
    this.playing = true;
    this.onStateChange(this.getStatus());
    this._scheduleNext();
  };

  AnimationController.prototype._scheduleNext = function () {
    var self = this;
    if (!this.playing) return;
    clearTimeout(this.timerId);
    this.timerId = setTimeout(function () {
      if (!self.playing) return;
      if (self.index < self.frames.length - 1) {
        self.index++;
        self.onFrame(self.frames[self.index], self.index, self.frames.length);
        self.onStateChange(self.getStatus());
        if (self.index >= self.frames.length - 1) {
          self.playing = false;
          self.onStateChange(self.getStatus());
          self.onComplete(self.frames[self.index]);
        } else {
          self._scheduleNext();
        }
      } else {
        self.playing = false;
        self.onStateChange(self.getStatus());
      }
    }, this.getStepDelay());
  };

  AnimationController.prototype.pause = function () {
    clearTimeout(this.timerId);
    this.timerId = null;
    if (this.playing) {
      this.playing = false;
      this.onStateChange(this.getStatus());
    }
  };

  AnimationController.prototype.togglePlay = function () {
    if (this.playing) this.pause();
    else this.play();
  };

  AnimationController.prototype.nextStep = function () {
    this.pause();
    if (this.frames.length === 0) return false;
    if (this.index < this.frames.length - 1) {
      this.index++;
      this.onFrame(this.frames[this.index], this.index, this.frames.length);
      this.onStateChange(this.getStatus());
      if (this.index === this.frames.length - 1) {
        this.onComplete(this.frames[this.index]);
      }
      return true;
    }
    return false;
  };

  AnimationController.prototype.prevStep = function () {
    this.pause();
    if (this.frames.length === 0) return false;
    if (this.index > 0) {
      this.index--;
      this.onFrame(this.frames[this.index], this.index, this.frames.length);
      this.onStateChange(this.getStatus());
      return true;
    }
    return false;
  };

  AnimationController.prototype.seekTo = function (idx) {
    this.pause();
    if (this.frames.length === 0) return;
    var clamped = Math.max(0, Math.min(this.frames.length - 1, idx));
    this.index = clamped;
    this.onFrame(this.frames[clamped], clamped, this.frames.length);
    this.onStateChange(this.getStatus());
  };

  AnimationController.prototype.restart = function () {
    this.seekTo(0);
  };

  AnimationController.prototype.finish = function () {
    this.pause();
    if (this.frames.length === 0) return;
    this.index = this.frames.length - 1;
    this.onFrame(this.frames[this.index], this.index, this.frames.length);
    this.onStateChange(this.getStatus());
    this.onComplete(this.frames[this.index]);
  };

  AnimationController.prototype.isActiveTrace = function () {
    return this.playing;
  };

  AnimationController.prototype.getStatus = function () {
    var total = this.frames.length;
    return {
      hasFrames: total > 0,
      index: this.index,
      total: total,
      playing: this.playing,
      speed: this.speed,
      atStart: this.index === 0,
      atEnd: total === 0 || this.index >= total - 1,
      progressPct: total > 1 ? Math.round((this.index / (total - 1)) * 100) : (total === 1 ? 100 : 0)
    };
  };

  AVLApp.Animator = {
    AnimationController: AnimationController
  };
})(window);
