(function (global) {
  'use strict';

  // Map Camera: Fit-to-Screen Overview, Touch Pan, Pinch / Double-Tap / Wheel / Button Zoom,
  // Drag Threshold (prevent accidental clicks) and Auto-Follow that preserves the player's zoom
  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});

  var MAP_RATIO = 2752 / 1536;
  var MAX_ZOOM = 2.0;
  var DRAG_THRESHOLD_PX = 8;
  var BUTTON_ZOOM_STEP = 1.35;
  var DOUBLE_TAP_ZOOM_STEP = 1.7;
  var DOUBLE_TAP_MS = 320;
  var DOUBLE_TAP_DIST_PX = 32;

  var board = null;
  var layer = null;
  var inited = false;
  var hasCentered = false;
  var userZoomed = false;
  // lw/lh = base (unscaled) layer size in px = full map image size at "cover" scale
  var cam = { tx: 0, ty: 0, z: 1, lw: 0, lh: 0, W: 0, H: 0, fit: 1 };
  var focusPt = { x: 50, y: 56 };
  var pointers = {};
  var gesture = null;
  var suppressClick = false;
  var suppressTimer = null;
  var lastTap = null;

  function minZoom() {
    return cam.fit;
  }

  function clampZoom(z) {
    return Math.max(minZoom(), Math.min(MAX_ZOOM, z));
  }

  function measure() {
    if (!board || !layer) return false;
    var W = board.clientWidth;
    var H = board.clientHeight;
    if (!W || !H) return false;
    cam.W = W;
    cam.H = H;
    cam.lw = Math.max(W, H * MAP_RATIO);
    cam.lh = cam.lw / MAP_RATIO;
    // fitZoom = min(viewportWidth / mapWidth, viewportHeight / mapHeight): whole town visible, never cropped
    cam.fit = Math.min(W / cam.lw, H / cam.lh, MAX_ZOOM);
    layer.style.width = cam.lw.toFixed(2) + 'px';
    layer.style.height = cam.lh.toFixed(2) + 'px';
    return true;
  }

  // Boundary clamp: if the scaled map is smaller than the viewport on an axis, center it on that axis
  function clampAxis(t, viewSize, contentSize) {
    if (contentSize <= viewSize + 0.5) return (viewSize - contentSize) / 2;
    return Math.min(0, Math.max(viewSize - contentSize, t));
  }

  function clampPan() {
    cam.tx = clampAxis(cam.tx, cam.W, cam.lw * cam.z);
    cam.ty = clampAxis(cam.ty, cam.H, cam.lh * cam.z);
  }

  function apply() {
    if (!layer) return;
    layer.style.transform =
      'translate3d(' + cam.tx.toFixed(2) + 'px,' + cam.ty.toFixed(2) + 'px,0) scale(' + cam.z.toFixed(4) + ')';
    if (board) {
      board.setAttribute('data-zoom-fit', cam.z <= cam.fit + 0.001 ? '1' : '0');
    }
  }

  function setSmooth(on) {
    if (layer) layer.classList.toggle('is-smooth', Boolean(on));
  }

  function ready() {
    if (!inited) init();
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
    userZoomed = cam.z > cam.fit + 0.001;
  }

  // Overview: zoom = fitZoom, map centered horizontally and vertically
  function showOverview(smooth) {
    if (!ready()) return false;
    cam.z = cam.fit;
    userZoomed = false;
    cam.tx = (cam.W - cam.lw * cam.z) / 2;
    cam.ty = (cam.H - cam.lh * cam.z) / 2;
    clampPan();
    setSmooth(smooth);
    apply();
    hasCentered = true;
    return true;
  }

  function relayout() {
    if (!layer) return;
    if (!hasCentered) {
      showOverview(false);
      return;
    }
    var prevW = cam.lw;
    var prevH = cam.lh;
    var cxPct = prevW ? ((cam.W / 2 - cam.tx) / (prevW * cam.z)) * 100 : focusPt.x;
    var cyPct = prevH ? ((cam.H / 2 - cam.ty) / (prevH * cam.z)) * 100 : focusPt.y;
    if (!measure()) return;
    if (!userZoomed) {
      showOverview(false);
      return;
    }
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
    // Click fires right after pointerup; clear the guard shortly after
    suppressTimer = setTimeout(function () {
      suppressTimer = null;
      suppressClick = false;
    }, 80);
  }

  function onPointerDown(e) {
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
          // Ignore capture errors on older browsers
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
      userZoomed = cam.z > cam.fit + 0.001;
      if (e.cancelable) e.preventDefault();
    }
  }

  // Double-tap on an empty map area (not on a building) zooms in at that point; at max zoom it returns to overview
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
      if (cam.z >= MAX_ZOOM - 0.01) {
        showOverview(true);
      } else {
        zoomAt(pt.x, pt.y, cam.z * DOUBLE_TAP_ZOOM_STEP, true);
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
      if (wasTap && e.type === 'pointerup') handleTap(e, upPt);
      if (suppressClick) armClickSuppressRelease();
    }
  }

  function onClickCapture(e) {
    if (!suppressClick) return;
    if (e.target && e.target.closest && e.target.closest('.map-cam-ctrl')) return;
    e.stopPropagation();
    e.preventDefault();
    suppressClick = false;
  }

  function onWheel(e) {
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
      if (e.cancelable) e.preventDefault();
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
    MAX_ZOOM: MAX_ZOOM,
    DRAG_THRESHOLD_PX: DRAG_THRESHOLD_PX,
    init: init,
    // Follow a map point (% of full map image). Never changes the zoom chosen by the player.
    // The very first call shows the fit-to-screen overview instead.
    focus: function (xPct, yPct, smooth) {
      focusPt.x = Number(xPct) || 50;
      focusPt.y = Number(yPct) || 56;
      if (!hasCentered) {
        showOverview(false);
        return;
      }
      centerOn(focusPt.x, focusPt.y, smooth);
    },
    reset: function () {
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
        tx: cam.tx,
        ty: cam.ty,
        zoom: cam.z,
        fitZoom: cam.fit,
        minZoom: cam.fit,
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
