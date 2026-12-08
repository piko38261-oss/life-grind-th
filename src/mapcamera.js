(function (global) {
  'use strict';

  // Map Camera: Touch Pan, Pinch-to-Zoom, Mouse Drag / Wheel Zoom, Drag Threshold, Auto-Center
  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});

  var MAP_RATIO = 2752 / 1536;
  var MIN_ZOOM = 0.8;
  var MAX_ZOOM = 1.8;
  var DRAG_THRESHOLD_PX = 8;

  var board = null;
  var layer = null;
  var inited = false;
  var hasCentered = false;
  var cam = { tx: 0, ty: 0, z: 1, lw: 0, lh: 0, W: 0, H: 0 };
  var focusPt = { x: 50, y: 56 };
  var pointers = {};
  var gesture = null;
  var suppressClick = false;
  var suppressTimer = null;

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
    cam.lw = Math.max(W, H * MAP_RATIO);
    cam.lh = cam.lw / MAP_RATIO;
    layer.style.width = cam.lw.toFixed(2) + 'px';
    layer.style.height = cam.lh.toFixed(2) + 'px';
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
    layer.style.transform =
      'translate3d(' + cam.tx.toFixed(2) + 'px,' + cam.ty.toFixed(2) + 'px,0) scale(' + cam.z.toFixed(4) + ')';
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
    cam.tx = cam.W / 2 - (xPct / 100) * cam.lw * cam.z;
    cam.ty = cam.H / 2 - (yPct / 100) * cam.lh * cam.z;
    clampPan();
    setSmooth(smooth);
    apply();
    hasCentered = true;
    return true;
  }

  function zoomAt(sx, sy, newZ) {
    var lx = (sx - cam.tx) / cam.z;
    var ly = (sy - cam.ty) / cam.z;
    cam.z = clampZoom(newZ);
    cam.tx = sx - lx * cam.z;
    cam.ty = sy - ly * cam.z;
    clampPan();
    apply();
  }

  function relayout() {
    if (!layer) return;
    if (!hasCentered) {
      centerOn(focusPt.x, focusPt.y, false);
      return;
    }
    // Keep the same map point in the middle of the screen after resize / rotation
    var cxPct = cam.lw ? ((cam.W / 2 - cam.tx) / (cam.lw * cam.z)) * 100 : focusPt.x;
    var cyPct = cam.lh ? ((cam.H / 2 - cam.ty) / (cam.lh * cam.z)) * 100 : focusPt.y;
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
      if (e.cancelable) e.preventDefault();
    }
  }

  function onPointerUp(e) {
    if (!pointers[e.pointerId]) return;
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
      if (suppressClick) {
        // Click event fires right after pointerup; clear the guard shortly after
        suppressTimer = setTimeout(function () {
          suppressTimer = null;
          suppressClick = false;
        }, 80);
      }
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
    setSmooth(false);
    var pt = localPoint(e);
    var factor = Math.exp(-(e.deltaY || 0) * 0.0015);
    zoomAt(pt.x, pt.y, cam.z * factor);
  }

  function resetView() {
    cam.z = 1;
    centerOn(focusPt.x, focusPt.y, true);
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
    board.addEventListener('wheel', onWheel, { passive: false });
    board.addEventListener('dragstart', function (e) {
      e.preventDefault();
    });

    var resetBtn = document.getElementById('btn-map-recenter');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        resetView();
        if (LifeGrind.Audio && LifeGrind.Audio.playClick) LifeGrind.Audio.playClick();
      });
    }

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
    init: init,
    // Smoothly focus the camera on a map point (% of full map image), keeping current zoom
    focus: function (xPct, yPct, smooth) {
      focusPt.x = Number(xPct) || 50;
      focusPt.y = Number(yPct) || 56;
      if (!centerOn(focusPt.x, focusPt.y, smooth)) hasCentered = false;
    },
    reset: resetView,
    relayout: relayout,
    getState: function () {
      return { tx: cam.tx, ty: cam.ty, zoom: cam.z, layerW: cam.lw, layerH: cam.lh, viewW: cam.W, viewH: cam.H };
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
