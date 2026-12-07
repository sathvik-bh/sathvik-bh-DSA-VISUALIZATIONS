/**
 * animation-controller.js
 * Deterministic timeline player for step-snapshot traces.
 * Supports Play, Pause, Next Step, Previous Step, Restart, Finish, Reset,
 * Timeline Scrubbing, and 0.25x..3x speed multipliers.
 */
(function (global) {
    'use strict';

    var NS = global.BSTVisualizer = global.BSTVisualizer || {};

    var SPEEDS = [0.25, 0.5, 1, 1.5, 2, 3];

    function AnimationController(options) {
        options = options || {};
        this.steps = [];
        this.currentIndex = -1;
        this.speed = options.speed || 1;
        this.baseDelayMs = options.baseDelayMs || 720;
        this.isPlaying = false;
        this._timer = null;
        this.onUpdate = options.onUpdate || function () {};
        this.onPlayStateChange = options.onPlayStateChange || function () {};
        this.onComplete = options.onComplete || function () {};
    }

    AnimationController.SPEEDS = SPEEDS;

    AnimationController.prototype.loadSteps = function (steps, startAtZero) {
        this.pause();
        this.steps = Array.isArray(steps) ? steps : [];
        this.currentIndex = (this.steps.length > 0 && startAtZero !== false) ? 0 : -1;
        this._emitUpdate();
    };

    AnimationController.prototype.getCurrentSnapshot = function () {
        if (this.currentIndex < 0 || this.currentIndex >= this.steps.length) {
            return null;
        }
        return this.steps[this.currentIndex];
    };

    AnimationController.prototype.isAtStart = function () {
        return this.currentIndex <= 0;
    };

    AnimationController.prototype.isAtEnd = function () {
        return this.steps.length === 0 || this.currentIndex >= this.steps.length - 1;
    };

    AnimationController.prototype.isActiveRun = function () {
        return this.isPlaying || (this.steps.length > 0 && this.currentIndex > 0 && this.currentIndex < this.steps.length - 1);
    };

    AnimationController.prototype.setSpeed = function (multiplier) {
        this.speed = Number(multiplier) || 1;
        if (this.isPlaying) {
            this._scheduleNext();
        }
    };

    AnimationController.prototype._getInterval = function () {
        return Math.max(90, Math.round(this.baseDelayMs / this.speed));
    };

    AnimationController.prototype._scheduleNext = function () {
        var self = this;
        if (this._timer) {
            clearTimeout(this._timer);
            this._timer = null;
        }
        if (!this.isPlaying) return;
        this._timer = setTimeout(function () {
            if (!self.isPlaying) return;
            if (self.currentIndex < self.steps.length - 1) {
                self.currentIndex++;
                self._emitUpdate();
                if (self.currentIndex >= self.steps.length - 1) {
                    self.pause();
                    self.onComplete(self.getCurrentSnapshot());
                } else {
                    self._scheduleNext();
                }
            } else {
                self.pause();
                self.onComplete(self.getCurrentSnapshot());
            }
        }, this._getInterval());
    };

    AnimationController.prototype.play = function () {
        if (this.steps.length === 0) return;
        if (this.currentIndex >= this.steps.length - 1) {
            this.currentIndex = 0;
            this._emitUpdate();
        } else if (this.currentIndex < 0) {
            this.currentIndex = 0;
            this._emitUpdate();
        }
        if (this.currentIndex >= this.steps.length - 1) {
            this.onComplete(this.getCurrentSnapshot());
            return;
        }
        this.isPlaying = true;
        this.onPlayStateChange(true);
        this._scheduleNext();
    };

    AnimationController.prototype.pause = function () {
        if (this._timer) {
            clearTimeout(this._timer);
            this._timer = null;
        }
        if (this.isPlaying) {
            this.isPlaying = false;
            this.onPlayStateChange(false);
        }
    };

    AnimationController.prototype.togglePlay = function () {
        if (this.isPlaying) this.pause();
        else this.play();
    };

    AnimationController.prototype.next = function () {
        this.pause();
        if (this.steps.length === 0) return false;
        if (this.currentIndex < this.steps.length - 1) {
            this.currentIndex++;
            this._emitUpdate();
            if (this.currentIndex === this.steps.length - 1) {
                this.onComplete(this.getCurrentSnapshot());
            }
            return true;
        }
        return false;
    };

    AnimationController.prototype.prev = function () {
        this.pause();
        if (this.steps.length === 0) return false;
        if (this.currentIndex > 0) {
            this.currentIndex--;
            this._emitUpdate();
            return true;
        }
        return false;
    };

    AnimationController.prototype.seek = function (index) {
        this.pause();
        if (this.steps.length === 0) return;
        var clamped = Math.max(0, Math.min(this.steps.length - 1, Number(index) || 0));
        this.currentIndex = clamped;
        this._emitUpdate();
    };

    AnimationController.prototype.restart = function () {
        this.pause();
        if (this.steps.length === 0) return;
        this.currentIndex = 0;
        this._emitUpdate();
    };

    AnimationController.prototype.finish = function () {
        this.pause();
        if (this.steps.length === 0) return;
        this.currentIndex = this.steps.length - 1;
        this._emitUpdate();
        this.onComplete(this.getCurrentSnapshot());
    };

    AnimationController.prototype.reset = function () {
        this.pause();
        this.steps = [];
        this.currentIndex = -1;
        this._emitUpdate();
    };

    AnimationController.prototype._emitUpdate = function () {
        this.onUpdate(this.getCurrentSnapshot(), this.currentIndex, this.steps.length);
    };

    NS.AnimationController = AnimationController;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = AnimationController;
    }
})(typeof window !== 'undefined' ? window : globalThis);
