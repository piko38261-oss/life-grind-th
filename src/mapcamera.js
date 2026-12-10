(function (global) {
  'use strict';

  // Map Camera: Disabled on PC (full-map 100% view, transform: none).
  // Enabled on Mobile / Touch (zoom 1.0x-2.2x, pinch-to-zoom, 1-finger pan with boundary clamp & >8px drag guard).
  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});

  var MIN_ZOOM = 1.0;
  var MAX_ZOOM = 2.2;
  var DRAG_THRESHOLD_PX = 8;
  var BUTTON_ZOOM_STEP = 1.3;
  var DOUBLE_TAP_ZOOM = 1.65;
  var DOUBLE_TAP_MS = 320;
  var DOUBLE_TAP_DIST_PX = 32;

  var board = null;
  var layer = null;
  var inited = false;
  var hasCentered = false;
  var userZoomed = false;
  var cam = { tx: 0, ty: 0, z: MIN_ZOOM, lw: 0, lh: 0, W: 0, H: 0 };
  var focusPt = { x: 50, y: 50 };
  var pointers = {};
  var gesture = null;
  var suppressClick = false;
  var suppressTimer = null;
  var lastTap = null;

  function isMobileMode() {
    if (typeof global === 'undefined') return false;
    var w = global.innerWidth || (board && board.clientWidth) || 0;
    var h = global.innerHeight || (board && board.clientHeight) || 0;
    var isCoarse = Boolean(global.matchMedia && global.matchMedia('(pointer: coarse)').matches);
    return isCoarse || w <= 1023 || h <= 560;
  }

  function applyDesktopReset() {
    pointers = {};
    gesture = null;
    suppressClick = false;
    if (suppressTimer) {
      clearTimeout(suppressTimer);
      suppressTimer = null;
    }
    hasCentered = false;
    userZoomed = false;
    cam.z = MIN_ZOOM;
    cam.tx = 0;
    cam.ty = 0;
    if (board) {
      cam.W = board.clientWidth || 0;
      cam.H = board.clientHeight || 0;
      cam.lw = cam.W;
      cam.lh = cam.H;
      board.classList.remove('is-dragging');
      board.setAttribute('data-cam-mode', 'pc');
      board.removeAttribute('data-zoom-fit');
    }
    if (layer) {
      layer.classList.remove('is-smooth');
      layer.style.width = '';
      layer.style.height = '';
      layer.style.transform = 'none';
    }
  }

  function clampZoom(z) {
    return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
  }

  function measure() {
    if (!board || !layer) return false;
    var W = board.clientWidth;
    var H = board.clientHeight;
    if (!W || !H) return false;
    cam.W = W;
    cam.H = H;
    // In Mobile Mode CSS sizes .town-board to the exact full-map aspect ratio, so 1.0x fits 100% of the town
    cam.lw = W;
    cam.lh = H;
    layer.style.width = W.toFixed(2) + 'px';
    layer.style.height = H.toFixed(2) + 'px';
    board.setAttribute('data-cam-mode', 'mobile');
    return true;
  }

  function clampAxis(t, viewSize, contentSize) {
    if (contentSize <= viewSize) return (viewSize - contentSize) / 2;
    return Math.min(0, Math.max(viewSize - contentSize, t));
  }

  function clampPan() {
    cam.tx = clampAxis(cam.tx, cam.W, cam.lw * cam.z);
    cam.ty = clampAxis(cam.ty, cam.H, cam.lh * cam.z);
  }

  function apply() {
    if (!layer) return;
    if (cam.z <= MIN_ZOOM + 0.001 && Math.abs(cam.tx) < 0.5 && Math.abs(cam.ty) < 0.5) {
      layer.style.transform = 'translate3d(0px,0px,0) scale(1)';
    } else {
      layer.style.transform =
        'translate3d(' + cam.tx.toFixed(2) + 'px,' + cam.ty.toFixed(2) + 'px,0) scale(' + cam.z.toFixed(4) + ')';
    }
    if (board) {
      board.setAttribute('data-zoom-fit', cam.z <= MIN_ZOOM + 0.001 ? '1' : '0');
    }
  }

  function setSmooth(on) {
    if (layer) layer.classList.toggle('is-smooth', Boolean(on));
  }

  function ready() {
    if (!inited) init();
    if (!isMobileMode()) {
      applyDesktopReset();
      return false;
    }
    return measure();
  }

  function centerOn(xPct, yPct, smooth) {
    if (!ready()) return false;
    cam.z = clampZoom(cam.z);
    cam.tx = cam.W / 2 - (xPct / 100) * cam.lw * cam.z;
    cam.ty = cam.H / 2 - (yPct / 100) * cam.lh * cam.z;
    clampPan();
    setSmooth(smooth);
    apply();
    hasCentered = true;
    return true;
  }

  function zoomAt(sx, sy, newZ, smooth) {
    if (!ready()) return;
    var lx = (sx - cam.tx) / cam.z;
    var ly = (sy - cam.ty) / cam.z;
    cam.z = clampZoom(newZ);
    cam.tx = sx - lx * cam.z;
    cam.ty = sy - ly * cam.z;
    clampPan();
    setSmooth(smooth);
    apply();
    userZoomed = cam.z > MIN_ZOOM + 0.001;
  }

  // Initial / Reset view: 1.0x showing the whole town inside the mobile frame
  function showOverview(smooth) {
    if (!ready()) return false;
    cam.z = MIN_ZOOM;
    userZoomed = false;
    cam.tx = 0;
    cam.ty = 0;
    setSmooth(smooth);
    apply();
    hasCentered = true;
    return true;
  }

  function relayout() {
    if (!layer || !board) return;
    if (!isMobileMode()) {
      applyDesktopReset();
      return;
    }
    if (!hasCentered || !userZoomed) {
      showOverview(false);
      return;
    }
    var prevW = cam.lw;
    var prevH = cam.lh;
    var cxPct = prevW ? ((cam.W / 2 - cam.tx) / (prevW * cam.z)) * 100 : focusPt.x;
    var cyPct = prevH ? ((cam.H / 2 - cam.ty) / (prevH * cam.z)) * 100 : focusPt.y;
    if (!measure()) return;
    centerOn(cxPct, cyPct, false);
  }

  function localPoint(e) {
    var rect = board.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function pointerIds() {
    return Object.keys(pointers);
  }

  function startPan(pt, alreadyMoved) {
    gesture = { type: 'pan', sx: pt.x, sy: pt.y, tx0: cam.tx, ty0: cam.ty, moved: Boolean(alreadyMoved) };
  }

  function startPinch() {
    var ids = pointerIds();
    var a = pointers[ids[0]];
    var b = pointers[ids[1]];
    var mx = (a.x + b.x) / 2;
    var my = (a.y + b.y) / 2;
    gesture = {
      type: 'pinch',
      dist0: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      z0: cam.z,
      lx: (mx - cam.tx) / cam.z,
      ly: (my - cam.ty) / cam.z
    };
    lastTap = null;
    markDragged();
  }

  function markDragged() {
    suppressClick = true;
    if (suppressTimer) {
      clearTimeout(suppressTimer);
      suppressTimer = null;
    }
    if (board) board.classList.add('is-dragging');
  }

  function armClickSuppressRelease() {
    if (suppressTimer) clearTimeout(suppressTimer);
    suppressTimer = setTimeout(function () {
      suppressTimer = null;
      suppressClick = false;
    }, 80);
  }

  function onPointerDown(e) {
    if (!isMobileMode()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target && e.target.closest && e.target.closest('.map-cam-ctrl')) return;
    if (!ready()) return;
    setSmooth(false);
    pointers[e.pointerId] = localPoint(e);
    var count = pointerIds().length;
    if (count === 1) {
      startPan(pointers[e.pointerId], false);
    } else if (count === 2) {
      startPinch();
    }
  }

  function onPointerMove(e) {
    if (!isMobileMode()) return;
    if (!pointers[e.pointerId] || !gesture) return;
    pointers[e.pointerId] = localPoint(e);

    if (gesture.type === 'pan') {
      var pt = pointers[e.pointerId];
      var dx = pt.x - gesture.sx;
      var dy = pt.y - gesture.sy;
      if (!gesture.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
        gesture.moved = true;
        lastTap = null;
        markDragged();
        try {
          board.setPointerCapture(e.pointerId);
        } catch (err) {
          // Ignore capture errors
        }
      }
      if (gesture.moved) {
        cam.tx = gesture.tx0 + dx;
        cam.ty = gesture.ty0 + dy;
        clampPan();
        apply();
        if (e.cancelable) e.preventDefault();
      }
    } else if (gesture.type === 'pinch') {
      var ids = pointerIds();
      if (ids.length < 2) return;
      var a = pointers[ids[0]];
      var b = pointers[ids[1]];
      var dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      var mx = (a.x + b.x) / 2;
      var my = (a.y + b.y) / 2;
      cam.z = clampZoom(gesture.z0 * (dist / gesture.dist0));
      cam.tx = mx - gesture.lx * cam.z;
      cam.ty = my - gesture.ly * cam.z;
      clampPan();
      apply();
      userZoomed = cam.z > MIN_ZOOM + 0.001;
      if (e.cancelable) e.preventDefault();
    }
  }

  function handleTap(e, pt) {
    var onHotspot = e.target && e.target.closest && e.target.closest('.map-hotspot');
    if (onHotspot) {
      lastTap = null;
      return;
    }
    var now = Date.now();
    if (
      lastTap &&
      now - lastTap.t <= DOUBLE_TAP_MS &&
      Math.hypot(pt.x - lastTap.x, pt.y - lastTap.y) <= DOUBLE_TAP_DIST_PX
    ) {
      lastTap = null;
      if (cam.z > MIN_ZOOM + 0.25) {
        showOverview(true);
      } else {
        zoomAt(pt.x, pt.y, DOUBLE_TAP_ZOOM, true);
      }
      suppressClick = true;
      armClickSuppressRelease();
      return;
    }
    lastTap = { t: now, x: pt.x, y: pt.y };
  }

  function onPointerUp(e) {
    if (!pointers[e.pointerId]) return;
    var upPt = pointers[e.pointerId];
    var wasTap = gesture && gesture.type === 'pan' && !gesture.moved && pointerIds().length === 1;
    delete pointers[e.pointerId];
    try {
      if (board.hasPointerCapture && board.hasPointerCapture(e.pointerId)) {
        board.releasePointerCapture(e.pointerId);
      }
    } catch (err) {
      // Ignore release errors
    }
    var ids = pointerIds();
    if (ids.length === 1) {
      startPan(pointers[ids[0]], true);
      return;
    }
    if (ids.length === 0) {
      gesture = null;
      board.classList.remove('is-dragging');
      if (isMobileMode() && wasTap && e.type === 'pointerup') handleTap(e, upPt);
      if (suppressClick) armClickSuppressRelease();
    }
  }

  function onClickCapture(e) {
    if (!suppressClick || !isMobileMode()) {
      suppressClick = false;
      return;
    }
    if (e.target && e.target.closest && e.target.closest('.map-cam-ctrl')) return;
    e.stopPropagation();
    e.preventDefault();
    suppressClick = false;
  }

  function onWheel(e) {
    if (!isMobileMode()) return;
    if (!ready()) return;
    if (e.cancelable) e.preventDefault();
    var pt = localPoint(e);
    var factor = Math.exp(-(e.deltaY || 0) * 0.0015);
    zoomAt(pt.x, pt.y, cam.z * factor, false);
  }

  function zoomByButton(factor) {
    if (!ready()) return;
    zoomAt(cam.W / 2, cam.H / 2, cam.z * factor, true);
  }

  function bindButton(id, fn) {
    var btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (!isMobileMode()) return;
      fn();
      if (LifeGrind.Audio && LifeGrind.Audio.playClick) LifeGrind.Audio.playClick();
    });
  }

  function init() {
    if (inited || typeof document === 'undefined') return;
    board = document.getElementById('town-board');
    layer = document.getElementById('map-transform-layer');
    if (!board || !layer) return;
    inited = true;

    board.addEventListener('pointerdown', onPointerDown);
    board.addEventListener('pointermove', onPointerMove, { passive: false });
    board.addEventListener('pointerup', onPointerUp);
    board.addEventListener('pointercancel', onPointerUp);
    board.addEventListener('lostpointercapture', function (e) {
      if (pointers[e.pointerId] && gesture && gesture.type === 'pan' && !gesture.moved) return;
      onPointerUp(e);
    });
    board.addEventListener('click', onClickCapture, true);
    board.addEventListener('dblclick', function (e) {
      if (isMobileMode() && e.cancelable) e.preventDefault();
    });
    board.addEventListener('wheel', onWheel, { passive: false });
    board.addEventListener('dragstart', function (e) {
      e.preventDefault();
    });

    bindButton('btn-map-recenter', function () {
      showOverview(true);
    });
    bindButton('btn-map-zoom-in', function () {
      zoomByButton(BUTTON_ZOOM_STEP);
    });
    bindButton('btn-map-zoom-out', function () {
      zoomByButton(1 / BUTTON_ZOOM_STEP);
    });

    if (typeof global.ResizeObserver === 'function') {
      new global.ResizeObserver(function () {
        relayout();
      }).observe(board);
    }
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('resize', relayout);
      global.addEventListener('orientationchange', relayout);
    }
    relayout();
  }

  LifeGrind.MapCamera = {
    MIN_ZOOM: MIN_ZOOM,
    MAX_ZOOM: MAX_ZOOM,
    DRAG_THRESHOLD_PX: DRAG_THRESHOLD_PX,
    isMobileMode: isMobileMode,
    init: init,
    focus: function (xPct, yPct, smooth) {
      focusPt.x = Number(xPct) || 50;
      focusPt.y = Number(yPct) || 50;
      if (!isMobileMode()) {
        applyDesktopReset();
        return;
      }
      if (!hasCentered || cam.z <= MIN_ZOOM + 0.001) {
        showOverview(false);
        return;
      }
      centerOn(focusPt.x, focusPt.y, smooth);
    },
    reset: function () {
      if (!isMobileMode()) {
        applyDesktopReset();
        return;
      }
      showOverview(true);
    },
    zoomIn: function () {
      zoomByButton(BUTTON_ZOOM_STEP);
    },
    zoomOut: function () {
      zoomByButton(1 / BUTTON_ZOOM_STEP);
    },
    relayout: relayout,
    getState: function () {
      return {
        mode: isMobileMode() ? 'mobile' : 'pc',
        tx: cam.tx,
        ty: cam.ty,
        zoom: cam.z,
        fitZoom: MIN_ZOOM,
        minZoom: MIN_ZOOM,
        maxZoom: MAX_ZOOM,
        userZoomed: userZoomed,
        layerW: cam.lw,
        layerH: cam.lh,
        viewW: cam.W,
        viewH: cam.H
      };
    }
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
