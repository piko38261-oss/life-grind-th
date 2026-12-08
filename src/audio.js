(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});

  var ctx = null;
  var muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function playTone(freq, duration, type, volume, delay, slideTo) {
    var audio = ensureContext();
    if (!audio) return;

    var start = audio.currentTime + (delay || 0);
    var osc = audio.createOscillator();
    var gain = audio.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    }

    var vol = volume || 0.12;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  LifeGrind.Audio = {
    isMuted: function () {
      return muted;
    },

    setMuted: function (nextMuted) {
      muted = Boolean(nextMuted);
      return muted;
    },

    toggleMute: function () {
      muted = !muted;
      if (!muted) {
        this.playClick();
      }
      return muted;
    },

    playClick: function () {
      playTone(620, 0.065, 'triangle', 0.09, 0, 480);
    },

    playCash: function () {
      // เสียงเหรียญดังติ๊ง 2 จังหวะ
      playTone(987.77, 0.09, 'sine', 0.13, 0);
      playTone(1318.51, 0.24, 'sine', 0.14, 0.07);
    },

    playWalk: function (hasMotorcycle) {
      if (hasMotorcycle) {
        playTone(130, 0.18, 'sawtooth', 0.07, 0, 220);
        playTone(190, 0.14, 'triangle', 0.06, 0.12, 150);
      } else {
        playTone(220, 0.07, 'sine', 0.09, 0, 140);
        playTone(250, 0.07, 'sine', 0.09, 0.11, 160);
      }
    },

    playAlert: function () {
      // เสียงเตือนบิล/อีเวนต์
      playTone(523.25, 0.11, 'square', 0.07, 0);
      playTone(392.0, 0.18, 'square', 0.07, 0.11);
    },

    playSuccess: function () {
      playTone(523.25, 0.1, 'triangle', 0.12, 0);
      playTone(659.25, 0.1, 'triangle', 0.12, 0.08);
      playTone(783.99, 0.2, 'triangle', 0.13, 0.16);
    },

    playError: function () {
      playTone(200, 0.12, 'sawtooth', 0.08, 0, 140);
    },

    playVictory: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach(function (n, idx) {
        playTone(n, idx === 3 ? 0.38 : 0.12, 'triangle', 0.14, idx * 0.1);
      });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
