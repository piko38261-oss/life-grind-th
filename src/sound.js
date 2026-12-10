(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});

  var STORAGE_KEY = 'life_grind_th_sound_muted';
  var BGM_URL = './assets/audio/bgm.mp3';
  var BGM_VOLUME = 0.25;

  var ctx = null;
  var muted = false;
  var unlocked = false;
  var stepAlternate = false;

  var bgmAudio = null;
  var bgmChecked = false;
  var bgmMissing = false;
  var bgmChecking = false;

  // Read persisted mute preference on boot
  try {
    if (global.localStorage) {
      muted = global.localStorage.getItem(STORAGE_KEY) === '1';
    }
  } catch (e) {
    muted = false;
  }

  function persistMutedState() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
      }
    } catch (e) {
      // Ignore storage errors in private mode
    }
  }

  function ensureContext() {
    if (muted) return null;
    try {
      if (!ctx) {
        var AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function playSilentUnlockBuffer(audio) {
    if (!audio || typeof audio.createBuffer !== 'function' || typeof audio.createBufferSource !== 'function') {
      return;
    }
    try {
      var buffer = audio.createBuffer(1, 1, 22050);
      var source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      if (typeof source.start === 'function') source.start(0);
    } catch (e) {
      // Ignore silent unlock errors
    }
  }

  function tryStartBgm() {
    if (muted || bgmMissing) return;
    if (bgmAudio) {
      if (bgmAudio.paused && typeof bgmAudio.play === 'function') {
        bgmAudio.volume = BGM_VOLUME;
        bgmAudio.play().catch(function () {});
      }
      return;
    }
    if (bgmChecked || bgmChecking) return;
    if (typeof global.fetch !== 'function' || typeof global.Audio !== 'function') {
      bgmChecked = true;
      bgmMissing = true;
      return;
    }

    bgmChecking = true;
    global
      .fetch(BGM_URL, { method: 'HEAD' })
      .then(function (res) {
        bgmChecking = false;
        bgmChecked = true;
        var ct = res && res.headers && typeof res.headers.get === 'function'
          ? (res.headers.get('content-type') || '')
          : '';
        if (!res || !res.ok || ct.indexOf('text/html') !== -1) {
          bgmMissing = true;
          return;
        }
        var audioEl = new global.Audio(BGM_URL);
        audioEl.loop = true;
        audioEl.volume = BGM_VOLUME;
        audioEl.onerror = function () {
          bgmMissing = true;
          bgmAudio = null;
        };
        bgmAudio = audioEl;
        if (!muted && typeof bgmAudio.play === 'function') {
          bgmAudio.play().catch(function () {});
        }
      })
      .catch(function () {
        bgmChecking = false;
        bgmChecked = true;
        bgmMissing = true;
      });
  }

  function syncBgmPlayback() {
    if (!bgmAudio) {
      if (!muted && unlocked) tryStartBgm();
      return;
    }
    try {
      if (muted) {
        if (typeof bgmAudio.pause === 'function') bgmAudio.pause();
      } else {
        bgmAudio.volume = BGM_VOLUME;
        if (typeof bgmAudio.play === 'function') {
          bgmAudio.play().catch(function () {});
        }
      }
    } catch (e) {
      // Ignore playback state errors
    }
  }

  function unlockAudioFromGesture() {
    if (unlocked) {
      if (!muted) {
        ensureContext();
        tryStartBgm();
      }
      return;
    }
    unlocked = true;
    if (!muted) {
      var audio = ensureContext();
      if (audio) playSilentUnlockBuffer(audio);
      tryStartBgm();
    }
  }

  if (typeof global.addEventListener === 'function') {
    var gestureEvents = ['pointerdown', 'touchstart', 'click', 'keydown'];
    gestureEvents.forEach(function (evName) {
      global.addEventListener(
        evName,
        function () {
          unlockAudioFromGesture();
        },
        { passive: true }
      );
    });
  }

  function playTone(freq, duration, type, volume, delay, slideTo, filterHz) {
    var audio = ensureContext();
    if (!audio) return;

    var start = audio.currentTime + (delay || 0);
    var osc = audio.createOscillator();
    var gain = audio.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    }

    var vol = volume || 0.12;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    if (filterHz && typeof audio.createBiquadFilter === 'function') {
      var filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterHz, start);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration + 0.025);
  }

  var SoundEngine = {
    STORAGE_KEY: STORAGE_KEY,
    BGM_URL: BGM_URL,
    BGM_VOLUME: BGM_VOLUME,

    unlock: unlockAudioFromGesture,

    tryStartBgm: tryStartBgm,

    isMuted: function () {
      return muted;
    },

    setMuted: function (nextMuted) {
      muted = Boolean(nextMuted);
      persistMutedState();
      syncBgmPlayback();
      return muted;
    },

    toggleMute: function () {
      muted = !muted;
      persistMutedState();
      if (!muted) {
        unlocked = true;
        ensureContext();
        this.playClick();
      }
      syncBgmPlayback();
      return muted;
    },

    playClick: function () {
      // Soft comic bubble-pop
      playTone(520, 0.055, 'sine', 0.09, 0, 780);
      playTone(680, 0.035, 'triangle', 0.045, 0.01, 510);
    },

    playStep: function (hasMotorcycle) {
      if (hasMotorcycle) {
        // Cartoon scooter putt-putt engine rumble
        playTone(115, 0.09, 'sawtooth', 0.045, 0, 155, 420);
        playTone(150, 0.06, 'triangle', 0.04, 0.045, 118, 480);
      } else {
        // Alternating bouncy rubber-hose footstep
        stepAlternate = !stepAlternate;
        var fStart = stepAlternate ? 275 : 230;
        var fEnd = stepAlternate ? 150 : 130;
        playTone(fStart, 0.055, 'triangle', 0.065, 0, fEnd);
      }
    },

    playWalk: function (hasMotorcycle) {
      this.playStep(hasMotorcycle);
    },

    playCash: function () {
      // Cash register coin ka-ching
      playTone(987.77, 0.08, 'sine', 0.12, 0);
      playTone(1318.51, 0.22, 'sine', 0.14, 0.065);
      playTone(2637.02, 0.14, 'triangle', 0.045, 0.075);
    },

    playSuccess: function () {
      // Bright comic fanfare (C5 -> E5 -> G5 -> C6)
      playTone(523.25, 0.09, 'triangle', 0.11, 0);
      playTone(659.25, 0.09, 'triangle', 0.11, 0.075);
      playTone(783.99, 0.1, 'triangle', 0.12, 0.15);
      playTone(1046.5, 0.24, 'sine', 0.12, 0.225);
    },

    playTurnAlert: function () {
      // Cheerful two-tone turn doorbell chime (E5 -> A5)
      playTone(659.25, 0.11, 'sine', 0.13, 0);
      playTone(880.0, 0.24, 'sine', 0.14, 0.1);
      playTone(1760.0, 0.16, 'triangle', 0.04, 0.11);
    },

    playError: function () {
      // Goofy descending buzz/boing
      playTone(210, 0.15, 'sawtooth', 0.075, 0, 125, 650);
      playTone(185, 0.13, 'triangle', 0.06, 0.03, 110);
    },

    playAlert: function () {
      playTone(523.25, 0.1, 'square', 0.06, 0, null, 950);
      playTone(392.0, 0.16, 'square', 0.06, 0.1, null, 900);
    },

    playVictory: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      notes.forEach(function (n, idx) {
        playTone(n, idx === 4 ? 0.42 : 0.11, 'triangle', 0.13, idx * 0.095);
      });
    }
  };

  LifeGrind.Sound = SoundEngine;
  LifeGrind.Audio = SoundEngine;
})(typeof window !== 'undefined' ? window : globalThis);
