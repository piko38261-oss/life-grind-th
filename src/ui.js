(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});

  var toastTimer = null;
  var activePos = { x: 19, y: 47 };
  var isAnimatingMove = false;
  var lastCameraKey = '';
  var animState = { active: false, rafId: null, landingTimer: null, x: 19, y: 47 };
  var TOWN_MAP_RATIO = 2752 / 1536;
  var TOWN_MAP_OBJ_X = 0.5;
  var TOWN_MAP_OBJ_Y = 0.56;

  function projectMapCoord(xPct, yPct, clampMode, boardDims) {
    var board = !boardDims && typeof document !== 'undefined' ? document.getElementById('town-board') : null;
    var w = boardDims ? Number(boardDims.w) || 0 : board ? board.clientWidth : 0;
    // Pan/Zoom layer matches the full map image ratio, so % coordinates map 1:1 onto it
    if (!boardDims && typeof document !== 'undefined' && document.getElementById('map-transform-layer')) {
      return { x: xPct, y: yPct };
    }
    var h = boardDims ? Number(boardDims.h) || 0 : board ? board.clientHeight : 0;
    if (w <= 0 || h <= 0) {
      return { x: xPct, y: yPct };
    }

    var boardRatio = w / h;
    var projX = xPct;
    var projY = yPct;

    if (boardRatio > TOWN_MAP_RATIO) {
      var renderH = w / TOWN_MAP_RATIO;
      var offsetY = (renderH - h) * TOWN_MAP_OBJ_Y;
      projY = (((yPct / 100) * renderH - offsetY) / h) * 100;
    } else if (boardRatio < TOWN_MAP_RATIO) {
      var renderW = h * TOWN_MAP_RATIO;
      var offsetX = (renderW - w) * TOWN_MAP_OBJ_X;
      projX = (((xPct / 100) * renderW - offsetX) / w) * 100;
    }

    if (clampMode === 'hotspot') {
      projX = Math.max(6, Math.min(94, projX));
      projY = Math.max(11, Math.min(89, projY));
    } else if (clampMode === 'pawn') {
      projX = Math.max(5, Math.min(95, projX));
      projY = Math.max(18, Math.min(96, projY));
    }

    return { x: projX, y: projY };
  }

  function syncAnimatingFlag() {
    isAnimatingMove = Boolean(animState.active);
  }

  // Road Waypoint Graph on assets/town-map.png (% coordinates)
  var ROAD_NODES = {
    dorm: { x: 19, y: 47 },
    university: { x: 54, y: 34 },
    mall: { x: 78, y: 52 },
    jobcenter: { x: 48, y: 63 },
    market: { x: 25, y: 83 },
    mookata: { x: 48, y: 85 },
    bank: { x: 81, y: 80 },
    w_dorm_road: { x: 27, y: 41 },
    w_north_west: { x: 36, y: 31.5 },
    w_uni_road: { x: 45, y: 36.5 },
    w_uni_bridge_w: { x: 59, y: 36 },
    w_uni_bridge_e: { x: 64.5, y: 38.5 },
    w_mall_bend: { x: 62, y: 44 },
    w_mall_ave: { x: 71, y: 49.5 },
    w_mall_east: { x: 90, y: 56 },
    w_west_mid: { x: 32, y: 56 },
    w_center_cross: { x: 52, y: 68 },
    w_south_west: { x: 34, y: 88 },
    w_canal_bridge: { x: 66, y: 72 },
    w_south_east: { x: 76, y: 85 }
  };

  var ROAD_CHAINS = [
    ['dorm', 'w_dorm_road', 'w_north_west', 'w_uni_road', 'university'],
    ['dorm', 'w_west_mid'],
    ['university', 'w_uni_bridge_w', 'w_uni_bridge_e', 'w_mall_bend', 'w_mall_ave', 'mall'],
    ['mall', 'w_mall_east', 'bank'],
    ['bank', 'w_south_east', 'w_canal_bridge', 'w_center_cross'],
    ['w_north_west', 'w_west_mid', 'jobcenter', 'w_center_cross'],
    ['w_west_mid', 'market', 'w_south_west', 'mookata', 'w_center_cross']
  ];

  var ROAD_ADJ = {};
  (function buildRoadGraph() {
    Object.keys(ROAD_NODES).forEach(function (id) {
      ROAD_ADJ[id] = [];
    });
    ROAD_CHAINS.forEach(function (chain) {
      for (var i = 0; i < chain.length - 1; i++) {
        var a = chain[i];
        var b = chain[i + 1];
        if (ROAD_ADJ[a].indexOf(b) === -1) ROAD_ADJ[a].push(b);
        if (ROAD_ADJ[b].indexOf(a) === -1) ROAD_ADJ[b].push(a);
      }
    });
  })();

  function normalizeNodeId(id) {
    if (id === 'uni') return 'university';
    if (id === 'job') return 'jobcenter';
    return id;
  }

  function findRoadPath(fromId, toId) {
    var start = normalizeNodeId(fromId);
    var goal = normalizeNodeId(toId);
    if (!ROAD_NODES[start] || !ROAD_NODES[goal]) return [];
    if (start === goal) return [start];

    var queue = [[start]];
    var visited = {};
    visited[start] = true;

    while (queue.length > 0) {
      var path = queue.shift();
      var last = path[path.length - 1];
      var neighbors = ROAD_ADJ[last] || [];
      for (var i = 0; i < neighbors.length; i++) {
        var next = neighbors[i];
        if (visited[next]) continue;
        visited[next] = true;
        var nextPath = path.concat([next]);
        if (next === goal) return nextPath;
        queue.push(nextPath);
      }
    }
    return [start, goal];
  }

  function spawnDustPuff(xPct, yPct, facingLeft) {
    var layer = document.getElementById('map-dust-layer');
    if (!layer) return;
    var puff = document.createElement('span');
    puff.className = 'road-dust-puff' + (facingLeft ? ' dir-left' : '');
    var offsetX = facingLeft ? 1.8 : -1.8;
    puff.style.left = (xPct + offsetX).toFixed(2) + '%';
    puff.style.top = (yPct + 0.6).toFixed(2) + '%';
    puff.innerHTML =
      '<svg viewBox="0 0 36 26" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<path d="M10 22 C4 22, 2 15, 7 12 C6 6, 14 3, 19 8 C24 5, 31 9, 29 15 C33 17, 31 22, 25 22 Z" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M9 19 C13 20.5, 22 20.5, 26 19" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>';
    layer.appendChild(puff);
    setTimeout(function () {
      if (puff.parentNode) puff.parentNode.removeChild(puff);
    }, 450);
  }

  var uiState = {
    locationModalOpen: false,
    activeTabId: null,
    selectedItemKey: null,
    hoveredLocationId: null,
    notebookView: 'quest',
    speech: { text: '', tone: 'normal' }
  };

  function setHoveredLocation(locId) {
    uiState.hoveredLocationId = locId || null;
    var nodesWrap = document.getElementById('map-nodes');
    if (!nodesWrap) return;
    if (nodesWrap.classList) {
      nodesWrap.classList.toggle('has-hover', Boolean(uiState.hoveredLocationId));
    }
    if (typeof nodesWrap.querySelectorAll === 'function') {
      var hotspots = nodesWrap.querySelectorAll('.map-hotspot');
      for (var i = 0; i < hotspots.length; i++) {
        var el = hotspots[i];
        var isMatch = el.getAttribute('data-move-loc') === uiState.hoveredLocationId;
        el.classList.toggle('is-hovered', isMatch);
      }
    }
  }

  function icon(key, size) {
    return LifeGrind.Icons.getComicIcon(key, size || 18);
  }

  function formatMoney(n) {
    var num = Math.round(n);
    return (num < 0 ? '-฿' : '฿') + Math.abs(num).toLocaleString('en-US');
  }

  function formatCompactMoney(n) {
    var num = Math.max(0, Math.round(n));
    if (num >= 1000) {
      var k = num / 1000;
      var txt = Number.isInteger(k) ? String(k) : k.toFixed(1).replace(/\.0$/, '');
      return '฿' + txt + 'k';
    }
    return '฿' + num;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(message, tone, iconKey) {
    var container = document.getElementById('toast-container');
    if (!container) return;

    var chosenIcon = iconKey || (tone === 'error' ? 'warn' : 'sparkle');
    var el = document.createElement('div');
    el.className = 'toast' + (tone ? ' toast-' + tone : '');
    el.innerHTML =
      '<span class="ci">' +
      icon(chosenIcon, 18) +
      '</span><span>' +
      escapeHtml(message) +
      '</span>';
    container.innerHTML = '';
    container.appendChild(el);

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3400);
  }

  function openModal(id) {
    var el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(id) {
    var el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  function setNpcSpeech(locId, mode, customText) {
    var loc = LifeGrind.DATA.LOCATIONS_MAP[locId];
    if (!loc) return;
    var text = customText || (loc.speeches && loc.speeches[mode]) || loc.tagline;
    uiState.speech = {
      text: text,
      tone: mode === 'success' ? 'success' : mode === 'error' ? 'error' : 'normal'
    };
  }

  function getSyncedTurnClock(gameState) {
    var active = LifeGrind.State.getActivePlayer(gameState);
    var sc = gameState && gameState.syncedClock;
    var mins =
      active && active.currentMinutes != null
        ? active.currentMinutes
        : sc && typeof sc.rawMinutes === 'number'
        ? sc.rawMinutes
        : sc && typeof sc.timeMinutes === 'number'
        ? sc.timeMinutes
        : (gameState && gameState.currentMinutes != null ? gameState.currentMinutes : 480);
    var dow =
      active && active.dayOfWeek != null
        ? active.dayOfWeek
        : sc && typeof sc.dayOfWeek === 'number'
        ? sc.dayOfWeek
        : (gameState && gameState.dayOfWeek) || 1;
    var wk =
      active && active.week != null
        ? active.week
        : sc && typeof sc.week === 'number'
        ? sc.week
        : (gameState && gameState.week) || 1;
    if (sc && typeof sc.timeMinutes === 'number' && (!active || !sc.activePlayerId || sc.activePlayerId === active.id)) {
      mins = typeof sc.rawMinutes === 'number' ? sc.rawMinutes : sc.timeMinutes;
      if (typeof sc.dayOfWeek === 'number') dow = sc.dayOfWeek;
      if (typeof sc.week === 'number') wk = sc.week;
    }
    var absDay = (wk - 1) * 7 + dow;
    return {
      timeMinutes: mins,
      dayOfWeek: dow,
      week: wk,
      dayNum: (gameState && gameState.totalDays) || (sc && sc.totalDays) || absDay
    };
  }

  function renderHUD(gameState, viewerCtx) {
    var State = LifeGrind.State;
    var ctx = viewerCtx || {};
    var activePlayer = State.getActivePlayer(gameState);
    if (!activePlayer) return;
    var viewPlayer = (ctx.viewerPlayerId && State.getPlayerById(gameState, ctx.viewerPlayerId)) || activePlayer;
    var isMyTurn = ctx.isMyTurn !== undefined ? Boolean(ctx.isMyTurn) : true;
    var awaitingHandoff = Boolean(ctx.awaitingHandoff);
    var turnTransitioning = Boolean(ctx.turnTransitioning);
    var pendingTwist = Boolean(ctx.pendingLifeTwist);
    var locked = !isMyTurn || awaitingHandoff || turnTransitioning || pendingTwist;
    var viewGoals = State.getGoals(viewPlayer, gameState);
    var turnClock = getSyncedTurnClock(gameState);
    var period = State.getTimePeriod(turnClock.timeMinutes);

    // Topbar Turn Status, Room Badge, Simple Queue (No Stats) & Current Building Button
    var turnBanner = document.getElementById('topbar-turn-banner');
    var turnTextEl = document.getElementById('topbar-turn-text');
    if (turnBanner) {
      turnBanner.classList.toggle('is-my-turn', !locked);
      turnBanner.classList.toggle('is-waiting-turn', locked);
    }
    if (turnTextEl) {
      turnTextEl.textContent = turnTransitioning
        ? 'กำลังจบเทิร์นและส่งคิวให้ผู้เล่นคนถัดไป...'
        : pendingTwist
        ? 'ถึงรอบการ์ดสุ่มชะตาชีวิต! กดเปิดการ์ดก่อนเริ่มเทิร์นนี้'
        : !locked
        ? 'เทิร์นของคุณ (' + activePlayer.name + ') — คลิกอาคารเพื่อเดิน & ทำกิจกรรม!'
        : 'กำลังเป็นเทิร์นของ ' + activePlayer.name + '... (กรุณารอคิว)';
    }

    var roomBadgeEl = document.getElementById('topbar-room-badge');
    if (roomBadgeEl) {
      roomBadgeEl.textContent = ctx.roomCode
        ? (ctx.roomMode === 'firebase' ? 'ONLINE #' : 'LOCAL #') + ctx.roomCode
        : 'LOCAL';
    }

    var queueEl = document.getElementById('topbar-turn-queue');
    if (queueEl && Array.isArray(gameState.players)) {
      queueEl.innerHTML = gameState.players
        .map(function (pl, idx) {
          var isCur = idx === gameState.currentPlayerIndex;
          var theme = LifeGrind.Avatar
            ? LifeGrind.Avatar.getBgTheme(pl.appearance && pl.appearance.bgColor)
            : { pin: '#38bdf8', text: '#1b1b22' };
          return (
            '<span class="turn-queue-chip' +
            (isCur ? ' is-current-turn' : '') +
            '" title="ลำดับคิวที่ ' +
            (idx + 1) +
            '">' +
            '<span class="turn-queue-dot" style="background:' +
            theme.pin +
            ';"></span>' +
            '<span class="turn-queue-name">' +
            escapeHtml(pl.name) +
            '</span>' +
            '</span>'
          );
        })
        .join('');
    }

    var topClockPill = document.getElementById('topbar-clock-pill');
    var topClockIcon = document.getElementById('topbar-clock-icon');
    var topClockText = document.getElementById('topbar-clock-text');
    if (topClockPill) {
      topClockPill.className = 'topbar-clock-pill period-' + period.id;
    }
    if (topClockIcon) {
      topClockIcon.innerHTML = icon(period.icon, 14);
    }
    if (topClockText) {
      topClockText.textContent =
        'วันที่ ' +
        turnClock.dayNum +
        ' (' +
        State.getDayName(turnClock.dayOfWeek) +
        ') • ' +
        State.formatTime(turnClock.timeMinutes);
    }

    var statusBadgesEl = document.getElementById('topbar-status-badges');
    if (statusBadgesEl) {
      var stList = Array.isArray(viewPlayer.statuses) ? viewPlayer.statuses : [];
      var stMap = State.STATUS_EFFECTS_MAP || {};
      statusBadgesEl.innerHTML = stList
        .map(function (sid) {
          var st = stMap[sid];
          if (!st) return '';
          return (
            '<button type="button" class="status-badge-btn tone-' +
            escapeHtml(st.tone || 'danger') +
            '" data-status-info-id="' +
            escapeHtml(st.id) +
            '" title="' +
            escapeHtml(st.name + ': ' + st.effectText) +
            '">' +
            '<span class="ci">' +
            icon(st.icon || 'warn', 13) +
            '</span><span>' +
            escapeHtml(st.shortName || st.name) +
            '</span></button>'
          );
        })
        .join('');
    }

    var lottoPillEl = document.getElementById('topbar-lottery-pill');
    if (lottoPillEl) {
      var viewTickets = Array.isArray(viewPlayer.lotteryTickets) ? viewPlayer.lotteryTickets : [];
      if (viewTickets.length > 0) {
        lottoPillEl.classList.remove('hidden');
        lottoPillEl.innerHTML =
          '<span class="ci">' +
          icon('lottery', 13) +
          '</span><span>หวย: ' +
          escapeHtml(viewTickets.join(', ')) +
          ' (' +
          viewTickets.length +
          '/' +
          (State.CONSTANTS.LOTTERY_MAX_TICKETS_PER_DRAW || 3) +
          ')</span>';
      } else {
        lottoPillEl.classList.add('hidden');
        lottoPillEl.innerHTML = '';
      }
    }

    var curLoc = LifeGrind.DATA.LOCATIONS_MAP[activePlayer.location];
    var curLocStat = State.getLocationStatus(
      activePlayer.location,
      turnClock.timeMinutes,
      turnClock.dayOfWeek
    );
    var topLocEl = document.getElementById('topbar-current-loc');
    var topOpenBtn = document.getElementById('btn-open-current-loc');
    if (topLocEl && curLoc) {
      var locHoursShort = curLocStat.open
        ? curLocStat.shortHours || '24 ชม.'
        : curLocStat.badge;
      topLocEl.textContent = curLoc.name + ' (' + locHoursShort + ')';
    }
    if (topOpenBtn) {
      topOpenBtn.disabled = locked || !curLocStat.open;
    }

    var savingsBtn = document.getElementById('btn-savings');
    if (savingsBtn) {
      var savingsBlocked = Boolean(
        (viewPlayer.cardEffects && viewPlayer.cardEffects.blockSavingsSpyThisTurn) ||
          State.hasStatus(viewPlayer, 'no_internet')
      );
      savingsBtn.disabled = !gameState || !gameState.started;
      savingsBtn.classList.toggle('is-blocked', savingsBlocked);
      savingsBtn.title = savingsBlocked
        ? 'มือถือพัง/เน็ตหมด! กดส่องเงินเก็บเพื่อนไม่ได้ในเทิร์นนี้'
        : 'ส่องยอดเงินเก็บของเพื่อนทุกคนในห้อง';
    }

    // Character Card (Bottom Left) — Strictly Personal View Only
    var charCard = document.getElementById('hud-char-card');
    if (charCard) {
      charCard.classList.remove('is-ai');
      if (LifeGrind.Avatar && viewPlayer.appearance) {
        var cardTheme = LifeGrind.Avatar.getBgTheme(viewPlayer.appearance.bgColor);
        charCard.style.setProperty('--player-card-tint', cardTheme.bg);
      }
    }

    var charImg = document.getElementById('hud-char-img');
    var svgFallback = document.getElementById('hud-char-svg-fallback');
    if (LifeGrind.Avatar) {
      var targetAp = viewPlayer.appearance;
      var apHash = 'viewer|' + viewPlayer.id + '|' + JSON.stringify(targetAp || {});
      if (charImg) {
        charImg.classList.add('hidden');
        charImg.dataset.actorKey = viewPlayer.id;
      }
      if (svgFallback && svgFallback.dataset.apHash !== apHash) {
        svgFallback.dataset.apHash = apHash;
        svgFallback.innerHTML = LifeGrind.Avatar.renderCustomAvatarSVG(targetAp, 64);
      }
      if (svgFallback) svgFallback.classList.remove('hidden');
    }

    document.getElementById('hud-char-name').textContent = viewPlayer.name;

    var starValEl = document.getElementById('hud-star-val');
    if (starValEl) {
      starValEl.textContent = (viewGoals.starScore || 0).toLocaleString('en-US');
    }

    var mood = State.getMoodState(viewPlayer);
    var thermoEl = document.getElementById('mood-thermometer');
    var thermoFill = document.getElementById('mood-thermo-fill');
    var thermoBulb = document.getElementById('mood-thermo-bulb');
    var thermoVal = document.getElementById('mood-thermo-val');
    if (thermoEl) {
      thermoEl.title =
        'ปรอทวัดอารมณ์ ' + mood.score + '% (' + mood.label + ' • ' + mood.expNote + ')';
    }
    if (thermoFill) {
      thermoFill.style.height = mood.score + '%';
      thermoFill.style.background = mood.color;
    }
    if (thermoBulb) {
      thermoBulb.style.background = mood.color;
    }
    if (thermoVal) {
      thermoVal.textContent = String(mood.score);
    }

    var jobObj = viewPlayer.jobId ? LifeGrind.DATA.JOBS_MAP[viewPlayer.jobId] : null;
    document.getElementById('hud-job-mini').innerHTML =
      '<span class="ci">' +
      icon(jobObj ? jobObj.icon : 'briefcase', 14) +
      '</span> ' +
      escapeHtml(jobObj ? jobObj.title : 'ยังว่างงาน');

    var jobExpPct = Math.max(0, Math.min(100, Math.round(viewPlayer.jobExp || 0)));
    var jobLvEl = document.getElementById('hud-job-lv');
    if (jobLvEl) jobLvEl.textContent = 'Lv.' + (1 + (viewPlayer.jobPromoCount || 0));
    var jobExpBar = document.getElementById('hud-job-exp-bar');
    if (jobExpBar) jobExpBar.style.width = jobExpPct + '%';
    var jobExpTxt = document.getElementById('hud-job-exp-txt');
    if (jobExpTxt) jobExpTxt.textContent = 'EXP ' + jobExpPct + '%';

    var cashEl = document.getElementById('hud-cash');
    cashEl.innerHTML =
      '<span class="ci">' +
      icon('cash', 14) +
      '</span> ' +
      escapeHtml(formatMoney(viewPlayer.cash));
    cashEl.className = 'cash-pill' + (viewPlayer.cash < 0 ? ' negative' : '');

    document.getElementById('hud-bank').innerHTML =
      '<span class="ci">' + icon('bank', 14) + '</span> ' + escapeHtml(formatMoney(viewPlayer.bank));
    document.getElementById('hud-edu-mini').innerHTML =
      '<span class="ci">' + icon('grad_cap', 14) + '</span> ' + Math.round(viewPlayer.education) + '%';

    document.getElementById('hud-happy-bar').style.width = viewPlayer.happiness + '%';
    document.getElementById('hud-happy-val').textContent = Math.round(viewPlayer.happiness) + '%';

    document.getElementById('hud-food-bar').style.width = viewPlayer.food + '%';
    document.getElementById('hud-food-val').textContent = Math.round(viewPlayer.food) + '%';

    var healthPct = Math.max(0, Math.min(100, Math.round(viewPlayer.health != null ? viewPlayer.health : 100)));
    var healthBar = document.getElementById('hud-health-bar');
    if (healthBar) {
      healthBar.style.width = healthPct + '%';
      healthBar.className = 'comic-fill fill-health' + (healthPct <= 30 ? ' danger' : '');
    }
    var healthVal = document.getElementById('hud-health-val');
    if (healthVal) healthVal.textContent = healthPct + '%';

    var energyPct = Math.max(0, Math.min(100, Math.round(viewPlayer.energy != null ? viewPlayer.energy : 100)));
    var energyBar = document.getElementById('hud-energy-bar');
    if (energyBar) {
      energyBar.style.width = energyPct + '%';
      energyBar.className = 'comic-fill fill-energy' + (energyPct <= 20 ? ' danger' : '');
    }
    var energyVal = document.getElementById('hud-energy-val');
    if (energyVal) energyVal.textContent = energyPct + '%';

    var stockEl = document.getElementById('hud-food-stock');
    stockEl.textContent = 'เสบียง: ' + viewPlayer.foodStock + ' กล่อง';
    stockEl.className =
      'stock-tag' + (viewPlayer.foodStock === 0 && viewPlayer.food < 80 ? ' warn' : '');

    // Analog 24h Dual-Hand Wristwatch & Digital Clock (Synced Active Turn Clock & Atmosphere)
    var curMin = turnClock.timeMinutes;
    var curDay = turnClock.dayOfWeek;
    var curWeek = turnClock.week;
    var hours24 = Math.floor((((curMin % 1440) + 1440) % 1440) / 60);
    var mins60 = ((curMin % 60) + 60) % 60;

    var townBoard = document.getElementById('town-board');
    if (townBoard) {
      townBoard.setAttribute('data-time-period', period.id);
    }

    var circumference = 2 * Math.PI * 22.5;
    var dayRatio = Math.max(0, Math.min(1, ((curMin % 1440) + 1440) % 1440 / 1440));
    var ring = document.getElementById('hud-clock-ring');
    if (ring) {
      ring.style.strokeDashoffset = (circumference * (1 - dayRatio)).toFixed(2);
      ring.style.stroke =
        period.id === 'night'
          ? '#3b82f6'
          : period.id === 'evening'
          ? '#fb923c'
          : period.id === 'morning'
          ? '#f59e0b'
          : '#22c55e';
    }
    var hourHand = document.getElementById('hud-clock-hour-hand');
    if (hourHand) {
      var hourDeg = (((hours24 % 12) + mins60 / 60) * 30).toFixed(1);
      hourHand.setAttribute('transform', 'rotate(' + hourDeg + ' 42 49)');
    }
    var minHand = document.getElementById('hud-clock-min-hand');
    if (minHand) {
      var minDeg = (mins60 * 6).toFixed(1);
      minHand.setAttribute('transform', 'rotate(' + minDeg + ' 42 49)');
    }

    var digitalEl = document.getElementById('hud-digital-time');
    if (digitalEl) {
      digitalEl.textContent = State.formatTime(curMin) + ' • ' + State.getDayName(curDay);
    }
    var periodEl = document.getElementById('hud-time-period');
    if (periodEl) {
      periodEl.className = 'time-period-badge period-' + period.id;
      periodEl.innerHTML = '<span class="ci">' + icon(period.icon, 13) + '</span> ' + escapeHtml(period.label);
    }

    var winMode = gameState.settings && gameState.settings.winMode;
    var maxDays = gameState.settings && gameState.settings.maxDays;
    var weekEl = document.getElementById('hud-week');
    if (winMode === 'sprint_14days' && maxDays) {
      weekEl.textContent = 'วันที่ ' + Math.min(gameState.totalDays || 1, maxDays) + '/' + maxDays;
      weekEl.title = 'สัปดาห์ที่ ' + curWeek + ' (โหมดแข่ง 14 วัน)';
    } else {
      weekEl.textContent = 'สัปดาห์ที่ ' + curWeek;
      weekEl.title = '';
    }

    var weeksUntilRent =
      State.CONSTANTS.RENT_INTERVAL - ((curWeek - 1) % State.CONSTANTS.RENT_INTERVAL);
    var rentEl = document.getElementById('hud-rent');
    if ((viewPlayer.rentDebt || 0) > 0) {
      rentEl.innerHTML =
        '<span class="ci">' +
        icon('warn', 13) +
        '</span> ค้างค่าเช่า ' +
        formatMoney(viewPlayer.rentDebt) +
        ' (หักงาน 30%)';
      rentEl.className = 'rent-badge danger';
    } else if (weeksUntilRent === 1 && curDay >= 5) {
      rentEl.innerHTML =
        '<span class="ci">' + icon('warn', 13) + '</span> ค่าเช่า ฿3,000 อาทิตย์นี้!';
      rentEl.className = 'rent-badge danger';
    } else {
      rentEl.textContent = 'ค่าเช่า: อีก ' + weeksUntilRent + ' สัปดาห์';
      rentEl.className = 'rent-badge';
    }

    var endDayBtn = document.getElementById('btn-end-day');
    if (endDayBtn) {
      endDayBtn.disabled = locked;
    }

    var bpBtn = document.getElementById('btn-backpack');
    var bpBadge = document.getElementById('hud-backpack-badge');
    var bpCount = State.getBackpackCount(viewPlayer);
    if (bpBadge) bpBadge.textContent = String(bpCount);
    if (bpBtn) {
      bpBtn.disabled = locked;
      bpBtn.classList.toggle('has-items', bpCount > 0);
      bpBtn.classList.toggle('has-buff', Boolean(viewPlayer.doublePayActive));
    }

    var cardsBtn = document.getElementById('btn-cards');
    var cardsBadge = document.getElementById('hud-cards-badge');
    var handCount = Array.isArray(viewPlayer.cards) ? viewPlayer.cards.length : 0;
    var maxCards = LifeGrind.Cards ? LifeGrind.Cards.MAX_HAND_SIZE : 5;
    if (cardsBadge) cardsBadge.textContent = handCount + '/' + maxCards;
    if (cardsBtn) {
      var fx = viewPlayer.cardEffects || {};
      var hasCardBuff = Boolean(
        fx.freeTravelThisTurn ||
          fx.doubleNextWorkOrStudy ||
          (gameState.marketSaleOwnerId && (gameState.marketSaleDiscount || 0) > 0)
      );
      cardsBtn.disabled = awaitingHandoff || turnTransitioning;
      cardsBtn.classList.toggle('has-items', handCount > 0);
      cardsBtn.classList.toggle('has-buff', hasCardBuff);
    }

    var travel = State.getTravelInfo(viewPlayer, curMin);
    var transportEl = document.getElementById('hud-transport');
    if (travel.bypassedRushHour) {
      transportEl.className = 'transport-badge';
      transportEl.innerHTML = '<span class="ci">' + icon('motorcycle', 13) + '</span> 30 น. (บิด!)';
    } else {
      transportEl.className = 'transport-badge';
      transportEl.innerHTML =
        '<span class="ci">' +
        icon(travel.hasMoto ? 'motorcycle' : 'walk', 13) +
        '</span> ' +
        travel.label;
    }

    var soundApi = LifeGrind.Sound || LifeGrind.Audio;
    if (typeof syncSoundToggleButtons === 'function') syncSoundToggleButtons();
    else if (soundApi) {
      var muted = soundApi.isMuted();
      var muteBtnEl = document.getElementById('btn-mute');
      if (muteBtnEl) {
        muteBtnEl.innerHTML =
          '<span class="ci">' +
          icon(muted ? 'sound_off' : 'sound_on', 16) +
          '</span><span>' +
          (muted ? 'OFF' : 'ON') +
          '</span>';
      }
    }

    // Spiral Notebook (Bottom Right — Personal Goals & Quest Only)
    document.getElementById('hud-goals-pct').textContent = viewGoals.avgPct + '%';
    document.getElementById('nb-money-bar').style.width = viewGoals.moneyPct + '%';
    document.getElementById('nb-money-txt').textContent =
      formatCompactMoney(viewGoals.moneyTotal) + ' / ' + formatCompactMoney(viewGoals.targetMoney);
    document.getElementById('nb-happy-bar').style.width = viewGoals.happinessPct + '%';
    document.getElementById('nb-happy-txt').textContent =
      viewGoals.rawHappiness + '/' + viewGoals.targets.happiness + '%';
    document.getElementById('nb-edu-bar').style.width = viewGoals.educationPct + '%';
    document.getElementById('nb-edu-txt').textContent =
      viewGoals.rawEducation + '/' + viewGoals.targets.education + '%';
    document.getElementById('nb-career-bar').style.width = viewGoals.careerPct + '%';
    document.getElementById('nb-career-txt').textContent =
      viewGoals.rawCareer + '/' + viewGoals.targets.career + '%';

    var aq = viewPlayer.activeQuest;
    var qViewEl = document.getElementById('nb-quest-view');
    var gViewEl = document.getElementById('nb-goals-view');
    var toggleNbBtn = document.getElementById('btn-toggle-notebook');
    var nbTitleEl = document.getElementById('notebook-mode-title');

    if (aq) {
      var qIconEl = document.getElementById('nb-quest-icon');
      if (qIconEl) qIconEl.innerHTML = icon(aq.icon || 'quest', 24);
      var qTitleEl = document.getElementById('nb-quest-title');
      if (qTitleEl) qTitleEl.textContent = aq.title;
      var qProgEl = document.getElementById('nb-quest-prog');
      if (qProgEl) qProgEl.textContent = aq.progress + '/' + aq.target;
      var qDescEl = document.getElementById('nb-quest-desc');
      if (qDescEl) qDescEl.textContent = aq.desc || aq.description || '';
      var qBarEl = document.getElementById('nb-quest-bar');
      if (qBarEl) {
        qBarEl.style.width = Math.min(100, Math.round((aq.progress / Math.max(1, aq.target)) * 100)) + '%';
      }
      var qRewEl = document.getElementById('nb-quest-reward');
      if (qRewEl) {
        var rew = aq.reward || {};
        var rParts = [];
        if (rew.cash) rParts.push('+฿' + rew.cash.toLocaleString('en-US'));
        if (rew.happiness) rParts.push('สุข +' + rew.happiness + '%');
        if (rew.health) rParts.push('สุขภาพ +' + rew.health + '%');
        if (rew.career) rParts.push('งาน +' + rew.career + '%');
        qRewEl.textContent = 'รางวัล: ' + (rParts.join(' ') || 'โบนัสพิเศษ');
      }
    }

    var showingGoals = uiState.notebookView === 'goals';
    if (qViewEl && gViewEl) {
      qViewEl.classList.toggle('hidden', showingGoals);
      gViewEl.classList.toggle('hidden', !showingGoals);
    }
    if (toggleNbBtn) {
      toggleNbBtn.textContent = showingGoals ? 'ดูเควสต์' : 'ดู 4 เป้าหมาย';
    }
    if (nbTitleEl) {
      nbTitleEl.innerHTML = showingGoals
        ? '<span class="ci">' + icon('notebook', 15) + '</span> <span>เป้าหมาย 4 ด้าน</span>'
        : '<span class="ci">' + icon('quest', 15) + '</span> <span>เควสต์ปัจจุบัน</span>';
    }
  }

  function renderMap(gameState, viewerCtx) {
    var State = LifeGrind.State;
    var ctx = viewerCtx || {};
    var activePlayer = State.getActivePlayer(gameState);
    if (!activePlayer) return;

    var isMyTurn = ctx.isMyTurn !== undefined ? Boolean(ctx.isMyTurn) : true;
    var awaitingHandoff = Boolean(ctx.awaitingHandoff);
    var turnTransitioning = Boolean(ctx.turnTransitioning);
    var pendingTwist = Boolean(ctx.pendingLifeTwist);
    var mapLocked = !isMyTurn || awaitingHandoff || turnTransitioning || pendingTwist;
    var turnClock = getSyncedTurnClock(gameState);
    var travel = State.getTravelInfo(activePlayer, turnClock.timeMinutes);
    var nodesWrap = document.getElementById('map-nodes');
    var townBoard = document.getElementById('town-board');

    if (townBoard) {
      townBoard.classList.toggle('is-waiting-turn', mapLocked);
      townBoard.setAttribute('data-time-period', State.getTimePeriod(turnClock.timeMinutes).id);
    }

    var waitBanner = document.getElementById('map-waiting-banner');
    var waitText = document.getElementById('map-waiting-text');
    if (waitBanner) {
      waitBanner.classList.toggle('hidden', !mapLocked);
    }
    if (waitText) {
      waitText.textContent = turnTransitioning
        ? 'กำลังจบเทิร์นและส่งคิวให้ผู้เล่นคนถัดไป...'
        : pendingTwist
        ? 'ต้องเปิดการ์ดสุ่มชะตาชีวิตก่อนเริ่มเทิร์น!'
        : 'กำลังเป็นเทิร์นของ ' + activePlayer.name + '... กรุณารอคิว';
    }

    var html = '';
    LifeGrind.DATA.LOCATIONS.forEach(function (loc) {
      var isHere = activePlayer.location === loc.id;
      var locStat = State.getLocationStatus(loc.id, turnClock.timeMinutes, turnClock.dayOfWeek);
      var costBadge = isHere ? 'อยู่ที่นี่' : travel.label;
      var spotProj = projectMapCoord(loc.pos.x, loc.pos.y, 'hotspot');

      var isClosed = !locStat.open;
      var statusBadgeText = locStat.shortBadge || locStat.badge || (isClosed ? 'ปิด' : 'เปิด');
      var statusBadgeHtml =
        '<span class="hotspot-status-tag ' +
        (isClosed ? 'is-closed' : 'is-open') +
        '">' +
        escapeHtml(statusBadgeText) +
        '</span>';

      html +=
        '<button type="button" class="map-hotspot' +
        (isHere ? ' active' : '') +
        (isClosed ? ' hotspot-closed' : '') +
        (uiState.hoveredLocationId === loc.id ? ' is-hovered' : '') +
        '" data-move-loc="' +
        loc.id +
        '" title="' +
        escapeHtml(loc.name + ' • ' + (locStat.detail || statusBadgeText) + ' (' + costBadge + ')') +
        '" aria-label="' +
        escapeHtml(loc.name + ' (' + costBadge + ' • ' + statusBadgeText + ')') +
        '" style="left:' +
        spotProj.x.toFixed(2) +
        '%; top:' +
        spotProj.y.toFixed(2) +
        '%; width:' +
        loc.size.w +
        '%; height:' +
        loc.size.h +
        '%;">' +
        '<span class="hotspot-glow" aria-hidden="true"></span>' +
        '<span class="hotspot-pin" aria-hidden="true">' +
        icon(loc.icon, 18) +
        '</span>' +
        statusBadgeHtml +
        '</button>';
    });
    if (nodesWrap) {
      nodesWrap.innerHTML = html;
      if (nodesWrap.classList) {
        nodesWrap.classList.toggle('has-hover', Boolean(uiState.hoveredLocationId));
      }
      if (typeof nodesWrap.querySelectorAll === 'function') {
        var canHover =
          !global.matchMedia ||
          global.matchMedia('(hover: hover) and (pointer: fine)').matches;
        var hotspotEls = nodesWrap.querySelectorAll('.map-hotspot');
        for (var h = 0; h < hotspotEls.length; h++) {
          (function (btn) {
            var id = btn.getAttribute('data-move-loc');
            btn.addEventListener('mouseenter', function () {
              if (canHover) setHoveredLocation(id);
            });
            btn.addEventListener('mouseleave', function () {
              if (uiState.hoveredLocationId === id) {
                setHoveredLocation(null);
              }
            });
          })(hotspotEls[h]);
        }
      }
    }

    // Active-Turn-Only Pawn: render strictly 1 pawn for activePlayer
    var aLoc =
      ROAD_NODES[normalizeNodeId(activePlayer.location)] ||
      LifeGrind.DATA.LOCATIONS_MAP[activePlayer.location].pawnPos;
    var groundRing = document.getElementById('active-ground-ring');
    var activeAv = document.getElementById('avatar-active');

    if (activeAv && LifeGrind.Avatar && !animState.active) {
      var pTheme = LifeGrind.Avatar.getBgTheme(activePlayer.appearance && activePlayer.appearance.bgColor);
      activeAv.style.setProperty('--player-pin-color', pTheme.pin);
      activeAv.style.setProperty('--player-pin-text', pTheme.text);
      if (groundRing) groundRing.style.borderColor = pTheme.pin;

      var aHasMoto = State.hasItem(activePlayer, 'motorcycle');
      activeAv.classList.toggle('has-moto', aHasMoto);
      var aSprite = document.getElementById('map-active-sprite');
      var aKey =
        activePlayer.id +
        '|' +
        JSON.stringify(activePlayer.appearance || {}) +
        '|' +
        (aHasMoto ? 'm1' : 'm0') +
        '|mv0';
      if (aSprite && aSprite.dataset.spriteKey !== aKey) {
        aSprite.dataset.spriteKey = aKey;
        aSprite.innerHTML = LifeGrind.Avatar.renderFullBodyCharacterSVG(
          activePlayer.appearance,
          aHasMoto,
          false
        );
      }
      var mapNameEl = document.getElementById('map-active-name');
      if (mapNameEl) mapNameEl.textContent = activePlayer.name;
    }

    if (!animState.active && activeAv && aLoc) {
      var ax = aLoc.x;
      var ay = aLoc.y;
      activePos.x = ax;
      activePos.y = ay;
      animState.x = ax;
      animState.y = ay;
      var aProj = projectMapCoord(ax, ay, 'pawn');
      activeAv.style.left = aProj.x.toFixed(2) + '%';
      activeAv.style.top = aProj.y.toFixed(2) + '%';
      activeAv.classList.remove('is-running');
      activeAv.classList.add('is-idle');
      if (groundRing) {
        groundRing.style.left = aProj.x.toFixed(2) + '%';
        groundRing.style.top = aProj.y.toFixed(2) + '%';
      }

      // Auto-Center Camera: smoothly focus on the active player at turn start or after moving
      if (LifeGrind.MapCamera) {
        var camKey = activePlayer.id + '|' + activePlayer.location;
        if (camKey !== lastCameraKey) {
          var firstFocus = !lastCameraKey;
          lastCameraKey = camKey;
          LifeGrind.MapCamera.focus(ax, ay, !firstFocus);
        }
      }
    }
  }

  function resolveAnimActor(actorOrGameState, gameState) {
    if (actorOrGameState && typeof actorOrGameState === 'object' && actorOrGameState.appearance !== undefined) {
      return actorOrGameState;
    }
    var gs = gameState || (actorOrGameState && actorOrGameState.players ? actorOrGameState : null);
    return gs ? LifeGrind.State.getActivePlayer(gs) : null;
  }

  function setSpriteMoving(actor, isMoving) {
    if (!LifeGrind.Avatar || !actor) return;
    var spriteEl = document.getElementById('map-active-sprite');
    if (!spriteEl) return;
    var hasMoto = LifeGrind.State.hasItem(actor, 'motorcycle');
    var key =
      actor.id +
      '|' +
      JSON.stringify(actor.appearance || {}) +
      '|' +
      (hasMoto ? 'm1' : 'm0') +
      '|' +
      (isMoving ? 'mv1' : 'mv0');
    if (spriteEl.dataset.spriteKey !== key) {
      spriteEl.dataset.spriteKey = key;
      spriteEl.innerHTML = LifeGrind.Avatar.renderFullBodyCharacterSVG(
        actor.appearance,
        hasMoto,
        Boolean(isMoving)
      );
    }
  }

  function cancelActorAnimation(actorOrGameState) {
    if (animState.rafId && global.cancelAnimationFrame) {
      global.cancelAnimationFrame(animState.rafId);
    }
    if (animState.landingTimer) {
      clearTimeout(animState.landingTimer);
      animState.landingTimer = null;
    }
    animState.rafId = null;
    animState.active = false;
    syncAnimatingFlag();
    var el = document.getElementById('avatar-active');
    if (el) {
      el.classList.remove('is-running');
      el.classList.remove('is-landing');
      el.classList.add('is-idle');
    }
    var actor = resolveAnimActor(actorOrGameState, null);
    if (actor) {
      setSpriteMoving(actor, false);
    }
  }

  function animatePointsSequence(actorOrKey, points, gameState, options) {
    var opts = options || {};
    var el = document.getElementById('avatar-active');
    var groundRing = document.getElementById('active-ground-ring');
    var actor = resolveAnimActor(actorOrKey, gameState);

    cancelActorAnimation(actor || gameState);
    if (!el || !actor || !points || points.length < 2) {
      if (opts.onComplete) opts.onComplete();
      return;
    }

    var hasMoto = LifeGrind.State.hasItem(actor, 'motorcycle');
    if (LifeGrind.Avatar && actor.appearance) {
      var pTheme = LifeGrind.Avatar.getBgTheme(actor.appearance.bgColor);
      el.style.setProperty('--player-pin-color', pTheme.pin);
      el.style.setProperty('--player-pin-text', pTheme.text);
      if (groundRing) groundRing.style.borderColor = pTheme.pin;
    }
    var mapNameEl = document.getElementById('map-active-name');
    if (mapNameEl) mapNameEl.textContent = actor.name;

    // Build cumulative distances so movement can apply start/brake easing smoothly across curves
    var cumDist = [0];
    for (var i = 0; i < points.length - 1; i++) {
      var sdx = points[i + 1].x - points[i].x;
      var sdy = points[i + 1].y - points[i].y;
      cumDist.push(cumDist[i] + Math.hypot(sdx, sdy));
    }
    var totalDist = cumDist[cumDist.length - 1];
    if (totalDist < 0.05) {
      if (opts.onComplete) opts.onComplete();
      return;
    }

    animState.active = true;
    syncAnimatingFlag();
    setHoveredLocation(null);
    setSpriteMoving(actor, true);
    el.classList.remove('is-idle');
    el.classList.remove('is-landing');
    el.classList.add('is-running');
    el.classList.toggle('has-moto', hasMoto);

    var speed = opts.speed || (hasMoto ? 46 : 30); // % of board per second
    var durationSec = Math.max(0.18, totalDist / speed);
    var elapsedSec = 0;
    var lastTs = null;
    var lastDustTs = 0;
    var lastStepSfxTs = 0;
    var stepIntervalMs = hasMoto ? 210 : 240;
    var wasFacingLeft = el.classList.contains('facing-left');

    function triggerTurnPop() {
      if (animState.landingTimer) clearTimeout(animState.landingTimer);
      el.classList.remove('is-landing');
      void el.offsetWidth;
      el.classList.add('is-landing');
      animState.landingTimer = setTimeout(function () {
        animState.landingTimer = null;
        if (el) el.classList.remove('is-landing');
      }, 140);
    }

    function step(now) {
      if (!animState.active) return;
      if (lastTs === null) lastTs = now;
      var dt = Math.min(0.08, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;
      elapsedSec += dt;

      var t = Math.min(1, elapsedSec / durationSec);
      var smoothT = 0.5 * (1 - Math.cos(Math.PI * t));
      var easedT = 0.45 * smoothT + 0.55 * t;
      var targetDist = easedT * totalDist;

      if (t >= 1) {
        var finalPt = points[points.length - 1];
        animState.x = finalPt.x;
        animState.y = finalPt.y;
        activePos.x = finalPt.x;
        activePos.y = finalPt.y;
        var finalProj = projectMapCoord(finalPt.x, finalPt.y, 'pawn');
        el.style.left = finalProj.x.toFixed(2) + '%';
        el.style.top = finalProj.y.toFixed(2) + '%';
        if (groundRing) {
          groundRing.style.left = finalProj.x.toFixed(2) + '%';
          groundRing.style.top = finalProj.y.toFixed(2) + '%';
        }
        animState.rafId = null;
        setSpriteMoving(actor, false);
        el.classList.remove('is-running');
        el.classList.add('is-idle');
        if (animState.landingTimer) clearTimeout(animState.landingTimer);
        el.classList.remove('is-landing');
        void el.offsetWidth;
        el.classList.add('is-landing');
        animState.landingTimer = setTimeout(function () {
          animState.landingTimer = null;
          animState.active = false;
          syncAnimatingFlag();
          if (el) el.classList.remove('is-landing');
          if (opts.onComplete) opts.onComplete();
        }, 180);
        return;
      }

      var segIdx = 0;
      while (segIdx < cumDist.length - 2 && cumDist[segIdx + 1] < targetDist) {
        segIdx++;
      }
      var segStart = cumDist[segIdx];
      var segLen = Math.max(0.001, cumDist[segIdx + 1] - segStart);
      var segProgress = Math.max(0, Math.min(1, (targetDist - segStart) / segLen));

      var ca = points[segIdx];
      var cb = points[segIdx + 1];
      var dx = cb.x - ca.x;
      if (dx < -0.3 && !wasFacingLeft) {
        el.classList.add('facing-left');
        wasFacingLeft = true;
        triggerTurnPop();
      } else if (dx > 0.3 && wasFacingLeft) {
        el.classList.remove('facing-left');
        wasFacingLeft = false;
        triggerTurnPop();
      }

      var cx = ca.x + dx * segProgress;
      var cy = ca.y + (cb.y - ca.y) * segProgress;
      animState.x = cx;
      animState.y = cy;
      activePos.x = cx;
      activePos.y = cy;
      var stepProj = projectMapCoord(cx, cy, 'pawn');
      el.style.left = stepProj.x.toFixed(2) + '%';
      el.style.top = stepProj.y.toFixed(2) + '%';
      if (groundRing) {
        groundRing.style.left = stepProj.x.toFixed(2) + '%';
        groundRing.style.top = stepProj.y.toFixed(2) + '%';
      }

      if (now - lastDustTs >= 130) {
        lastDustTs = now;
        spawnDustPuff(stepProj.x, stepProj.y, wasFacingLeft);
      }

      if (now - lastStepSfxTs >= stepIntervalMs) {
        lastStepSfxTs = now;
        var soundApi = LifeGrind.Sound || LifeGrind.Audio;
        if (soundApi && typeof soundApi.playStep === 'function') {
          soundApi.playStep(hasMoto);
        }
      }

      var raf = global.requestAnimationFrame || function (fn) { return setTimeout(function () { fn(Date.now()); }, 16); };
      animState.rafId = raf(step);
    }

    var rafStart = global.requestAnimationFrame || function (fn) { return setTimeout(function () { fn(Date.now()); }, 16); };
    animState.rafId = rafStart(step);
  }

  function animateActorRoute(actorOrKey, locSequence, gameState, options) {
    var opts = options || {};
    if (!locSequence || locSequence.length < 2) {
      if (opts.onComplete) opts.onComplete();
      return;
    }
    var fullIds = [];
    for (var i = 0; i < locSequence.length - 1; i++) {
      var seg = findRoadPath(locSequence[i], locSequence[i + 1]);
      if (i === 0) {
        fullIds = fullIds.concat(seg);
      } else {
        fullIds = fullIds.concat(seg.slice(1));
      }
    }
    var pts = fullIds
      .map(function (id) {
        var n = ROAD_NODES[id];
        return n ? { x: n.x, y: n.y } : null;
      })
      .filter(Boolean);

    if (pts.length >= 2 && activePos && Math.hypot(pts[0].x - activePos.x, pts[0].y - activePos.y) <= 8) {
      pts[0] = { x: activePos.x, y: activePos.y };
    }

    animatePointsSequence(actorOrKey, pts, gameState, opts);
  }

  function animateActorAlongRoad(actorOrKey, fromLocId, toLocId, gameState, options) {
    animateActorRoute(actorOrKey, [fromLocId, toLocId], gameState, options);
  }

  // ===== Split-Screen Location Catalog Builder (Zero Emojis) =====
  function getLocationTabsAndItems(gameState, locId) {
    var State = LifeGrind.State;
    var DATA = LifeGrind.DATA;
    var p = State.getActivePlayer(gameState);
    if (!p) return [];
    var locStat = State.getLocationStatus(locId, p.currentMinutes, p.dayOfWeek);

    if (locId === 'dorm') {
      var relax = State.getRelaxBonuses(p);
      var restHappy = 8 + relax.happy;
      var restHealth = 10 + relax.health;
      var sleepHealth = 15 + relax.health;
      var sleepHappy = 4 + Math.round(relax.happy * 0.5);
      var dormItems = [
        {
          key: 'dorm_sleep',
          icon: 'moon',
          name: 'เข้านอนพักผ่อน (จบเทิร์น)',
          shortDesc: 'หลับสนิทจบเทิร์น ส่งต่อไม้ให้ผู้เล่นคนถัดไป (พลังงานเต็ม 100%)',
          badgeText: 'จบเทิร์น',
          badgeIcon: 'sunrise',
          badgeType: 'gain',
          effects: [
            { icon: 'energy', text: 'พลังงานเต็ม 100%', tone: 'good' },
            { icon: 'health', text: 'สุขภาพ +++ (+' + sleepHealth + '%)', tone: 'good' },
            { icon: 'happy', text: 'ความสุข + (+' + sleepHappy + '%)', tone: 'good' },
            { icon: 'moon', text: 'จบเทิร์น -> ส่งต่อคิวถัดไป', tone: 'time' }
          ],
          requirements: [
            { ok: true, text: 'เข้านอนจบเทิร์นได้ตลอด 24 ชม. ที่หอพักป้าสมร' }
          ],
          actionType: 'dorm_sleep',
          payload: null,
          ctaIcon: 'moon',
          ctaLabel: 'เข้านอน / จบเทิร์น (ตื่น 08:00 น.)',
          disabled: false
        },
        {
          key: 'dorm_rest',
          icon: 'bed',
          name: 'งีบหลับพักสายตา',
          shortDesc:
            relax.happy > 0 || relax.health > 0
              ? 'งีบ 2 ชม. ในห้องอัปเกรด! พลังงาน +25%, ความสุข +' + restHappy + '% และสุขภาพ +' + restHealth + '%'
              : 'นอนงีบใต้พัดลม 2 ชม. เติมพลังงาน +25% และคลายความล้า',
          badgeText: '2 ชม.',
          badgeIcon: 'clock',
          badgeType: 'time',
          effects: [
            { icon: 'energy', text: 'พลังงาน ++ (+25%)', tone: 'good' },
            { icon: 'happy', text: 'ความสุข ' + (restHappy >= 14 ? '+++' : '++') + ' (+' + restHappy + '%)', tone: 'good' },
            { icon: 'heart', text: 'สุขภาพ ++ (+' + restHealth + '%)', tone: 'good' },
            { icon: 'clock', text: 'เวลา +2 ชม.', tone: 'time' }
          ],
          requirements: [
            { ok: true, text: 'พักสายตาได้ตลอด 24 ชม.' }
          ],
          actionType: 'dorm_rest',
          payload: null,
          ctaIcon: 'bed',
          ctaLabel: 'งีบพักสายตา 2 ชม. (+25% พลัง)',
          disabled: false
        },
        {
          key: 'eat_stock',
          icon: 'lunchbox',
          name: 'อุ่นข้าวกล่อง',
          shortDesc: 'นำเสบียงที่ตุนไว้ในตู้เย็นหอพักมาอุ่นกินแก้หิว (ใช้เวลา 30 นาที)',
          badgeText: 'มี ' + p.foodStock + ' ชุด',
          badgeIcon: 'supply_box',
          badgeType: 'gain',
          effects: [
            { icon: 'food', text: 'ความหิว +++ (+45)', tone: 'good' },
            { icon: 'heart', text: 'สุขภาพ + (+6%) / พลัง +6%', tone: 'good' },
            { icon: 'happy', text: 'ความสุข + (+3%)', tone: 'good' },
            { icon: 'clock', text: 'เวลา +30 นาที', tone: 'time' }
          ],
          requirements: [
            { ok: p.foodStock > 0, text: 'มีเสบียงในหอ (' + p.foodStock + ' ชุด)' }
          ],
          actionType: 'eat_stock',
          payload: null,
          ctaIcon: p.foodStock > 0 ? 'lunchbox' : 'cross',
          ctaLabel: p.foodStock > 0 ? 'กินข้าวกล่อง 1 ชุด (30 นาที)' : 'ไม่มีเสบียง (ไปตลาดซื้อ 7-11)',
          disabled: p.foodStock <= 0
        }
      ];

      if ((p.rentDebt || 0) > 0) {
        dormItems.unshift({
          key: 'pay_rent_debt',
          icon: 'warn',
          name: 'จ่ายหนี้ค่าเช่าค้าง (฿' + p.rentDebt.toLocaleString('en-US') + ')',
          shortDesc: 'ปิดยอดหนี้ค่าเช่าหอพักป้าสมรล่วงหน้า จะได้ไม่โดนหักค่าจ้างงาน 30%!',
          badgeText: 'ค้าง ฿' + p.rentDebt.toLocaleString('en-US'),
          badgeIcon: 'cash',
          badgeType: 'money',
          effects: [
            { icon: 'cash', text: 'ตัดหนี้ค่าเช่า (เท่าที่มีหรือครบยอด)', tone: 'info' },
            { icon: 'happy', text: 'ปลดหนี้ครบได้ความสุข +6%', tone: 'good' },
            { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
          ],
          requirements: [
            { ok: p.cash > 0, text: 'มีเงินสดในตัว (' + formatMoney(p.cash) + ')' }
          ],
          actionType: 'pay_rent_debt',
          payload: null,
          ctaIcon: 'cash',
          ctaLabel: p.cash >= p.rentDebt ? 'จ่ายปิดหนี้ครบ ฿' + p.rentDebt.toLocaleString('en-US') : 'ทยอยจ่ายเท่าที่มี (' + formatMoney(p.cash) + ')',
          disabled: p.cash <= 0
        });
      }

      if ((p.herbalInhalers || 0) > 0) {
        dormItems.push({
          key: 'use_inhaler',
          icon: 'inhaler',
          name: 'สูดยาดมสมุนไพร',
          shortDesc: 'ของดีสายมู! สูดปุ๊บตาสว่าง พลังงาน +25%, สุขภาพ +12%, ความสุข +10% (30 นาที)',
          badgeText: 'เหลือ ' + p.herbalInhalers + ' ชิ้น',
          badgeIcon: 'inhaler',
          badgeType: 'gain',
          effects: [
            { icon: 'energy', text: 'พลังงาน ++ (+25%)', tone: 'good' },
            { icon: 'heart', text: 'สุขภาพ + (+12%)', tone: 'good' },
            { icon: 'happy', text: 'ความสุข + (+10%)', tone: 'good' },
            { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
          ],
          requirements: [
            { ok: p.herbalInhalers > 0, text: 'มียาดมสมุนไพร ' + p.herbalInhalers + ' ชิ้น' }
          ],
          actionType: 'use_inhaler',
          payload: null,
          ctaIcon: 'inhaler',
          ctaLabel: 'สูดยาดมสมุนไพร (+25% พลังงาน)',
          disabled: false
        });
      }

      var roomItems = DATA.ITEMS.map(function (item) {
        var owned = State.hasItem(p, item.id);
        return {
          key: 'dorm_prop_' + item.id,
          icon: item.icon,
          name: item.name,
          shortDesc: item.effectText,
          badgeText: owned ? 'มีในห้อง' : 'ซื้อที่ห้าง',
          badgeIcon: owned ? 'check' : 'mall',
          badgeType: owned ? 'owned' : 'time',
          owned: owned,
          effects: [
            { icon: 'sparkle', text: item.effectText, tone: 'info' }
          ],
          requirements: [
            { ok: owned, text: owned ? 'ติดตั้งในห้องเรียบร้อยแล้ว' : 'แวะซื้อได้ที่ ห้าง/ตลาดนัด 10:00-21:00 (฿' + item.price.toLocaleString('en-US') + ')' }
          ],
          actionType: null,
          payload: null,
          ctaIcon: owned ? 'check' : 'mall',
          ctaLabel: owned ? 'มีในห้องของคุณแล้ว' : 'ต้องไปซื้อที่ ห้าง/ตลาดนัด',
          disabled: true
        };
      });

      return [
        { id: 'dorm_main', icon: 'bed', label: 'พักผ่อน/เสบียง', items: dormItems },
        { id: 'dorm_room', icon: 'key', label: 'ของแต่งห้อง', items: roomItems }
      ];
    }

    if (locId === 'market') {
      var marketSale = Boolean(gameState.marketSaleOwnerId && (gameState.marketSaleDiscount || 0) > 0);
      var foodFestSale = Boolean((gameState.foodFestivalDiscount || 0) > 0);
      var marketItems = DATA.FOOD_ACTIONS.map(function (act) {
        var effPrice = State.getEffectivePrice(act.price, gameState, { isFood: true });
        var isNightOnly = act.marketSlot === 'night_only';
        var slotOpen = locStat.open && (!isNightOnly || locStat.nightMarketOpen);
        var effs = [];
        if (act.foodGain > 0) {
          effs.push({ icon: 'food', text: 'ความหิว ++ (+' + act.foodGain + ')', tone: 'good' });
          effs.push({ icon: 'heart', text: 'สุขภาพ +6% / พลัง +5%', tone: 'good' });
        }
        if (act.stockGain > 0) effs.push({ icon: 'supply_box', text: 'เสบียง ' + (act.stockGain > 1 ? '+++' : '+') + ' (+' + act.stockGain + ' ชุด)', tone: 'good' });
        if (act.happyGain > 0) effs.push({ icon: 'happy', text: 'ความสุข + (+' + act.happyGain + '%)', tone: 'good' });
        if (foodFestSale && effPrice <= Math.round(act.price * 0.55)) {
          effs.push({ icon: 'sale_tag', text: 'เทศกาลอาหารลด 50%! (ปกติ ฿' + act.price + ')', tone: 'good' });
        } else if (marketSale && effPrice < act.price) {
          effs.push({ icon: 'sale_tag', text: 'โปรลดล้างสต็อก -30% (ปกติ ฿' + act.price + ')', tone: 'good' });
        }
        effs.push({ icon: 'clock', text: 'ใช้เวลา ' + State.formatDuration(act.durationMinutes), tone: 'time' });

        var reqs = [
          {
            ok: slotOpen,
            text: 'ตลาดโต้รุ่งเปิดตลอด 24 ชม. (00:00 - 24:00 น.)'
          },
          { ok: p.cash >= effPrice, text: 'เงินสดพอ (฿' + effPrice + ')' }
        ];

        var discLabel =
          foodFestSale && effPrice <= Math.round(act.price * 0.55)
            ? ' (-50%)'
            : marketSale && effPrice < act.price
            ? ' (-30%)'
            : '';

        return {
          key: act.id,
          icon: act.icon,
          name: act.name,
          shortDesc: act.description,
          badgeText: !slotOpen ? 'ปิดทำการ' : '-฿' + effPrice + discLabel,
          badgeIcon: !slotOpen ? 'lock' : marketSale || foodFestSale ? 'sale_tag' : 'cash',
          badgeType: !slotOpen ? 'time' : 'money',
          effects: effs,
          requirements: reqs,
          actionType: 'buy_food',
          payload: act.id,
          ctaIcon: slotOpen ? act.icon : 'lock',
          ctaLabel: !slotOpen ? 'ปิดทำการ' : 'ซื้อเลย (-฿' + effPrice + ')',
          disabled: !slotOpen || p.cash < effPrice
        };
      });

      (DATA.CONSUMABLES || []).forEach(function (cons) {
        var consPrice = State.getEffectivePrice(cons.price, gameState);
        var consEffs = [
          { icon: 'energy', text: 'พลังงาน ++ (+' + cons.energyGain + '%)', tone: 'good' },
          { icon: 'happy', text: 'ความสุข + (+' + cons.happyGain + '%)', tone: 'good' },
          { icon: 'backpack', text: 'พกติดกระเป๋าใช้ได้ทันทีทุกที่', tone: 'info' },
          { icon: 'clock', text: 'ซื้อไว ' + State.formatDuration(cons.durationMinutes), tone: 'time' }
        ];
        if (marketSale && consPrice < cons.price) {
          consEffs.unshift({ icon: 'sale_tag', text: 'ลดล้างสต็อก -30% (ปกติ ฿' + cons.price + ')', tone: 'good' });
        }
        marketItems.push({
          key: 'mkt_cons_' + cons.id,
          icon: cons.icon,
          name: cons.name,
          shortDesc: cons.description + ' (เก็บเข้ากระเป๋าเป้กดใช้ได้ทุกที่)',
          badgeText: !locStat.open ? 'ตลาดปิด' : '-฿' + consPrice + (marketSale && consPrice < cons.price ? ' (-30%)' : ''),
          badgeIcon: !locStat.open ? 'lock' : 'backpack',
          badgeType: !locStat.open ? 'time' : 'money',
          effects: consEffs,
          requirements: [
            { ok: locStat.open, text: 'เปิดตลอด 24 ชม. (00:00 - 24:00 น.)' },
            { ok: p.cash >= consPrice, text: 'เงินสดพอ (฿' + consPrice + ')' }
          ],
          actionType: 'buy_consumable',
          payload: cons.id,
          ctaIcon: locStat.open ? cons.icon : 'lock',
          ctaLabel: locStat.open ? 'ซื้อใส่กระเป๋า (-฿' + consPrice + ')' : 'ปิดทำการ',
          disabled: !locStat.open || p.cash < consPrice
        });
      });

      var CardsApi = LifeGrind.Cards;
      var packPrice = CardsApi ? CardsApi.MYSTERY_PACK_PRICE : 400;
      var maxHand = CardsApi ? CardsApi.MAX_HAND_SIZE : 5;
      var curHand = Array.isArray(p.cards) ? p.cards.length : 0;
      var handFull = curHand >= maxHand;
      marketItems.push({
        key: 'mkt_mystery_card',
        icon: 'gift',
        name: 'ซองสุ่มการ์ดปริศนา (฿' + packPrice + ')',
        shortDesc: 'สุ่มรับการ์ดป่วนเพื่อน การ์ดบัฟ หรือการ์ดแก้ทาง 1 ใบเข้ามือทันที! (ถือได้สูงสุด ' + maxHand + ' ใบ)',
        badgeText: handFull ? 'มือเต็ม (' + curHand + '/' + maxHand + ')' : !locStat.open ? 'ตลาดปิด' : '-฿' + packPrice,
        badgeIcon: handFull ? 'warn' : !locStat.open ? 'lock' : 'card',
        badgeType: handFull || !locStat.open ? 'time' : 'money',
        effects: [
          { icon: 'card', text: 'สุ่มการ์ดจากสำรับ 14 ใบ (+1 ใบเข้ามือ)', tone: 'good' },
          { icon: 'spy_glass', text: 'อาจได้การ์ดป่วนเพื่อนหรือการ์ดสะท้อนกลับ!', tone: 'info' },
          { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
        ],
        requirements: [
          { ok: locStat.open, text: 'เปิดให้บริการ' },
          { ok: !handFull, text: 'ช่องการ์ดบนมือว่าง (' + curHand + '/' + maxHand + ' ใบ)' },
          { ok: p.cash >= packPrice, text: 'เงินสดพอ (฿' + packPrice + ')' }
        ],
        actionType: 'buy_mystery_card',
        payload: null,
        ctaIcon: !locStat.open || handFull ? 'lock' : 'gift',
        ctaLabel: handFull ? 'การ์ดบนมือเต็มแล้ว (5/5 ใบ)' : !locStat.open ? 'ตลาดปิด' : 'เปิดซองสุ่มการ์ด! (-฿' + packPrice + ')',
        disabled: !locStat.open || handFull || p.cash < packPrice
      });

      var clothesMktPrice = State.getEffectivePrice(200, gameState);
      marketItems.push({
        key: 'mkt_clothes',
        icon: 'suit',
        name: 'เสื้อผ้าชุดใหม่ (฿' + clothesMktPrice + ')',
        shortDesc: 'เปลี่ยนชุดใหม่สะอาดเรียบร้อย! แก้สถานะ "เสื้อผ้าขาด" ทันที + เพิ่มความสุข +5%',
        badgeText: !locStat.open ? 'ปิดทำการ' : '-฿' + clothesMktPrice,
        badgeIcon: !locStat.open ? 'lock' : 'suit',
        badgeType: !locStat.open ? 'time' : 'money',
        effects: [
          { icon: 'sparkle', text: 'รักษาสถานะ "เสื้อผ้าขาด" ทันที', tone: 'good' },
          { icon: 'happy', text: 'ความสุข + (+5%)', tone: 'good' },
          { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
        ],
        requirements: [
          { ok: locStat.open, text: 'เปิดให้บริการ' },
          { ok: p.cash >= clothesMktPrice, text: 'เงินสดพอ (฿' + clothesMktPrice + ')' }
        ],
        actionType: 'buy_clothes',
        payload: null,
        ctaIcon: locStat.open ? 'suit' : 'lock',
        ctaLabel: locStat.open ? 'ซื้อชุดใหม่ (-฿' + clothesMktPrice + ')' : 'ปิดทำการ',
        disabled: !locStat.open || p.cash < clothesMktPrice
      });

      var sandalsMktPrice = State.getEffectivePrice(150, gameState);
      marketItems.push({
        key: 'mkt_sandals',
        icon: 'status_sandals',
        name: 'รองเท้าแตะคู่ใหม่ (฿' + sandalsMktPrice + ')',
        shortDesc: 'เปลี่ยนรองเท้าแตะคู่ใหม่! แก้สถานะ "รองเท้าแตะขาด" (เดินไวปกติ) + ความสุข +4%',
        badgeText: !locStat.open ? 'ปิดทำการ' : '-฿' + sandalsMktPrice,
        badgeIcon: !locStat.open ? 'lock' : 'status_sandals',
        badgeType: !locStat.open ? 'time' : 'money',
        effects: [
          { icon: 'sparkle', text: 'แก้สถานะ "รองเท้าแตะขาด" และ "เหม่อลอย"', tone: 'good' },
          { icon: 'happy', text: 'ความสุข + (+4%)', tone: 'good' },
          { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
        ],
        requirements: [
          { ok: locStat.open, text: 'เปิดให้บริการ' },
          { ok: p.cash >= sandalsMktPrice, text: 'เงินสดพอ (฿' + sandalsMktPrice + ')' }
        ],
        actionType: 'buy_sandals',
        payload: null,
        ctaIcon: locStat.open ? 'status_sandals' : 'lock',
        ctaLabel: locStat.open ? 'ซื้อรองเท้าใหม่ (-฿' + sandalsMktPrice + ')' : 'ปิดทำการ',
        disabled: !locStat.open || p.cash < sandalsMktPrice
      });

      var mktTickets = Array.isArray(p.lotteryTickets) ? p.lotteryTickets : [];
      var mktMaxTickets = State.CONSTANTS.LOTTERY_MAX_TICKETS_PER_DRAW || 3;
      var mktTicketPrice = State.CONSTANTS.LOTTERY_TWO_DIGIT_PRICE || 100;
      var mktTicketsFull = mktTickets.length >= mktMaxTickets;
      marketItems.push({
        key: 'mkt_lottery_2d',
        icon: 'lottery',
        name: 'ซื้อสลากกินแบ่ง (฿' + mktTicketPrice + '/ใบ)',
        shortDesc: 'เลือกเลขท้าย 2 ตัว (00-99) หรือสุ่มเลขเด็ด ลุ้นผลทุก ๆ 3 รอบ! (ถือได้ ' + mktTickets.length + '/' + mktMaxTickets + ' ใบ)',
        badgeText: mktTicketsFull
          ? 'ครบ ' + mktTickets.length + '/' + mktMaxTickets + ' ใบ'
          : !locStat.open
          ? 'ปิดทำการ'
          : '-฿' + mktTicketPrice,
        badgeIcon: mktTicketsFull ? 'check' : !locStat.open ? 'lock' : 'lottery',
        badgeType: mktTicketsFull ? 'owned' : !locStat.open ? 'time' : 'money',
        effects: [
          { icon: 'trophy', text: 'ตรงเลข 2 ตัว: +฿3,000 (สุข +25%)', tone: 'good' },
          { icon: 'cash', text: 'เลขกลับ: +฿500 (สุข +10%)', tone: 'good' },
          { icon: 'clock', text: 'ใช้เวลา 30 นาที / ใบ', tone: 'time' }
        ],
        requirements: [
          { ok: locStat.open, text: 'เปิดให้บริการ' },
          { ok: !mktTicketsFull, text: 'ซื้อได้สูงสุด ' + mktMaxTickets + ' ใบ/งวด (' + mktTickets.length + '/' + mktMaxTickets + ')' },
          { ok: p.cash >= mktTicketPrice, text: 'เงินสดพอ (฿' + mktTicketPrice + ')' }
        ],
        actionType: 'open_lottery_picker',
        payload: null,
        ctaIcon: mktTicketsFull ? 'check' : !locStat.open ? 'lock' : 'lottery',
        ctaLabel: mktTicketsFull
          ? 'ซื้อครบ 3 ใบแล้ว (รอประกาศผล)'
          : !locStat.open
          ? 'ปิดทำการ'
          : 'เลือกเลขท้าย 2 ตัว (-฿' + mktTicketPrice + ')',
        disabled: !locStat.open || mktTicketsFull || p.cash < mktTicketPrice
      });

      return [{ id: 'market_food', icon: 'noodle', label: 'ของกิน & เสบียง', items: marketItems }];
    }

    if (locId === 'mookata') {
      var mooFestSale = Boolean((gameState.foodFestivalDiscount || 0) > 0);
      var mooMarketSale = Boolean(gameState.marketSaleOwnerId && (gameState.marketSaleDiscount || 0) > 0);
      var mooItems = DATA.MOOKATA_ACTIONS.map(function (moo) {
        var mooHealth = moo.id === 'mookata_vip' ? 16 : 10;
        var mooPrice = State.getEffectivePrice(moo.price, gameState, { isFood: true });
        var mooEffs = [
          { icon: 'food', text: 'ความหิว +++ (+' + moo.foodGain + ')', tone: 'good' },
          { icon: 'happy', text: 'ความสุข ' + (moo.happyGain >= 20 ? '+++' : '++') + ' (+' + moo.happyGain + '%)', tone: 'good' },
          { icon: 'heart', text: 'สุขภาพ ++ (+' + mooHealth + '%) / พลัง +10%', tone: 'good' }
        ];
        if (mooFestSale && mooPrice <= Math.round(moo.price * 0.55)) {
          mooEffs.push({ icon: 'sale_tag', text: 'เทศกาลอาหารลด 50%! (ปกติ ฿' + moo.price + ')', tone: 'good' });
        } else if (mooMarketSale && mooPrice < moo.price) {
          mooEffs.push({ icon: 'sale_tag', text: 'ลดล้างสต็อก -30% (ปกติ ฿' + moo.price + ')', tone: 'good' });
        }
        mooEffs.push({ icon: 'clock', text: 'ใช้เวลา ' + State.formatDuration(moo.durationMinutes), tone: 'time' });
        var mooDiscTag =
          mooFestSale && mooPrice <= Math.round(moo.price * 0.55)
            ? ' (-50%)'
            : mooMarketSale && mooPrice < moo.price
            ? ' (-30%)'
            : '';
        return {
          key: moo.id,
          icon: moo.icon,
          name: moo.name,
          shortDesc: moo.description,
          badgeText: !locStat.open ? 'ร้านปิด' : '-฿' + mooPrice + mooDiscTag,
          badgeIcon: !locStat.open ? 'lock' : mooFestSale || mooMarketSale ? 'sale_tag' : 'cash',
          badgeType: !locStat.open ? 'time' : 'money',
          effects: mooEffs,
          requirements: [
            { ok: locStat.open, text: 'เปิดทุกวัน 17:00 - 24:00 น.' },
            { ok: p.cash >= mooPrice, text: 'เงินสดพอ (฿' + mooPrice + ')' }
          ],
          actionType: 'mookata',
          payload: moo.id,
          ctaIcon: locStat.open ? moo.icon : 'lock',
          ctaLabel: locStat.open ? 'เปิดเตากินเลย (-฿' + mooPrice + ')' : 'ปิดทำการ (เปิด 17:00 - 24:00 น.)',
          disabled: !locStat.open || p.cash < mooPrice
        };
      });

      var tabs = [{ id: 'moo_eat', icon: 'mookata', label: 'บุฟเฟต์หมูกระทะ', items: mooItems }];
      if (p.jobId === 'server') {
        var srv = DATA.JOBS_MAP.server;
        var srvPay = State.getWorkPay(p, srv);
        var srvHealthCost = (p.consecutiveWorkShifts || 0) >= 1 ? 8 : 4;
        tabs.push({
          id: 'moo_work',
          icon: 'waiter',
          label: 'เข้ากะเสิร์ฟ',
          items: [
            {
              key: 'moo_server_shift',
              icon: srv.icon,
              name: 'เข้ากะ ' + srv.title,
              shortDesc: 'ทำงานเสิร์ฟเตาถ่าน 4 ชม. ที่ร้านหมูกระทะ (เปิด 17:00 - 24:00 น.)',
              badgeText: !locStat.open ? 'ร้านปิด' : '+฿' + srvPay.toLocaleString('en-US'),
              badgeIcon: !locStat.open ? 'lock' : 'cash',
              badgeType: !locStat.open ? 'time' : 'gain',
              effects: [
                { icon: 'cash', text: 'เงินสด ++ (+฿' + srvPay.toLocaleString('en-US') + ')', tone: 'good' },
                { icon: 'briefcase', text: 'การงาน + (+' + srv.careerGain + '%, เพดาน ' + srv.careerCap + '%)', tone: 'info' },
                { icon: 'star_xp', text: 'Job EXP +15% (Lv.' + (1 + (p.jobPromoCount || 0)) + ')', tone: 'info' },
                { icon: 'energy', text: 'พลังงาน -36% (หลังเที่ยงคืนลด 2x)', tone: 'bad' },
                { icon: 'food', text: 'หิว -' + srv.foodCost + ' / สุขภาพ -' + srvHealthCost + '%', tone: 'bad' },
                { icon: 'clock', text: 'ใช้เวลา 4 ชม.', tone: 'time' }
              ],
              requirements: [
                { ok: locStat.open, text: 'ร้านหมูกระทะเปิด 17:00 - 24:00 น.' },
                { ok: p.food >= srv.foodCost, text: 'ความหิวอย่างน้อย ' + srv.foodCost + '%' }
              ],
              actionType: 'work',
              payload: null,
              ctaIcon: locStat.open ? 'waiter' : 'lock',
              ctaLabel: locStat.open ? 'เข้ากะเสิร์ฟ 4 ชม. (+฿' + srvPay.toLocaleString('en-US') + ')' : 'ปิดทำการ (เปิด 17:00 - 24:00 น.)',
              disabled: !locStat.open || p.food < srv.foodCost
            }
          ]
        });
      }
      return tabs;
    }

    if (locId === 'university') {
      var courses = DATA.COURSES.map(function (c) {
        var done = State.hasCourse(p, c.id);
        var prog = p.courseProgress[c.id] || 0;
        var check = State.canStudyCourse(p, c);
        var reqCourse = c.reqCourseId ? DATA.COURSES_MAP[c.reqCourseId] : null;
        return {
          key: c.id,
          icon: done ? 'grad_cap' : (c.icon || 'book_blue'),
          name: c.shortName,
          shortDesc: c.description + ' (เรียนแล้ว ' + prog + '/' + c.sessionsRequired + ' ครั้ง)',
          badgeText: done ? 'จบแล้ว' : !locStat.open ? 'ปิดเรียน' : '-฿' + c.costPerSession.toLocaleString('en-US'),
          badgeIcon: done ? 'check' : !locStat.open ? 'lock' : 'cash',
          badgeType: done ? 'owned' : !locStat.open ? 'time' : 'money',
          owned: done,
          effects: [
            { icon: 'grad_cap', text: 'การศึกษา ++ (+' + c.educationGain + '%/ครั้ง)', tone: 'good' },
            { icon: 'happy', text: 'โบนัสเรียนจบ + (+' + c.gradHappyBonus + '% ความสุข)', tone: 'info' },
            { icon: 'energy', text: 'พลังงาน -21%', tone: 'bad' },
            { icon: 'clock', text: 'ใช้เวลา 3 ชม.', tone: 'time' }
          ],
          requirements: done
            ? [{ ok: true, text: 'สำเร็จการศึกษาหลักสูตรนี้แล้ว' }]
            : [
                { ok: locStat.open, text: locStat.detail },
                { ok: !reqCourse || State.hasCourse(p, reqCourse.id), text: reqCourse ? 'จบ ' + reqCourse.shortName + ' ก่อน' : 'ไม่ต้องมีวุฒิมาก่อน' },
                { ok: p.cash >= c.costPerSession, text: 'ค่าเทอม ฿' + c.costPerSession.toLocaleString('en-US') }
              ],
          actionType: 'study',
          payload: c.id,
          ctaIcon: done ? 'check' : !locStat.open ? 'lock' : (c.icon || 'book_blue'),
          ctaLabel: done
            ? 'เรียนจบรับวุฒิแล้ว'
            : !locStat.open
            ? locStat.badge
            : 'เข้าเรียน 3 ชม. (' + prog + '/' + c.sessionsRequired + ') -฿' + c.costPerSession.toLocaleString('en-US'),
          disabled: done || !locStat.open || !check.ok || p.cash < c.costPerSession
        };
      });
      return [{ id: 'uni_courses', icon: 'grad_cap', label: 'คอร์สเรียน (3 ชม.)', items: courses }];
    }

    if (locId === 'jobcenter') {
      var workTiles = [];
      if (p.jobId) {
        var cur = DATA.JOBS_MAP[p.jobId];
        var isFulltime = cur.jobType === 'fulltime';
        var canWorkNow = isFulltime ? locStat.fulltimeOpen : locStat.parttimeOpen;
        var isLateNow = isFulltime && locStat.isLateForFulltime;

        if (isFulltime) {
          var fullPay = State.getWorkPay(p, cur, 480);
          var halfPay = State.getWorkPay(p, cur, 240);
          var dispFullPay = isLateNow ? Math.round(fullPay * 0.8) : fullPay;
          var dispHalfPay = isLateNow ? Math.round(halfPay * 0.8) : halfPay;
          var hCost = (p.consecutiveWorkShifts || 0) >= 1 ? 12 : 6;

          workTiles.push({
            key: 'work_current_8h',
            icon: cur.icon,
            name: 'เข้ากะเต็มวัน (8 ชม.): ' + cur.title,
            shortDesc: isLateNow
              ? 'คำเตือน! ตอนนี้เลย 09:15 น. แล้ว เข้างานสายโดนหักค่าจ้าง 20%!'
              : cur.description,
            badgeText: !canWorkNow ? 'นอกเวลา' : '+฿' + dispFullPay.toLocaleString('en-US'),
            badgeIcon: !canWorkNow ? 'lock' : 'cash',
            badgeType: !canWorkNow ? 'time' : 'gain',
            effects: [
              { icon: 'cash', text: (isLateNow ? 'โดนหักสาย -20%! รับ ' : 'เงินสด +++ (+') + '฿' + dispFullPay.toLocaleString('en-US') + ')', tone: isLateNow ? 'bad' : 'good' },
              { icon: 'briefcase', text: 'การงาน ++ (+' + cur.careerGain + '%, เพดาน ' + cur.careerCap + '%)', tone: 'info' },
              { icon: 'star_xp', text: 'Job EXP +25% (Lv.' + (1 + (p.jobPromoCount || 0)) + ')', tone: 'info' },
              { icon: 'energy', text: 'พลังงาน -64% / สุขภาพ -' + hCost + '%', tone: 'bad' },
              { icon: 'clock', text: 'ใช้เวลา 8 ชม.', tone: 'time' }
            ],
            requirements: [
              { ok: canWorkNow, text: 'เปิด 08:00 - 17:00 น.' },
              { ok: p.food >= cur.foodCost, text: 'ความหิวอย่างน้อย ' + cur.foodCost + '%' }
            ],
            actionType: 'work',
            payload: '8h',
            ctaIcon: canWorkNow ? cur.icon : 'lock',
            ctaLabel: canWorkNow
              ? (isLateNow ? 'เข้ากะสาย 8 ชม. (+฿' : 'เข้ากะ 8 ชม. (+฿') + dispFullPay.toLocaleString('en-US') + ')'
              : 'ปิดทำการ (เปิด 08:00 - 17:00)',
            disabled: !canWorkNow || p.food < cur.foodCost
          });

          workTiles.push({
            key: 'work_current_4h',
            icon: cur.icon,
            name: 'เข้ากะครึ่งวัน (4 ชม.)',
            shortDesc: 'ทำงานครึ่งวัน 4 ชม. เซฟพลังงานไว้ทำอย่างอื่นต่อได้!',
            badgeText: !canWorkNow ? 'นอกเวลา' : '+฿' + dispHalfPay.toLocaleString('en-US'),
            badgeIcon: !canWorkNow ? 'lock' : 'cash',
            badgeType: !canWorkNow ? 'time' : 'gain',
            effects: [
              { icon: 'cash', text: (isLateNow ? 'โดนหักสาย -20%! รับ ' : 'เงินสด ++ (+') + '฿' + dispHalfPay.toLocaleString('en-US') + ')', tone: isLateNow ? 'bad' : 'good' },
              { icon: 'star_xp', text: 'Job EXP +15%', tone: 'info' },
              { icon: 'energy', text: 'พลังงาน -32%', tone: 'bad' },
              { icon: 'clock', text: 'ใช้เวลา 4 ชม.', tone: 'time' }
            ],
            requirements: [
              { ok: canWorkNow, text: 'เปิด 08:00 - 17:00 น.' },
              { ok: p.food >= 8, text: 'ความหิวอย่างน้อย 8%' }
            ],
            actionType: 'work',
            payload: '4h',
            ctaIcon: canWorkNow ? cur.icon : 'lock',
            ctaLabel: canWorkNow ? 'เข้ากะ 4 ชม. (+฿' + dispHalfPay.toLocaleString('en-US') + ')' : 'เปิด 08:00 - 17:00 น.',
            disabled: !canWorkNow || p.food < 8
          });
        } else {
          var ptPay = State.getWorkPay(p, cur);
          workTiles.push({
            key: 'work_current',
            icon: cur.icon,
            name: 'เข้ากะ: ' + cur.title,
            shortDesc: cur.description,
            badgeText: !canWorkNow ? 'ปิดทำการ' : '+฿' + ptPay.toLocaleString('en-US'),
            badgeIcon: !canWorkNow ? 'lock' : 'cash',
            badgeType: !canWorkNow ? 'time' : 'gain',
            effects: [
              { icon: 'cash', text: 'เงินสด ++ (+฿' + ptPay.toLocaleString('en-US') + ')', tone: 'good' },
              { icon: 'briefcase', text: 'การงาน + (+' + cur.careerGain + '%, เพดาน ' + cur.careerCap + '%)', tone: 'info' },
              { icon: 'star_xp', text: 'Job EXP +15% (Lv.' + (1 + (p.jobPromoCount || 0)) + ')', tone: 'info' },
              { icon: 'energy', text: 'พลังงาน -36% (หลัง 00:00 น. ลด 2x)', tone: 'bad' },
              { icon: 'clock', text: 'ใช้เวลา 4 ชม.', tone: 'time' }
            ],
            requirements: [
              { ok: canWorkNow, text: 'ศูนย์จัดหางานเปิด 08:00 - 17:00 น.' },
              { ok: p.food >= cur.foodCost, text: 'ความหิวอย่างน้อย ' + cur.foodCost + '%' }
            ],
            actionType: 'work',
            payload: null,
            ctaIcon: canWorkNow ? cur.icon : 'lock',
            ctaLabel: canWorkNow ? 'ปั่นงาน 4 ชม. (+฿' + ptPay.toLocaleString('en-US') + ')' : 'เปิด 08:00 - 17:00 น.',
            disabled: !canWorkNow || p.food < cur.foodCost
          });
        }
      } else {
        workTiles.push({
          key: 'no_job_hint',
          icon: 'briefcase',
          name: 'ยังไม่มีงานประจำ',
          shortDesc: 'สมัครงานได้ที่แท็บ "สมัครงานใหม่" หรือวิ่งงานไรเดอร์พาร์ทไทม์ข้าง ๆ ได้ทันที!',
          badgeText: 'ว่างงาน',
          badgeIcon: 'warn',
          badgeType: 'time',
          effects: [{ icon: 'sparkle', text: 'วิ่งไรเดอร์หรือเสิร์ฟหมูกระทะหาทุนได้เลย!', tone: 'info' }],
          requirements: [{ ok: false, text: 'เลือกอาชีพที่แท็บ "สมัครงานใหม่" หรือกดวิ่งไรเดอร์' }],
          actionType: null,
          payload: null,
          ctaIcon: 'briefcase',
          ctaLabel: 'ไปเลือกงานที่แท็บสมัครงานใหม่',
          disabled: true
        });
      }

      // งานเสริมไรเดอร์ 4 ชม.
      var riderJob = DATA.JOBS_MAP.rider;
      if (riderJob) {
        var riderPay = State.getWorkPay(p, riderJob);
        workTiles.push({
          key: 'parttime_rider',
          icon: 'motorcycle',
          name: 'จ๊อบเสริม: ไรเดอร์ 4 ชม.',
          shortDesc: 'วิ่งรับ-ส่งอาหารเวลาทำการศูนย์จัดหางาน 08:00 - 17:00 น. (มีมอไซค์ +฿300)',
          badgeText: !locStat.parttimeOpen ? 'ปิดทำการ' : '+฿' + riderPay.toLocaleString('en-US'),
          badgeIcon: !locStat.parttimeOpen ? 'lock' : 'motorcycle',
          badgeType: !locStat.parttimeOpen ? 'time' : 'gain',
          effects: [
            { icon: 'cash', text: 'เงินสด ++ (+฿' + riderPay.toLocaleString('en-US') + ')', tone: 'good' },
            { icon: 'star_xp', text: 'Job EXP +15%', tone: 'info' },
            { icon: 'energy', text: 'พลังงาน -36% / หิว -12', tone: 'bad' },
            { icon: 'clock', text: 'ใช้เวลา 4 ชม.', tone: 'time' }
          ],
          requirements: [
            { ok: locStat.parttimeOpen, text: 'ศูนย์จัดหางานเปิด 08:00 - 17:00 น.' },
            { ok: p.food >= 12, text: 'ความหิวอย่างน้อย 12%' }
          ],
          actionType: 'work_parttime',
          payload: 'rider',
          ctaIcon: locStat.parttimeOpen ? 'motorcycle' : 'lock',
          ctaLabel: locStat.parttimeOpen ? 'ออกวิ่งไรเดอร์ 4 ชม. (+฿' + riderPay.toLocaleString('en-US') + ')' : 'ปิดทำการ (เปิด 08:00 - 17:00)',
          disabled: !locStat.parttimeOpen || p.food < 12
        });
      }

      var hasTornClothes = State.hasStatus && State.hasStatus(p, 'torn_clothes');
      var applyTiles = DATA.JOBS.map(function (job) {
        var isCurrent = p.jobId === job.id;
        var reqCheck = State.canApplyJob(p, job);
        var slotOpen = job.jobType === 'fulltime' ? locStat.fulltimeOpen : locStat.parttimeOpen;
        var reqs = [
          {
            ok: slotOpen,
            text: 'ศูนย์จัดหางานเปิด 08:00 - 17:00 น.'
          },
          {
            ok: !hasTornClothes,
            text: hasTornClothes ? 'เสื้อผ้าขาด! ซื้อชุดใหม่ที่ห้าง/ตลาดก่อนสมัคร' : 'แต่งกายเรียบร้อย'
          }
        ];
        if (job.reqCourseId) {
          var rc = DATA.COURSES_MAP[job.reqCourseId];
          reqs.push({ ok: State.hasCourse(p, job.reqCourseId), text: 'วุฒิ ' + (rc ? rc.shortName : job.reqCourseId) });
        } else {
          reqs.push({ ok: true, text: 'ไม่ต้องใช้วุฒิการศึกษา' });
        }
        (job.reqItems || []).forEach(function (iid) {
          var it = DATA.ITEMS_MAP[iid];
          reqs.push({ ok: State.hasItem(p, iid), text: 'ไอเทม: ' + (it ? it.name : iid) });
        });

        return {
          key: 'apply_' + job.id,
          icon: job.icon,
          name: job.title,
          shortDesc: job.description,
          badgeText: isCurrent ? 'งานปัจจุบัน' : '฿' + job.pay.toLocaleString('en-US') + '/กะ',
          badgeIcon: isCurrent ? 'check' : 'cash',
          badgeType: isCurrent ? 'owned' : 'gain',
          owned: isCurrent,
          effects: [
            { icon: 'cash', text: 'รายได้/กะ ' + (job.level >= 4 ? '+++' : '++') + ' (฿' + job.pay.toLocaleString('en-US') + ')', tone: 'good' },
            { icon: 'briefcase', text: 'เพดานการงาน ' + job.careerCap + '%', tone: 'info' },
            { icon: 'clock', text: 'สมัคร 45 น. / กะละ ' + State.formatDuration(job.durationMinutes), tone: 'time' }
          ],
          requirements: reqs,
          actionType: 'apply_job',
          payload: job.id,
          ctaIcon: isCurrent ? 'check' : !slotOpen || hasTornClothes ? 'lock' : job.icon,
          ctaLabel: isCurrent
            ? 'กำลังทำอาชีพนี้อยู่'
            : !slotOpen
            ? 'อยู่นอกเวลาทำการ'
            : hasTornClothes
            ? 'เสื้อผ้าขาด! สมัครไม่ได้'
            : 'สมัครงานนี้ (45 นาที)',
          disabled: isCurrent || !slotOpen || hasTornClothes || !reqCheck.ok
        };
      });

      return [
        { id: 'job_work', icon: 'briefcase', label: 'เข้ากะทำงาน', items: workTiles },
        { id: 'job_apply', icon: 'crown', label: 'สมัครงานใหม่', items: applyTiles }
      ];
    }

    if (locId === 'mall') {
      var mallSale = Boolean(gameState.marketSaleOwnerId && (gameState.marketSaleDiscount || 0) > 0);
      function mapShopItem(itemId) {
        var it = DATA.ITEMS_MAP[itemId];
        var owned = State.hasItem(p, it.id);
        var itemPrice = State.getEffectivePrice(it.price, gameState);
        var itemEffs = [
          { icon: 'sparkle', text: it.effectText, tone: 'good' },
          { icon: 'happy', text: 'ความสุข ++ (+' + it.happyBonus + '%)', tone: 'good' },
          { icon: 'clock', text: 'ใช้เวลา ' + State.formatDuration(it.durationMinutes), tone: 'time' }
        ];
        if (!owned && mallSale && itemPrice < it.price) {
          itemEffs.unshift({ icon: 'sale_tag', text: 'ลดล้างสต็อก -30% (ปกติ ฿' + it.price.toLocaleString('en-US') + ')', tone: 'good' });
        }
        return {
          key: 'shop_' + it.id,
          icon: it.icon,
          name: it.name,
          shortDesc: it.description,
          badgeText: owned
            ? 'มีแล้ว'
            : !locStat.open
            ? 'ห้างปิด'
            : '-฿' + itemPrice.toLocaleString('en-US') + (mallSale && itemPrice < it.price ? ' (-30%)' : ''),
          badgeIcon: owned ? 'check' : !locStat.open ? 'lock' : mallSale ? 'sale_tag' : 'cash',
          badgeType: owned ? 'owned' : !locStat.open ? 'time' : 'money',
          owned: owned,
          effects: itemEffs,
          requirements: owned
            ? [{ ok: true, text: 'ซื้อเป็นเจ้าของแล้ว' }]
            : [
                { ok: locStat.open, text: 'ห้างเปิดทุกวัน 10:00 - 22:00 น.' },
                { ok: p.cash >= itemPrice, text: 'เงินสด ฿' + itemPrice.toLocaleString('en-US') }
              ],
          actionType: 'buy_item',
          payload: it.id,
          ctaIcon: owned ? 'check' : !locStat.open ? 'lock' : it.icon,
          ctaLabel: owned
            ? 'ซื้อเป็นเจ้าของแล้ว'
            : !locStat.open
            ? 'ห้างปิด (เปิด 10:00 - 22:00 น.)'
            : 'ซื้อเลย (-฿' + itemPrice.toLocaleString('en-US') + ')',
          disabled: owned || !locStat.open || p.cash < itemPrice
        };
      }

      var gearTab = ['motorcycle', 'phone', 'suit', 'computer'].map(mapShopItem);
      var roomAndChillTab = [mapShopItem('aircon'), mapShopItem('soft_bed')].concat(
        DATA.LEISURE_ACTIONS.map(function (leis) {
          return {
            key: leis.id,
            icon: leis.icon,
            name: leis.name,
            shortDesc: leis.description,
            badgeText: !locStat.open ? 'ห้างปิด' : '-฿' + leis.price,
            badgeIcon: !locStat.open ? 'lock' : 'cash',
            badgeType: !locStat.open ? 'time' : 'money',
            effects: [
              { icon: 'happy', text: 'ความสุข ' + (leis.happyGain >= 15 ? '+++' : '++') + ' (+' + leis.happyGain + '%)', tone: 'good' },
              { icon: 'heart', text: 'สุขภาพ + (+5%)', tone: 'good' },
              { icon: 'clock', text: 'ใช้เวลา ' + State.formatDuration(leis.durationMinutes), tone: 'time' }
            ],
            requirements: [
              { ok: locStat.open, text: 'ห้างเปิดทุกวัน 10:00 - 22:00 น.' },
              { ok: p.cash >= leis.price, text: 'เงินสด ฿' + leis.price }
            ],
            actionType: 'leisure',
            payload: leis.id,
            ctaIcon: locStat.open ? leis.icon : 'lock',
            ctaLabel: locStat.open ? 'จัดกิจกรรมนี้ (-฿' + leis.price + ')' : 'ห้างเปิด 10:00 - 22:00 น.',
            disabled: !locStat.open || p.cash < leis.price
          };
        })
      );

      var petsTab = (DATA.PETS || []).map(function (pet) {
        var ownedPet = (p.pets || []).indexOf(pet.id) !== -1;
        var petPrice = State.getEffectivePrice(pet.price, gameState);
        return {
          key: 'pet_' + pet.id,
          icon: pet.icon,
          name: pet.name,
          shortDesc: pet.description,
          badgeText: ownedPet
            ? 'เลี้ยงอยู่'
            : !locStat.open
            ? 'ห้างปิด'
            : '-฿' + petPrice.toLocaleString('en-US') + (mallSale && petPrice < pet.price ? ' (-30%)' : ''),
          badgeIcon: ownedPet ? 'check' : !locStat.open ? 'lock' : 'cash',
          badgeType: ownedPet ? 'owned' : !locStat.open ? 'time' : 'money',
          owned: ownedPet,
          effects: [
            { icon: 'sparkle', text: pet.effectText, tone: 'good' },
            { icon: 'happy', text: 'รับเลี้ยงครั้งแรก ความสุข +' + pet.happyBonus + '%', tone: 'good' },
            { icon: 'clock', text: 'ใช้เวลา ' + State.formatDuration(pet.durationMinutes), tone: 'time' }
          ],
          requirements: ownedPet
            ? [{ ok: true, text: 'อยู่ในห้องหอพักป้าสมรแล้ว' }]
            : [
                { ok: locStat.open, text: 'ห้างเปิดทุกวัน 10:00 - 22:00 น.' },
                { ok: p.cash >= petPrice, text: 'เงินสด ฿' + petPrice.toLocaleString('en-US') }
              ],
          actionType: 'buy_pet',
          payload: pet.id,
          ctaIcon: ownedPet ? 'check' : !locStat.open ? 'lock' : pet.icon,
          ctaLabel: ownedPet ? 'เลี้ยงอยู่ในห้องแล้ว' : !locStat.open ? 'ห้างปิด' : 'รับเลี้ยง (-฿' + petPrice.toLocaleString('en-US') + ')',
          disabled: ownedPet || !locStat.open || p.cash < petPrice
        };
      });

      var hasAnyPet = p.pets && p.pets.length > 0;
      var pf = DATA.PET_FOOD;
      if (pf) {
        var pfPrice = State.getEffectivePrice(pf.price, gameState);
        petsTab.push({
          key: 'pet_food',
          icon: pf.icon,
          name: pf.name,
          shortDesc: pf.description,
          badgeText: !locStat.open ? 'ห้างปิด' : '-฿' + pfPrice,
          badgeIcon: !locStat.open ? 'lock' : 'cash',
          badgeType: !locStat.open ? 'time' : 'money',
          effects: [
            { icon: 'happy', text: 'ความสุข +++ (+' + pf.happyGain + '%)', tone: 'good' },
            { icon: 'heart', text: 'สุขภาพ + (+' + pf.healthGain + '%)', tone: 'good' },
            { icon: 'clock', text: 'ใช้เวลา ' + State.formatDuration(pf.durationMinutes), tone: 'time' }
          ],
          requirements: [
            { ok: locStat.open, text: 'ห้างเปิดทุกวัน 10:00 - 22:00 น.' },
            { ok: hasAnyPet, text: 'ต้องมีสัตว์เลี้ยงอย่างน้อย 1 ตัว' },
            { ok: p.cash >= pfPrice, text: 'เงินสด ฿' + pfPrice }
          ],
          actionType: 'buy_pet_food',
          payload: null,
          ctaIcon: locStat.open ? pf.icon : 'lock',
          ctaLabel: !hasAnyPet ? 'รับเลี้ยงสัตว์ก่อนนะ!' : !locStat.open ? 'ห้างปิด' : 'ซื้ออาหารป้อนน้อง (-฿' + pfPrice + ')',
          disabled: !locStat.open || !hasAnyPet || p.cash < pfPrice
        });
      }

      var mallCardsApi = LifeGrind.Cards;
      var mallPackPrice = mallCardsApi ? mallCardsApi.MYSTERY_PACK_PRICE : 400;
      var mallMaxHand = mallCardsApi ? mallCardsApi.MAX_HAND_SIZE : 5;
      var mallCurHand = Array.isArray(p.cards) ? p.cards.length : 0;
      var mallHandFull = mallCurHand >= mallMaxHand;

      var cardsAndSupplyTab = (DATA.CONSUMABLES || []).map(function (cons) {
        var cPrice = State.getEffectivePrice(cons.price, gameState);
        return {
          key: 'mall_cons_' + cons.id,
          icon: cons.icon,
          name: cons.name,
          shortDesc: cons.description,
          badgeText: !locStat.open ? 'ห้างปิด' : '-฿' + cPrice + (mallSale && cPrice < cons.price ? ' (-30%)' : ''),
          badgeIcon: !locStat.open ? 'lock' : 'backpack',
          badgeType: !locStat.open ? 'time' : 'money',
          effects: [
            { icon: 'energy', text: 'พลังงาน ++ (+' + cons.energyGain + '%)', tone: 'good' },
            { icon: 'happy', text: 'ความสุข + (+' + cons.happyGain + '%)', tone: 'good' },
            { icon: 'backpack', text: 'เก็บใส่กระเป๋าเป้', tone: 'info' },
            { icon: 'clock', text: 'ใช้เวลา ' + State.formatDuration(cons.durationMinutes), tone: 'time' }
          ],
          requirements: [
            { ok: locStat.open, text: 'ห้างเปิดทุกวัน 10:00 - 22:00 น.' },
            { ok: p.cash >= cPrice, text: 'เงินสด ฿' + cPrice }
          ],
          actionType: 'buy_consumable',
          payload: cons.id,
          ctaIcon: locStat.open ? cons.icon : 'lock',
          ctaLabel: locStat.open ? 'ซื้อใส่กระเป๋า (-฿' + cPrice + ')' : 'ห้างเปิด 10:00 - 22:00 น.',
          disabled: !locStat.open || p.cash < cPrice
        };
      }).concat([
        {
          key: 'mall_mystery_card',
          icon: 'gift',
          name: 'ซองสุ่มการ์ดปริศนา (฿' + mallPackPrice + ')',
          shortDesc: 'สุ่มการ์ดแอ็กชัน 1 ใบเข้ามือทันที (ป่วนเพื่อน / บัฟตัวเอง / การ์ดแก้ทาง / อีเวนต์โลก)',
          badgeText: mallHandFull ? 'มือเต็ม (' + mallCurHand + '/' + mallMaxHand + ')' : !locStat.open ? 'ห้างปิด' : '-฿' + mallPackPrice,
          badgeIcon: mallHandFull ? 'warn' : !locStat.open ? 'lock' : 'card',
          badgeType: mallHandFull || !locStat.open ? 'time' : 'money',
          effects: [
            { icon: 'card', text: 'สุ่มการ์ด 1 ใบจากสำรับ 14 ใบ', tone: 'good' },
            { icon: 'spy_glass', text: 'ถือได้สูงสุด ' + mallMaxHand + ' ใบในมือ', tone: 'info' },
            { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
          ],
          requirements: [
            { ok: locStat.open, text: 'ห้างเปิด 10:00 - 22:00 น.' },
            { ok: !mallHandFull, text: 'ช่องการ์ดบนมือว่าง (' + mallCurHand + '/' + mallMaxHand + ' ใบ)' },
            { ok: p.cash >= mallPackPrice, text: 'เงินสด ฿' + mallPackPrice }
          ],
          actionType: 'buy_mystery_card',
          payload: null,
          ctaIcon: !locStat.open || mallHandFull ? 'lock' : 'gift',
          ctaLabel: mallHandFull ? 'การ์ดบนมือเต็มแล้ว (5/5 ใบ)' : !locStat.open ? 'ห้างปิด' : 'เปิดซองสุ่มการ์ด! (-฿' + mallPackPrice + ')',
          disabled: !locStat.open || mallHandFull || p.cash < mallPackPrice
        },
        {
          key: 'mall_clothes',
          icon: 'suit',
          name: 'เสื้อผ้าชุดใหม่ (฿' + State.getEffectivePrice(200, gameState) + ')',
          shortDesc: 'เปลี่ยนชุดใหม่แก้สถานะ "เสื้อผ้าขาด" ทันที + เพิ่มความสุข +5%',
          badgeText: !locStat.open ? 'ห้างปิด' : '-฿' + State.getEffectivePrice(200, gameState),
          badgeIcon: !locStat.open ? 'lock' : 'suit',
          badgeType: !locStat.open ? 'time' : 'money',
          effects: [
            { icon: 'sparkle', text: 'รักษาสถานะ "เสื้อผ้าขาด" ทันที', tone: 'good' },
            { icon: 'happy', text: 'ความสุข + (+5%)', tone: 'good' },
            { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
          ],
          requirements: [
            { ok: locStat.open, text: 'ห้างเปิด 10:00 - 22:00 น.' },
            { ok: p.cash >= State.getEffectivePrice(200, gameState), text: 'เงินสด ฿' + State.getEffectivePrice(200, gameState) }
          ],
          actionType: 'buy_clothes',
          payload: null,
          ctaIcon: locStat.open ? 'suit' : 'lock',
          ctaLabel: locStat.open ? 'ซื้อชุดใหม่ (-฿' + State.getEffectivePrice(200, gameState) + ')' : 'ห้างปิด',
          disabled: !locStat.open || p.cash < State.getEffectivePrice(200, gameState)
        },
        {
          key: 'mall_sandals',
          icon: 'status_sandals',
          name: 'รองเท้าแตะคู่ใหม่ (฿' + State.getEffectivePrice(150, gameState) + ')',
          shortDesc: 'เปลี่ยนรองเท้าใหม่! แก้สถานะ "รองเท้าแตะขาด" เดินไวปกติ + ความสุข +4%',
          badgeText: !locStat.open ? 'ห้างปิด' : '-฿' + State.getEffectivePrice(150, gameState),
          badgeIcon: !locStat.open ? 'lock' : 'status_sandals',
          badgeType: !locStat.open ? 'time' : 'money',
          effects: [
            { icon: 'sparkle', text: 'แก้สถานะ "รองเท้าแตะขาด" และ "เหม่อลอย"', tone: 'good' },
            { icon: 'happy', text: 'ความสุข + (+4%)', tone: 'good' },
            { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
          ],
          requirements: [
            { ok: locStat.open, text: 'ห้างเปิด 10:00 - 22:00 น.' },
            { ok: p.cash >= State.getEffectivePrice(150, gameState), text: 'เงินสด ฿' + State.getEffectivePrice(150, gameState) }
          ],
          actionType: 'buy_sandals',
          payload: null,
          ctaIcon: locStat.open ? 'status_sandals' : 'lock',
          ctaLabel: locStat.open ? 'ซื้อรองเท้าใหม่ (-฿' + State.getEffectivePrice(150, gameState) + ')' : 'ห้างปิด',
          disabled: !locStat.open || p.cash < State.getEffectivePrice(150, gameState)
        },
        (function () {
          var mallTickets = Array.isArray(p.lotteryTickets) ? p.lotteryTickets : [];
          var mallMaxTickets = State.CONSTANTS.LOTTERY_MAX_TICKETS_PER_DRAW || 3;
          var mallTicketPrice = State.CONSTANTS.LOTTERY_TWO_DIGIT_PRICE || 100;
          var mallTicketsFull = mallTickets.length >= mallMaxTickets;
          return {
            key: 'mall_lottery_2d',
            icon: 'lottery',
            name: 'ซื้อสลากกินแบ่ง (฿' + mallTicketPrice + '/ใบ)',
            shortDesc: 'เลือกเลขท้าย 2 ตัว (00-99) หรือสุ่มเลขเด็ด ลุ้นออกรางวัลทุก ๆ 3 รอบ! (' + mallTickets.length + '/' + mallMaxTickets + ' ใบ)',
            badgeText: mallTicketsFull
              ? 'ครบ ' + mallTickets.length + '/' + mallMaxTickets + ' ใบ'
              : !locStat.open
              ? 'ห้างปิด'
              : '-฿' + mallTicketPrice,
            badgeIcon: mallTicketsFull ? 'check' : !locStat.open ? 'lock' : 'lottery',
            badgeType: mallTicketsFull ? 'owned' : !locStat.open ? 'time' : 'money',
            effects: [
              { icon: 'trophy', text: 'ตรงเลข 2 ตัว: +฿3,000 (สุข +25%)', tone: 'good' },
              { icon: 'cash', text: 'เลขกลับ: +฿500 (สุข +10%)', tone: 'good' },
              { icon: 'clock', text: 'ใช้เวลา 30 นาที / ใบ', tone: 'time' }
            ],
            requirements: [
              { ok: locStat.open, text: 'ห้างเปิด 10:00 - 22:00 น.' },
              { ok: !mallTicketsFull, text: 'ซื้อได้สูงสุด ' + mallMaxTickets + ' ใบ/งวด (' + mallTickets.length + '/' + mallMaxTickets + ')' },
              { ok: p.cash >= mallTicketPrice, text: 'เงินสด ฿' + mallTicketPrice }
            ],
            actionType: 'open_lottery_picker',
            payload: null,
            ctaIcon: mallTicketsFull ? 'check' : !locStat.open ? 'lock' : 'lottery',
            ctaLabel: mallTicketsFull
              ? 'ซื้อครบ 3 ใบแล้ว (รอประกาศผล)'
              : !locStat.open
              ? 'ห้างปิด'
              : 'เลือกเลขท้าย 2 ตัว (-฿' + mallTicketPrice + ')',
            disabled: !locStat.open || mallTicketsFull || p.cash < mallTicketPrice
          };
        })()
      ]).concat(
        (DATA.ACTION_CARDS || []).map(function (card) {
          return {
            key: 'mall_card_' + card.id,
            icon: card.icon,
            name: card.name,
            shortDesc: card.description,
            badgeText: !locStat.open ? 'ห้างปิด' : '-฿' + card.price,
            badgeIcon: !locStat.open ? 'lock' : 'backpack',
            badgeType: !locStat.open ? 'time' : 'money',
            effects: [
              { icon: 'sparkle', text: card.effectText, tone: 'good' },
              { icon: 'backpack', text: 'เก็บการ์ดในกระเป๋า กดใช้เมื่อไหร่ก็ได้', tone: 'info' },
              { icon: 'clock', text: 'ใช้เวลา ' + State.formatDuration(card.durationMinutes), tone: 'time' }
            ],
            requirements: [
              { ok: locStat.open, text: 'ห้างเปิดทุกวัน 10:00 - 22:00 น.' },
              { ok: p.cash >= card.price, text: 'เงินสด ฿' + card.price }
            ],
            actionType: 'buy_action_card',
            payload: card.id,
            ctaIcon: locStat.open ? card.icon : 'lock',
            ctaLabel: locStat.open ? 'ซื้อการ์ดเข้ากระเป๋า (-฿' + card.price + ')' : 'ห้างเปิด 10:00 - 22:00 น.',
            disabled: !locStat.open || p.cash < card.price
          };
        })
      );

      return [
        { id: 'mall_gear', icon: 'motorcycle', label: 'ยานพาหนะ/งาน', items: gearTab },
        { id: 'mall_chill', icon: 'ac', label: 'แต่งห้อง/เที่ยว', items: roomAndChillTab },
        { id: 'mall_pets', icon: 'pet_cat', label: 'สัตว์เลี้ยง', items: petsTab },
        { id: 'mall_cards', icon: 'card_double', label: 'ของใช้ & การ์ด', items: cardsAndSupplyTab }
      ];
    }

    if (locId === 'bank') {
      var bankTilesOpen = Boolean(locStat.open && locStat.counterOpen);
      var counterTiles = [
        {
          key: 'dep_1000',
          icon: 'deposit_1k',
          name: 'ฝากเคาน์เตอร์ ฿1,000',
          shortDesc: 'ฝากเงินสดหน้าเคาน์เตอร์ธนาคาร (08:30 - 15:30 น.) รับดอกเบี้ย 2%',
          badgeText: !bankTilesOpen ? 'ปิดทำการ' : '+฿1,000',
          badgeIcon: !bankTilesOpen ? 'lock' : 'cash',
          badgeType: !bankTilesOpen ? 'time' : 'gain',
          effects: [
            { icon: 'interest', text: 'ดอกเบี้ย + (+2%/สัปดาห์)', tone: 'good' },
            { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
          ],
          requirements: [
            { ok: bankTilesOpen, text: 'ธนาคารเปิด 08:30 - 15:30 น.' },
            { ok: p.cash > 0, text: 'มีเงินสดในตัว' }
          ],
          actionType: 'bank_deposit',
          payload: '1000',
          ctaIcon: bankTilesOpen ? 'deposit_1k' : 'lock',
          ctaLabel: bankTilesOpen ? 'ฝากเงิน ฿1,000 (หรือทั้งหมดที่มี)' : 'ปิดทำการ (เปิด 08:30 - 15:30 น.)',
          disabled: !bankTilesOpen || p.cash <= 0
        },
        {
          key: 'dep_5000',
          icon: 'deposit_5k',
          name: 'ฝากเคาน์เตอร์ ฿5,000',
          shortDesc: 'ฝากก้อนใหญ่หน้าเคาน์เตอร์ (08:30 - 15:30 น.) กินดอกเบี้ย 2% ทุกสัปดาห์',
          badgeText: !bankTilesOpen ? 'ปิดทำการ' : '+฿5,000',
          badgeIcon: !bankTilesOpen ? 'lock' : 'cash',
          badgeType: !bankTilesOpen ? 'time' : 'gain',
          effects: [
            { icon: 'interest', text: 'ดอกเบี้ย ++ (+2%/สัปดาห์)', tone: 'good' },
            { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
          ],
          requirements: [
            { ok: bankTilesOpen, text: 'ธนาคารเปิด 08:30 - 15:30 น.' },
            { ok: p.cash > 0, text: 'มีเงินสดในตัว' }
          ],
          actionType: 'bank_deposit',
          payload: '5000',
          ctaIcon: bankTilesOpen ? 'deposit_5k' : 'lock',
          ctaLabel: bankTilesOpen ? 'ฝากเงินสูงสุด ฿5,000' : 'ปิดทำการ (เปิด 08:30 - 15:30 น.)',
          disabled: !bankTilesOpen || p.cash <= 0
        },
        {
          key: 'lottery_ticket',
          icon: 'lottery',
          name: 'แผงหวยหน้าธนาคาร',
          shortDesc: 'เปิดขายพร้อมธนาคาร 08:30 - 15:30 น. (ลุ้นแจ็กพอต +฿3,500)',
          badgeText: p.lotteryUsedThisWeek ? 'ซื้อแล้ว' : !bankTilesOpen ? 'ปิดทำการ' : '-฿200',
          badgeIcon: p.lotteryUsedThisWeek ? 'check' : !bankTilesOpen ? 'lock' : 'cash',
          badgeType: p.lotteryUsedThisWeek ? 'owned' : !bankTilesOpen ? 'time' : 'money',
          owned: p.lotteryUsedThisWeek,
          effects: [
            { icon: 'sparkle', text: 'ลุ้นโชค +++ (สูงสุด +฿3,500)', tone: 'info' },
            { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
          ],
          requirements: [
            { ok: bankTilesOpen, text: 'ธนาคารเปิด 08:30 - 15:30 น.' },
            { ok: !p.lotteryUsedThisWeek, text: 'จำกัดสัปดาห์ละ 1 ใบ' },
            { ok: p.cash >= 200, text: 'เงินสด ฿200' }
          ],
          actionType: 'buy_lottery',
          payload: null,
          ctaIcon: p.lotteryUsedThisWeek ? 'check' : !bankTilesOpen ? 'lock' : 'lottery',
          ctaLabel: p.lotteryUsedThisWeek
            ? 'ซื้อหวยสัปดาห์นี้ไปแล้ว'
            : !bankTilesOpen
            ? 'ปิดทำการ (เปิด 08:30 - 15:30 น.)'
            : 'จัดไป 1 ใบ (-฿200)',
          disabled: !bankTilesOpen || p.lotteryUsedThisWeek || p.cash < 200
        },
        {
          key: 'bank_card_lucky',
          icon: 'card_lucky',
          name: 'การ์ดเลขเด็ดเจ้าแม่ (พกพา)',
          shortDesc: 'การ์ดแอ็กชันเก็บเข้ากระเป๋าเป้ กดขูดลุ้นโชค ฿300-฿1,800 เมื่อไหร่ก็ได้!',
          badgeText: !bankTilesOpen ? 'ปิดทำการ' : '-฿350',
          badgeIcon: !bankTilesOpen ? 'lock' : 'backpack',
          badgeType: !bankTilesOpen ? 'time' : 'money',
          effects: [
            { icon: 'cash', text: 'ลุ้นรางวัลทันที +฿300 ถึง +฿1,800', tone: 'good' },
            { icon: 'happy', text: 'ความสุข +8%', tone: 'good' },
            { icon: 'backpack', text: 'เก็บไว้ในกระเป๋าใช้ได้ไม่จำกัดรอบ', tone: 'info' },
            { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
          ],
          requirements: [
            { ok: bankTilesOpen, text: 'ธนาคารเปิด 08:30 - 15:30 น.' },
            { ok: p.cash >= 350, text: 'เงินสด ฿350' }
          ],
          actionType: 'buy_action_card',
          payload: 'card_lucky_number',
          ctaIcon: bankTilesOpen ? 'card_lucky' : 'lock',
          ctaLabel: bankTilesOpen ? 'ซื้อการ์ดเลขเด็ด (-฿350)' : 'เปิด 08:30 - 15:30 น.',
          disabled: !bankTilesOpen || p.cash < 350
        }
      ];

      var atmOpenNow = Boolean(locStat.open && locStat.atmOpen);
      var atmTiles = [
        {
          key: 'atm_dep_1000',
          icon: 'atm',
          name: 'ฝากตู้ ATM ฿1,000',
          shortDesc: 'ฝากเงินสดผ่านตู้ ATM ธนาคาร (เปิด 08:30 - 15:30 น.)',
          badgeText: !atmOpenNow ? 'ปิดทำการ' : '+฿1,000',
          badgeIcon: !atmOpenNow ? 'lock' : 'atm',
          badgeType: !atmOpenNow ? 'time' : 'gain',
          effects: [
            { icon: 'interest', text: 'ดอกเบี้ย + (+2%/สัปดาห์)', tone: 'good' },
            { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
          ],
          requirements: [
            { ok: atmOpenNow, text: 'ธนาคารเปิด 08:30 - 15:30 น.' },
            { ok: p.cash > 0, text: 'มีเงินสดในตัว' }
          ],
          actionType: 'atm_deposit',
          payload: '1000',
          ctaIcon: atmOpenNow ? 'atm' : 'lock',
          ctaLabel: atmOpenNow ? 'ฝากตู้ ATM สูงสุด ฿1,000' : 'ปิดทำการ (เปิด 08:30 - 15:30 น.)',
          disabled: !atmOpenNow || p.cash <= 0
        },
        {
          key: 'wd_1000',
          icon: 'atm',
          name: 'ถอน ATM ฿1,000',
          shortDesc: 'กดเงินสดจากตู้ ATM ธนาคาร (เปิด 08:30 - 15:30 น.)',
          badgeText: !atmOpenNow ? 'ปิดทำการ' : '-฿1,000',
          badgeIcon: !atmOpenNow ? 'lock' : 'atm',
          badgeType: 'time',
          effects: [
            { icon: 'cash', text: 'เงินสด + (+฿1,000)', tone: 'info' },
            { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
          ],
          requirements: [
            { ok: atmOpenNow, text: 'ธนาคารเปิด 08:30 - 15:30 น.' },
            { ok: p.bank > 0, text: 'มีเงินในบัญชี (' + formatMoney(p.bank) + ')' }
          ],
          actionType: 'bank_withdraw',
          payload: '1000',
          ctaIcon: atmOpenNow ? 'atm' : 'lock',
          ctaLabel: atmOpenNow ? 'ถอน ATM ฿1,000' : 'ปิดทำการ (เปิด 08:30 - 15:30 น.)',
          disabled: !atmOpenNow || p.bank <= 0
        },
        {
          key: 'wd_5000',
          icon: 'atm',
          name: 'ถอน ATM ฿5,000',
          shortDesc: 'กดเงินสดก้อนใหญ่จากบัญชี (เปิด 08:30 - 15:30 น.)',
          badgeText: !atmOpenNow ? 'ปิดทำการ' : '-฿5,000',
          badgeIcon: !atmOpenNow ? 'lock' : 'atm',
          badgeType: 'time',
          effects: [
            { icon: 'cash', text: 'เงินสด ++ (+฿5,000)', tone: 'info' },
            { icon: 'clock', text: 'ใช้เวลา 30 นาที', tone: 'time' }
          ],
          requirements: [
            { ok: atmOpenNow, text: 'ธนาคารเปิด 08:30 - 15:30 น.' },
            { ok: p.bank > 0, text: 'มีเงินในบัญชี (' + formatMoney(p.bank) + ')' }
          ],
          actionType: 'bank_withdraw',
          payload: '5000',
          ctaIcon: atmOpenNow ? 'atm' : 'lock',
          ctaLabel: atmOpenNow ? 'ถอน ATM สูงสุด ฿5,000' : 'ปิดทำการ (เปิด 08:30 - 15:30 น.)',
          disabled: !atmOpenNow || p.bank <= 0
        }
      ];

      return [
        { id: 'bank_acc', icon: 'bank', label: 'เคาน์เตอร์ & หวย', items: counterTiles },
        { id: 'bank_atm', icon: 'atm', label: 'ตู้ ATM (08:30-15:30)', items: atmTiles }
      ];
    }

    return [{ id: 'empty', icon: 'sparkle', label: 'กิจกรรม', items: [] }];
  }

  function renderMallFallbackSvg() {
    return (
      '<svg class="comic-mall-svg" viewBox="0 0 600 420" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="600" height="420" fill="#a5f3fc"/>' +
      '<rect x="35" y="40" width="530" height="220" rx="18" fill="#f6eedb" stroke="#1b1b22" stroke-width="5"/>' +
      '<rect x="0" y="275" width="600" height="145" fill="#47768c" stroke="#1b1b22" stroke-width="5"/>' +
      '<rect x="175" y="318" width="250" height="54" rx="14" fill="#ffd24c" stroke="#1b1b22" stroke-width="4"/>' +
      '<text x="300" y="352" font-size="22" font-weight="900" text-anchor="middle" fill="#1b1b22">ห้าง &amp; ตลาดนัด</text>' +
      '</svg>'
    );
  }

  function renderDormRoomOverlay(player) {
    var State = LifeGrind.State;
    var DATA = LifeGrind.DATA;
    var propsHtml = '';
    var chipsHtml = '';
    var count = 0;

    DATA.ITEMS.forEach(function (item) {
      if (State.hasItem(player, item.id)) {
        count++;
        chipsHtml +=
          '<span class="dorm-chip"><span class="ci">' +
          icon(item.icon, 14) +
          '</span> ' +
          escapeHtml(item.name) +
          '</span>';
      }
    });

    var petB = State.getPetBonuses(player);
    var petSpritesHtml = '';
    (DATA.PETS || []).forEach(function (pet) {
      if ((player.pets || []).indexOf(pet.id) !== -1) {
        count++;
        chipsHtml +=
          '<span class="dorm-chip dorm-chip-pet"><span class="ci">' +
          icon(pet.icon, 14) +
          '</span> ' +
          escapeHtml(pet.name) +
          '</span>';
        petSpritesHtml +=
          '<div class="room-pet-sprite room-pet-' +
          pet.id +
          '"><span class="ci">' +
          icon(pet.icon, 44) +
          '</span><span class="room-pet-tag">' +
          escapeHtml(pet.name) +
          '</span></div>';
      }
    });

    if (player.foodStock > 0) {
      chipsHtml +=
        '<span class="dorm-chip"><span class="ci">' +
        icon('lunchbox', 14) +
        '</span> เสบียง ' +
        player.foodStock +
        ' ชุด</span>';
    }
    if (!chipsHtml) {
      chipsHtml = '<span class="dorm-chip empty">ยังไม่มีของแต่งห้องหรือสัตว์เลี้ยง — แวะช้อปได้ที่ ห้าง/ตลาดนัด!</span>';
    }

    var stickers = [
      { id: 'aircon', svg: 'ac', label: 'แอร์เย็นฉ่ำ' },
      { id: 'soft_bed', svg: 'bed', label: 'เตียงนุ่มโรงแรม' },
      { id: 'computer', svg: 'pc', label: 'คอมทำงาน' },
      { id: 'suit', svg: 'suit', label: 'ชุดสูทเท่' },
      { id: 'phone', svg: 'phone', label: 'มือถือ 5G' },
      { id: 'motorcycle', svg: 'motorcycle', label: 'มอไซค์หน้าหอ' }
    ];
    stickers.forEach(function (st) {
      if (State.hasItem(player, st.id)) {
        propsHtml +=
          '<div class="room-sticker room-sticker-' +
          st.id +
          '"><span class="ci">' +
          icon(st.svg, 42) +
          '</span><span>' +
          st.label +
          '</span></div>';
      }
    });
    if (player.foodStock > 0) {
      propsHtml +=
        '<div class="room-sticker room-sticker-food"><span class="ci">' +
        icon('lunchbox', 42) +
        '</span><span>เสบียง ' +
        player.foodStock +
        ' ชุด</span></div>';
    }

    var relax = State.getRelaxBonuses(player);
    var buffParts = [];
    if (relax.happy > 0 || relax.health > 0) {
      buffParts.push('นอนพัก: สุข +' + relax.happy + '% / สุขภาพ +' + relax.health + '%');
    }
    if (petB.dailyHappy > 0 || petB.payBonusPct > 0) {
      buffParts.push(
        'สัตว์เลี้ยง: สุข +' +
          petB.dailyHappy +
          '%/วัน & ค่าจ้าง +' +
          Math.round(petB.payBonusPct * 100) +
          '%'
      );
    }
    var buffText =
      buffParts.length > 0
        ? 'ROOM & PET BUFF: ' + buffParts.join(' • ')
        : 'RELAX: ยังไม่มีบัฟ (ช้อปแอร์/เตียงนุ่ม หรือรับเลี้ยงสัตว์ที่ห้าง!)';

    return (
      '<div class="dorm-room-overlay">' +
      '<div class="dorm-room-banner">' +
      '<div class="dorm-banner-head">' +
      '<span class="dorm-banner-title"><span class="ci">' +
      icon('key', 18) +
      '</span> ห้องพักหอป้าสมร</span>' +
      '<span class="dorm-banner-count">ของห้อง &amp; สัตว์เลี้ยง ' +
      count +
      '/' +
      (DATA.ITEMS.length + (DATA.PETS ? DATA.PETS.length : 0)) +
      '</span>' +
      '</div>' +
      '<div class="dorm-buff-badge"><span class="ci">' +
      icon('sparkle', 13) +
      '</span> ' +
      buffText +
      '</div>' +
      '<div class="dorm-banner-items">' +
      chipsHtml +
      '</div>' +
      '</div>' +
      propsHtml +
      petSpritesHtml +
      '</div>'
    );
  }

  function renderInspectorHtml(item) {
    if (!item) {
      return '<div class="insp-desc">เลือกรายการทางซ้ายเพื่อดูรายละเอียด</div>';
    }

    var effectsHtml = '';
    (item.effects || []).forEach(function (ef) {
      effectsHtml +=
        '<span class="eff-pill eff-' +
        (ef.tone || 'info') +
        '"><span class="ci">' +
        icon(ef.icon, 16) +
        '</span><span>' +
        escapeHtml(ef.text) +
        '</span></span>';
    });

    var reqsHtml = '';
    (item.requirements || []).forEach(function (rq) {
      reqsHtml +=
        '<div class="req-row ' +
        (rq.ok ? 'req-ok' : 'req-fail') +
        '"><span class="ci">' +
        icon(rq.ok ? 'check' : 'cross', 16) +
        '</span><span>' +
        escapeHtml(rq.text) +
        '</span></div>';
    });

    var ctaAttrs = item.actionType
      ? 'data-action="' +
        item.actionType +
        '"' +
        (item.payload !== null && item.payload !== undefined
          ? ' data-payload="' + escapeHtml(item.payload) + '"'
          : '')
      : '';

    return (
      '<div>' +
      '<div class="insp-head">' +
      '<div class="insp-icon">' +
      icon(item.icon, 44) +
      '</div>' +
      '<div>' +
      '<div class="insp-title">' +
      escapeHtml(item.name) +
      '</div>' +
      '<div class="insp-desc">' +
      escapeHtml(item.shortDesc) +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div style="margin-top:8px;">' +
      '<div class="insp-section-title">ผลลัพธ์ (EFFECT)</div>' +
      '<div class="effect-badges">' +
      effectsHtml +
      '</div>' +
      '</div>' +
      '<div style="margin-top:8px;">' +
      '<div class="insp-section-title">เงื่อนไข (REQUIREMENTS)</div>' +
      '<div class="req-list">' +
      reqsHtml +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="insp-hotkey-row">' +
      (item.actionType && !item.disabled
        ? '<div class="insp-hotkey-tip">ดับเบิลคลิกช่องรายการ หรือกด Space / Enter เพื่อทำทันที</div>'
        : '') +
      '<button id="btn-inspector-cta" type="button" class="insp-cta' +
      (item.owned ? ' cta-owned' : '') +
      '" ' +
      ctaAttrs +
      (item.disabled ? ' disabled' : '') +
      '><span class="ci">' +
      icon(item.ctaIcon || item.icon, 18) +
      '</span><span>' +
      escapeHtml(item.ctaLabel) +
      '</span></button>' +
      '</div>'
    );
  }

  function renderLocationModal(gameState) {
    if (!uiState.locationModalOpen) return;

    var p = LifeGrind.State.getActivePlayer(gameState);
    if (!p) return;
    var loc = LifeGrind.DATA.LOCATIONS_MAP[p.location];
    if (!loc) return;

    var win = document.getElementById('location-window');
    win.style.setProperty('--loc-theme', loc.themeColor || '#1e3a6d');
    win.style.setProperty('--loc-theme-text', loc.themeText || '#ffffff');

    document.getElementById('location-modal-icon').innerHTML = icon(loc.icon, 26);
    document.getElementById('location-modal-title').textContent = loc.name;
    document.getElementById('location-modal-sub').textContent = loc.subtitle;

    var hoursBadgeEl = document.getElementById('location-hours-badge');
    if (hoursBadgeEl) {
      var locStat = LifeGrind.State.getLocationStatus(loc.id, p.currentMinutes, p.dayOfWeek);
      hoursBadgeEl.textContent = 'เวลาเปิด-ปิด: ' + (loc.scheduleText || '') + ' • ' + locStat.badge;
      hoursBadgeEl.className =
        'loc-hours-badge' +
        (!locStat.open ? ' is-closed' : '');
    }

    var tabs = getLocationTabsAndItems(gameState, loc.id);
    var activeTab = tabs.find(function (t) {
      return t.id === uiState.activeTabId;
    });
    if (!activeTab) {
      activeTab = tabs[0];
      uiState.activeTabId = activeTab.id;
    }

    // Render Category Tabs with small SVG icons
    var tabsHtml = '';
    tabs.forEach(function (t) {
      tabsHtml +=
        '<button type="button" class="loc-tab-btn' +
        (t.id === activeTab.id ? ' active' : '') +
        '" data-loc-tab="' +
        t.id +
        '"><span class="ci">' +
        icon(t.icon || 'sparkle', 17) +
        '</span><span>' +
        escapeHtml(t.label) +
        '</span></button>';
    });
    document.getElementById('location-tabs').innerHTML = tabsHtml;

    var selectedItem = activeTab.items.find(function (it) {
      return it.key === uiState.selectedItemKey;
    });
    if (!selectedItem && activeTab.items.length > 0) {
      selectedItem = activeTab.items[0];
      uiState.selectedItemKey = selectedItem.key;
    }

    // Render 3-Column Square Item Grid with 48px SVG icons
    var gridHtml = '';
    activeTab.items.forEach(function (it) {
      var pillCls =
        it.badgeType === 'time'
          ? 'pill-time'
          : it.badgeType === 'gain'
            ? 'pill-gain'
            : it.badgeType === 'owned'
              ? 'pill-owned'
              : '';
      var hasFailReq = (it.requirements || []).some(function (r) {
        return !r.ok;
      });
      gridHtml +=
        '<button type="button" class="grid-tile' +
        (selectedItem && it.key === selectedItem.key ? ' selected' : '') +
        (it.disabled && !it.owned ? ' is-disabled' : '') +
        (it.owned ? ' is-owned' : '') +
        '" data-grid-key="' +
        escapeHtml(it.key) +
        '">' +
        (hasFailReq && !it.owned ? '<span class="tile-lock-badge">' + icon('lock', 13) + '</span>' : '') +
        '<span class="tile-icon">' +
        icon(it.icon, 44) +
        '</span>' +
        '<span class="tile-name">' +
        escapeHtml(it.name) +
        '</span>' +
        '<span class="tile-price-pill ' +
        pillCls +
        '">' +
        (it.badgeIcon ? '<span class="ci">' + icon(it.badgeIcon, 12) + '</span>' : '') +
        '<span>' +
        escapeHtml(it.badgeText) +
        '</span></span>' +
        '</button>';
    });
    document.getElementById('location-grid').innerHTML = gridHtml;

    document.getElementById('location-inspector').innerHTML = renderInspectorHtml(selectedItem);

    // Render Right Speech Bubble (hidden for dorm) & Full-Bleed Scene
    var speechEl = document.getElementById('location-speech');
    if (loc.id === 'dorm') {
      speechEl.className = 'npc-speech-bubble hidden';
      speechEl.innerHTML = '';
    } else {
      speechEl.className = 'npc-speech-bubble tone-' + (uiState.speech.tone || 'normal');
      speechEl.innerHTML =
        '<div class="speech-speaker"><span class="ci">' +
        icon(loc.npcIcon || 'npc', 16) +
        '</span> ' +
        escapeHtml(loc.npcName) +
        '</div>' +
        '<div class="speech-text">"' +
        escapeHtml(uiState.speech.text || loc.speeches.welcome) +
        '"</div>';
    }

    var sceneEl = document.getElementById('location-scene');
    if (loc.sceneBase) {
      var existingImg = sceneEl.querySelector('.scene-photo');
      var alreadyLoadedHere = sceneEl.dataset.sceneLoc === loc.id && existingImg;
      if (!alreadyLoadedHere) {
        sceneEl.dataset.sceneLoc = loc.id;
        var jpgPath = loc.sceneBase + '.jpg';
        var pngPath = loc.sceneBase + '.png';
        sceneEl.innerHTML =
          '<img class="scene-photo" src="' +
          jpgPath +
          '" data-fallback-png="' +
          pngPath +
          '" alt="' +
          escapeHtml(loc.name) +
          '" draggable="false" />' +
          (loc.id === 'dorm' ? renderDormRoomOverlay(p) : '');

        var imgEl = sceneEl.querySelector('.scene-photo');
        if (imgEl) {
          imgEl.onerror = function () {
            if (!this.dataset.triedPng) {
              this.dataset.triedPng = '1';
              this.src = this.dataset.fallbackPng;
            } else {
              this.onerror = null;
              sceneEl.innerHTML = renderMallFallbackSvg() + (loc.id === 'dorm' ? renderDormRoomOverlay(p) : '');
            }
          };
        }
      } else if (loc.id === 'dorm') {
        var oldOverlay = sceneEl.querySelector('.dorm-room-overlay');
        if (oldOverlay) oldOverlay.outerHTML = renderDormRoomOverlay(p);
      }
    } else {
      sceneEl.dataset.sceneLoc = loc.id;
      sceneEl.innerHTML = renderMallFallbackSvg();
    }
  }

  function openLocationModal(gameState, resetSpeech) {
    setHoveredLocation(null);
    uiState.locationModalOpen = true;
    var active = LifeGrind.State.getActivePlayer(gameState);
    var locId = active ? active.location : 'dorm';
    var tabs = getLocationTabsAndItems(gameState, locId);
    uiState.activeTabId = tabs[0] ? tabs[0].id : null;
    uiState.selectedItemKey =
      tabs[0] && tabs[0].items[0] ? tabs[0].items[0].key : null;
    if (resetSpeech !== false) {
      setNpcSpeech(locId, 'welcome');
    }
    openModal('modal-location');
    renderLocationModal(gameState);
  }

  function closeLocationModal() {
    uiState.locationModalOpen = false;
    closeModal('modal-location');
  }

  function renderPersonalGoalsHtml(viewerPlayer, gameState) {
    var State = LifeGrind.State;
    var actor = viewerPlayer || State.getActivePlayer(gameState);
    var pg = State.getGoals(actor, gameState);

    var starBanner =
      '<div class="star-compare-banner">' +
      '<div class="star-compare-side"><span><span class="ci">' +
      icon('star_gold', 18) +
      '</span> คะแนนดาวของคุณ (' +
      escapeHtml(actor.name) +
      '):</span> <strong>' +
      (pg.starScore || 0).toLocaleString('en-US') +
      '</strong></div>' +
      '<div class="star-compare-side"><span>ความคืบหน้ารวม:</span> <strong>' +
      pg.avgPct +
      '%</strong></div>' +
      '</div>';

    var rows = [
      {
        iconKey: 'cash',
        title: 'เงินเก็บสุทธิ (เป้า ' + formatMoney(pg.targetMoney) + ' • ' + pg.targets.wealth + '%)',
        pPct: pg.moneyPct,
        pText: formatMoney(pg.netWorth),
        fillCls: 'nb-green'
      },
      {
        iconKey: 'happy',
        title: 'ความสุข (เป้า ' + pg.targets.happiness + '%)',
        pPct: pg.happinessPct,
        pText: pg.rawHappiness + '%',
        fillCls: 'nb-pink'
      },
      {
        iconKey: 'grad_cap',
        title: 'การศึกษา (เป้า ' + pg.targets.education + '%)',
        pPct: pg.educationPct,
        pText: pg.rawEducation + '%',
        fillCls: 'nb-blue'
      },
      {
        iconKey: 'briefcase',
        title: 'การงาน (เป้า ' + pg.targets.career + '%)',
        pPct: pg.careerPct,
        pText: pg.rawCareer + '%',
        fillCls: 'nb-orange'
      }
    ];

    var html = starBanner;
    rows.forEach(function (r) {
      html +=
        '<div class="goal-compare-card">' +
        '<div class="goal-compare-head"><span class="ci">' +
        icon(r.iconKey, 16) +
        '</span> <span>' +
        r.title +
        '</span></div>' +
        '<div class="goal-bars-pair">' +
        '<div class="goal-bar-line"><span>' +
        escapeHtml(actor.name) +
        '</span><div class="comic-track"><div class="comic-fill ' +
        r.fillCls +
        '" style="width:' +
        r.pPct +
        '%"></div></div><span class="num-right">' +
        r.pText +
        '</span></div>' +
        '</div>' +
        '</div>';
    });
    return html;
  }

  function renderGoalsModal(gameState, viewerPlayer) {
    document.getElementById('goals-body').innerHTML = renderPersonalGoalsHtml(viewerPlayer, gameState);
    openModal('modal-goals');
  }

  function renderSavingsModal(gameState, viewerPlayerId, openIfClosed) {
    var body = document.getElementById('savings-modal-body');
    if (!body || !gameState) return;
    var Avatar = LifeGrind.Avatar;
    var players = Array.isArray(gameState.players) ? gameState.players.slice() : [];

    players.sort(function (a, b) {
      var bankDiff = Math.max(0, Math.round(b.bank || 0)) - Math.max(0, Math.round(a.bank || 0));
      if (bankDiff !== 0) return bankDiff;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });

    var rowsHtml = players
      .map(function (pl, idx) {
        var savings = Math.max(0, Math.round(pl.bank || 0));
        var isMe = viewerPlayerId && pl.id === viewerPlayerId;
        var theme = Avatar ? Avatar.getBgTheme(pl.appearance && pl.appearance.bgColor) : { bg: '#e2e8f0' };
        var avHtml = Avatar ? Avatar.renderCustomAvatarSVG(pl.appearance, 44) : '';
        return (
          '<div class="savings-rank-row' +
          (idx === 0 ? ' is-leader' : '') +
          (isMe ? ' is-me' : '') +
          '">' +
          '<span class="savings-rank-badge">#' +
          (idx + 1) +
          '</span>' +
          '<div class="savings-avatar-frame" style="background:' +
          escapeHtml(theme.bg) +
          ';">' +
          avHtml +
          '</div>' +
          '<div class="savings-player-info">' +
          '<span>' +
          escapeHtml(pl.name) +
          '</span>' +
          (isMe ? '<span class="savings-you-tag">คุณ</span>' : '') +
          '</div>' +
          '<span class="savings-amount-pill">เงินเก็บ: ฿' +
          savings.toLocaleString('en-US') +
          '</span>' +
          '</div>'
        );
      })
      .join('');

    body.innerHTML =
      '<p class="savings-subnote">เปิดเผยเฉพาะยอด <strong>เงินเก็บในธนาคาร</strong> ของผู้เล่นทุกคน (ปิดข้อมูลเงินสด การ์ด พลังงาน และสถานะอื่น)</p>' +
      '<div class="savings-rank-list">' +
      (rowsHtml || '<p>ยังไม่มีข้อมูลผู้เล่นในห้อง</p>') +
      '</div>';

    if (openIfClosed !== false) {
      openModal('modal-savings');
    }
  }

  var renderedFeedIds = {};
  var feedCollapsed = false;

  function resetLiveActionFeed() {
    renderedFeedIds = {};
    lastCameraKey = '';
    renderLiveActionFeed([]);
  }

  function toggleLiveActionFeed() {
    feedCollapsed = !feedCollapsed;
    var panel = document.getElementById('live-action-feed');
    var btn = document.getElementById('btn-toggle-feed');
    if (panel) panel.classList.toggle('is-collapsed', feedCollapsed);
    if (btn) {
      btn.textContent = feedCollapsed ? 'กาง' : 'พับ';
      btn.setAttribute('aria-expanded', feedCollapsed ? 'false' : 'true');
    }
  }

  function renderLiveActionFeed(feedList) {
    if (typeof document === 'undefined') return;
    var listEl = document.getElementById('live-action-feed-list');
    if (!listEl) return;

    var items = Array.isArray(feedList) ? feedList.slice(0, 5) : [];
    if (!items.length) {
      listEl.innerHTML = '<div class="live-feed-empty">ยังไม่มีกิจกรรมล่าสุด</div>';
      return;
    }

    listEl.innerHTML = items
      .map(function (it) {
        var isNew = Boolean(it.id && !renderedFeedIds[it.id]);
        if (it.id) renderedFeedIds[it.id] = true;
        return (
          '<div class="live-feed-item' +
          (isNew ? ' is-new' : '') +
          '">' +
          '<span class="live-feed-dot" style="background:' +
          escapeHtml(it.actorColor || '#38bdf8') +
          ';"></span>' +
          '<span class="ci live-feed-icon">' +
          icon(it.icon || 'megaphone', 14) +
          '</span>' +
          '<span class="live-feed-msg">' +
          escapeHtml(it.text || '') +
          '</span>' +
          '</div>'
        );
      })
      .join('');
  }

  function renderDaySummaryModal(gameState, report) {
    var State = LifeGrind.State;
    var dayName = State.getDayName(report.endedDayOfWeek || 1);
    var actor = State.getPlayerById(gameState, report.actorId) || State.getActivePlayer(gameState);
    document.getElementById('summary-title').innerHTML =
      '<span class="ci">' +
      icon('moon', 22) +
      '</span> สรุปจบเทิร์น ' +
      escapeHtml(report.actorName || (actor && actor.name) || 'คุณ') +
      ' • ' +
      dayName +
      ' (สัปดาห์ที่ ' +
      (report.endedWeek || gameState.week) +
      ')';

    var playerNotesHtml = '';
    if (!report.playerEnd || report.playerEnd.notes.length === 0) {
      playerNotesHtml = '<li>เข้านอนพักผ่อนเรียบร้อย ตื่นเช้าพร้อมลุยต่อ!</li>';
    } else {
      report.playerEnd.notes.forEach(function (n) {
        playerNotesHtml += '<li>' + escapeHtml(n) + '</li>';
      });
    }

    var nextNoteHtml = report.nextPlayerName
      ? '<div class="summary-box"><h3><span class="ci">' +
        icon('play', 18) +
        '</span> เตรียมส่งไม้ต่อคิวถัดไป</h3><ul class="summary-list"><li>เทิร์นถัดไป: <strong>' +
        escapeHtml(report.nextPlayerName) +
        '</strong></li></ul></div>'
      : '';

    var html =
      '<div class="summary-box">' +
      '<h3><span class="ci">' +
      icon('happy', 18) +
      '</span> ผลการพักผ่อนส่วนตัว (' +
      dayName +
      ')</h3>' +
      '<ul class="summary-list">' +
      playerNotesHtml +
      '</ul>' +
      '</div>' +
      nextNoteHtml;

    document.getElementById('summary-body').innerHTML = html;
    openModal('modal-summary');
  }

  function renderTurnHandoffModal(prevName, nextPlayer) {
    if (!nextPlayer) return;
    var avEl = document.getElementById('handoff-avatar');
    var titleEl = document.getElementById('handoff-title');
    var descEl = document.getElementById('handoff-desc');
    var theme = LifeGrind.Avatar
      ? LifeGrind.Avatar.getBgTheme(nextPlayer.appearance && nextPlayer.appearance.bgColor)
      : { bg: '#5cc6f2' };

    if (avEl && LifeGrind.Avatar) {
      avEl.style.background = theme.bg;
      avEl.innerHTML = LifeGrind.Avatar.renderCustomAvatarSVG(nextPlayer.appearance, 96);
    }
    if (titleEl) {
      titleEl.textContent = 'ถึงเทิร์นของ "' + nextPlayer.name + '"!';
    }
    if (descEl) {
      descEl.textContent =
        (prevName ? prevName + ' จบเทิร์นเรียบร้อยแล้ว • ' : '') +
        'กรุณาส่งหน้าจอให้ "' +
        nextPlayer.name +
        '" แล้วกดปุ่มเมื่อพร้อมเล่น (ซ่อนข้อมูลลับของผู้เล่นอื่นเรียบร้อย)';
    }
    openModal('modal-turn-handoff');
  }

  function renderWeekSummaryModal(gameState, report) {
    renderDaySummaryModal(gameState, report);
  }

  function renderEventModal(ev) {
    var choicesHtml = '';
    ev.choices.forEach(function (c, idx) {
      choicesHtml +=
        '<button class="event-choice-btn" data-event-choice="' +
        idx +
        '" type="button">' +
        '<strong>' +
        escapeHtml(c.label) +
        '</strong>' +
        '<span class="event-hint-pill">' +
        escapeHtml(c.hint) +
        '</span>' +
        '</button>';
    });

    var deckImgHtml =
      '<img class="deck-card-img" src="./assets/card-back.jpg" alt="หลังการ์ดชีวิตวัยรุ่น" ' +
      'onerror="if(!this.dataset.fb){this.dataset.fb=\'1\';this.src=\'./assets/card-back.png\';}else{this.style.display=\'none\';}" />';

    document.getElementById('event-body').innerHTML =
      '<div class="comic-event-card">' +
      '<div class="event-card-top">' +
      '<span class="event-tag"><span class="ci">' +
      icon('card', 15) +
      '</span> อีเวนต์ต้นสัปดาห์ • ' +
      escapeHtml(ev.tag) +
      '</span>' +
      '<span class="event-hint-pill">LIFE EVENT</span>' +
      '</div>' +
      '<div class="event-art-box">' +
      '<div class="event-icon-big">' +
      icon(ev.icon, 60) +
      '</div>' +
      '<h2 class="event-title">' +
      escapeHtml(ev.title) +
      '</h2>' +
      '</div>' +
      '<p class="event-desc">' +
      escapeHtml(ev.description) +
      '</p>' +
      '<div class="event-choices">' +
      choicesHtml +
      '</div>' +
      '</div>' +
      '<div class="event-deck" aria-hidden="true">' +
      '<div class="deck-card deck-card-1">' +
      deckImgHtml +
      '</div>' +
      '<div class="deck-card deck-card-2">' +
      deckImgHtml +
      '</div>' +
      '<div class="deck-card deck-card-3">' +
      deckImgHtml +
      '</div>' +
      '</div>';

    openModal('modal-event');
  }

  function renderHospitalBurnoutModal(gameState) {
    var deckImgHtml =
      '<img class="deck-card-img" src="./assets/card-back.jpg" alt="" ' +
      'onerror="if(!this.dataset.fb){this.dataset.fb=\'1\';this.src=\'./assets/card-back.png\';}else{this.style.display=\'none\';}" />';

    document.getElementById('event-body').innerHTML =
      '<div class="comic-event-card">' +
      '<div class="event-card-top">' +
      '<span class="event-tag" style="background:#ffe3e3;"><span class="ci">' +
      icon('warn', 15) +
      '</span> EMERGENCY // BURNOUT</span>' +
      '<span class="event-hint-pill">HOSPITAL</span>' +
      '</div>' +
      '<div class="event-art-box" style="background:#ffe3e3;">' +
      '<div class="event-icon-big">' +
      icon('hospital', 60) +
      '</div>' +
      '<h2 class="event-title">น็อกเข้าโรงพยาบาล!</h2>' +
      '</div>' +
      '<p class="event-desc">คุณโหมงานหนักต่อเนื่องจนสุขภาพเหลือ 0%! หมอสั่งแอดมิตด่วน: ค่ารักษา -฿1,200, ความสุข -10%, และต้องพักฟื้นจนตื่น 11:00 น. (สุขภาพรีเซ็ต 50%)</p>' +
      '<div class="event-choices">' +
      '<button class="event-choice-btn" data-dismiss-burnout="1" type="button">' +
      '<strong>รับทราบ! ต่อไปจะแวะพักผ่อนและกินข้าวบ้าง</strong>' +
      '<span class="event-hint-pill">-฿1,200 • ตื่นพรุ่งนี้ 11:00 น.</span>' +
      '</button>' +
      '</div>' +
      '</div>' +
      '<div class="event-deck" aria-hidden="true">' +
      '<div class="deck-card deck-card-1">' +
      deckImgHtml +
      '</div>' +
      '<div class="deck-card deck-card-2">' +
      deckImgHtml +
      '</div>' +
      '<div class="deck-card deck-card-3">' +
      deckImgHtml +
      '</div>' +
      '</div>';

    openModal('modal-event');
  }

  function renderPassOutModal(gameState) {
    var deckImgHtml =
      '<img class="deck-card-img" src="./assets/card-back.jpg" alt="" ' +
      'onerror="if(!this.dataset.fb){this.dataset.fb=\'1\';this.src=\'./assets/card-back.png\';}else{this.style.display=\'none\';}" />';

    document.getElementById('event-body').innerHTML =
      '<div class="comic-event-card">' +
      '<div class="event-card-top">' +
      '<span class="event-tag" style="background:#ffe8cc;"><span class="ci">' +
      icon('energy', 15) +
      '</span> PASSED OUT // ENERGY 0%</span>' +
      '<span class="event-hint-pill">EXHAUSTED</span>' +
      '</div>' +
      '<div class="event-art-box" style="background:#ffe8cc;">' +
      '<div class="event-icon-big">' +
      icon('moon', 60) +
      '</div>' +
      '<h2 class="event-title">วูบหลับหมดแรงกลางทาง!</h2>' +
      '</div>' +
      '<p class="event-desc">คุณฝืนใช้พลังงานจนหมดหลอด 0%! คนแถวนั้นช่วยเรียกแท็กซี่หิ้วส่งกลับหอพักป้าสมร: เสียค่าแท็กซี่ -฿150, สุขภาพ -15%, และตื่นอีกทีตอน 11:00 น. วันถัดไป!</p>' +
      '<div class="event-choices">' +
      '<button class="event-choice-btn" data-dismiss-passout="1" type="button">' +
      '<strong>โอ๊ย มึนหัวจัง... ตื่น 11:00 น. (ดูสรุปเมื่อวาน)</strong>' +
      '<span class="event-hint-pill">-฿150 • สุขภาพ -15% • ตื่น 11:00 น.</span>' +
      '</button>' +
      '</div>' +
      '</div>' +
      '<div class="event-deck" aria-hidden="true">' +
      '<div class="deck-card deck-card-1">' +
      deckImgHtml +
      '</div>' +
      '<div class="deck-card deck-card-2">' +
      deckImgHtml +
      '</div>' +
      '<div class="deck-card deck-card-3">' +
      deckImgHtml +
      '</div>' +
      '</div>';

    openModal('modal-event');
  }

  function toggleNotebookView(gameState, viewerCtx) {
    uiState.notebookView = uiState.notebookView === 'goals' ? 'quest' : 'goals';
    if (gameState) renderHUD(gameState, viewerCtx);
  }

  function flashQuestComplete() {
    var nb = document.getElementById('hud-notebook');
    if (!nb) return;
    nb.classList.remove('quest-complete-flash');
    void nb.offsetWidth;
    nb.classList.add('quest-complete-flash');
    setTimeout(function () {
      nb.classList.remove('quest-complete-flash');
    }, 950);
  }

  function syncSoundToggleButtons() {
    var soundApi = LifeGrind.Sound || LifeGrind.Audio;
    var muted = soundApi ? Boolean(soundApi.isMuted()) : false;
    var btns = document.querySelectorAll('[data-sound-toggle]');
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      btn.classList.toggle('is-muted', muted);
      btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      if (btn.id === 'btn-mute') {
        btn.innerHTML =
          '<span class="ci">' +
          icon(muted ? 'sound_off' : 'sound_on', 16) +
          '</span><span>' +
          (muted ? 'OFF' : 'ON') +
          '</span>';
      } else {
        btn.innerHTML =
          '<span class="ci">' + icon(muted ? 'sound_off' : 'sound_on', 16) + '</span>';
      }
    }
  }

  function renderLobby(draft, isMpConfigured) {
    if (!draft || !LifeGrind.Avatar) return;
    syncSoundToggleButtons();
    var Avatar = LifeGrind.Avatar;
    var State = LifeGrind.State;
    var ap = draft.appearance || Avatar.getDefaultAppearance();
    var bg = State.LIFE_BACKGROUNDS_MAP[draft.backgroundId || 'dorm_kid'] || State.LIFE_BACKGROUNDS[0];
    var bgTheme = Avatar.getBgTheme(ap.bgColor);

    var stepCreate = document.getElementById('lobby-step-create');
    var stepWaiting = document.getElementById('lobby-step-waiting');
    if (stepCreate) stepCreate.classList.remove('hidden');
    if (stepWaiting) stepWaiting.classList.add('hidden');

    var mpBadge = document.getElementById('lobby-mp-status-badge');
    if (mpBadge) {
      var onlineReady =
        isMpConfigured !== undefined
          ? Boolean(isMpConfigured)
          : Boolean(LifeGrind.Multiplayer && LifeGrind.Multiplayer.isFirebaseConfigured());
      mpBadge.textContent = onlineReady ? 'FIREBASE ONLINE' : 'LOCAL PASS & PLAY';
      mpBadge.classList.toggle('is-online', onlineReady);
    }

    var previewSvg = document.getElementById('lobby-preview-svg');
    if (previewSvg) previewSvg.innerHTML = Avatar.renderCustomAvatarSVG(ap, 146);

    var previewFrame = document.getElementById('lobby-preview-frame');
    if (previewFrame) previewFrame.style.background = bgTheme.bg;

    var previewName = document.getElementById('lobby-preview-name');
    if (previewName) {
      previewName.textContent = (draft.playerName || '').trim() || 'คุณ';
    }

    var previewBgPill = document.getElementById('lobby-preview-bg-pill');
    if (previewBgPill) previewBgPill.textContent = bg.title;

    var statsEl = document.getElementById('lobby-preview-stats');
    if (statsEl) {
      var thirdPill =
        bg.luck > 0
          ? { icon: 'lottery', text: 'ดวง +' + bg.luck + '%' }
          : {
              icon: 'grad_cap',
              text: 'การศึกษา ' + bg.education + '%' + (bg.studyBonus ? ' (+' + bg.studyBonus + '%/ครั้ง)' : '')
            };
      var fourthPill =
        bg.herbalInhalers > 0
          ? { icon: 'inhaler', text: 'ยาดมสมุนไพร 1 ชิ้น' }
          : bg.energyDrainMult > 1
          ? { icon: 'energy', text: 'พลังลดไว +15%' }
          : bg.studyBonus > 0
          ? { icon: 'star_xp', text: 'EXP เรียน +' + bg.studyBonus + '%' }
          : { icon: 'supply_box', text: 'เสบียง ' + bg.foodStock + ' กล่อง' };

      var pills = [
        { icon: 'cash', text: 'เงินสด ฿' + bg.cash.toLocaleString('en-US') },
        { icon: 'happy', text: 'ความสุข ' + bg.happiness + '%' },
        thirdPill,
        fourthPill
      ];
      statsEl.innerHTML = pills
        .map(function (pl) {
          return (
            '<span class="lobby-stat-pill"><span class="ci">' +
            icon(pl.icon, 14) +
            '</span><span>' +
            escapeHtml(pl.text) +
            '</span></span>'
          );
        })
        .join('');
    }

    ['hairStyle', 'hairColor', 'skinColor', 'faceStyle', 'outfitStyle', 'bgColor'].forEach(function (k) {
      var el = document.getElementById('lobby-val-' + k);
      if (el) el.textContent = Avatar.getOptionLabel(k, ap[k]);
    });

    var bgCards = document.querySelectorAll('[data-bg-id]');
    for (var i = 0; i < bgCards.length; i++) {
      bgCards[i].classList.toggle('selected', bgCards[i].getAttribute('data-bg-id') === bg.id);
    }
  }

  function renderWaitingRoom(room, myPlayerId) {
    if (!room || !LifeGrind.Avatar) return;
    syncSoundToggleButtons();
    var Avatar = LifeGrind.Avatar;
    var State = LifeGrind.State;

    var stepCreate = document.getElementById('lobby-step-create');
    var stepWaiting = document.getElementById('lobby-step-waiting');
    if (stepCreate) stepCreate.classList.add('hidden');
    if (stepWaiting) stepWaiting.classList.remove('hidden');

    var isHost = Boolean(myPlayerId && room.hostId === myPlayerId);
    var players = room.lobbyPlayers || [];

    var codeEl = document.getElementById('waiting-room-code');
    if (codeEl) codeEl.textContent = room.code || '0000';

    var modeEl = document.getElementById('waiting-mode-pill');
    if (modeEl) {
      modeEl.textContent = room.mode === 'firebase' ? 'ONLINE FIREBASE' : 'LOCAL PASS & PLAY';
      modeEl.classList.toggle('is-online', room.mode === 'firebase');
    }

    var countEl = document.getElementById('waiting-player-count');
    if (countEl) countEl.textContent = players.length + '/6 คน';

    var gridEl = document.getElementById('waiting-players-grid');
    if (gridEl) {
      var cardsHtml = '';
      for (var i = 0; i < 6; i++) {
        var pl = players[i];
        if (!pl) {
          cardsHtml +=
            '<div class="waiting-empty-slot">' +
            '<span class="waiting-slot-num">ช่องที่ ' +
            (i + 1) +
            '</span>' +
            '<span class="waiting-slot-text">รอเพื่อนเข้าห้อง...</span>' +
            '</div>';
          continue;
        }
        var theme = Avatar.getBgTheme(pl.appearance && pl.appearance.bgColor);
        var bgObj = State.LIFE_BACKGROUNDS_MAP[pl.backgroundId || 'dorm_kid'] || State.LIFE_BACKGROUNDS[0];
        var isMe = pl.id === myPlayerId;
        var badgeHtml = pl.isHost
          ? '<span class="role-badge role-badge-host">หัวห้อง (Host)</span>'
          : pl.isAI
          ? '<span class="role-badge role-badge-bot">บอททดสอบ</span>'
          : pl.isLocalControlled
          ? '<span class="role-badge role-badge-local">เพื่อนในเครื่อง</span>'
          : '<span class="role-badge role-badge-guest">ผู้เล่นออนไลน์</span>';

        cardsHtml +=
          '<div class="waiting-player-card' +
          (isMe ? ' is-me' : '') +
          '" style="border-color:#1b1b22;">' +
          '<div class="waiting-card-avatar" style="background:' +
          theme.bg +
          ';">' +
          Avatar.renderCustomAvatarSVG(pl.appearance, 62) +
          '</div>' +
          '<div class="waiting-card-info">' +
          '<div class="waiting-card-name-row">' +
          '<strong>' +
          escapeHtml(pl.name) +
          (isMe ? ' (คุณ)' : '') +
          '</strong>' +
          '<span class="waiting-color-dot" style="background:' +
          theme.pin +
          ';" title="สีประจำตัว: ' +
          escapeHtml(theme.label || '') +
          '"></span>' +
          '</div>' +
          '<div class="waiting-card-bg">' +
          escapeHtml(bgObj.title) +
          '</div>' +
          '<div class="waiting-card-badges">' +
          badgeHtml +
          (isHost && !pl.isHost
            ? '<button type="button" class="btn-kick-player" data-remove-room-player="' +
              escapeHtml(pl.id) +
              '" title="นำออกจากห้อง">X</button>'
            : '') +
          '</div>' +
          '</div>' +
          '</div>';
      }
      gridEl.innerHTML = cardsHtml;
    }

    var settings = room.settings || {};
    var modePills = document.querySelectorAll('#lobby-step-waiting [data-win-mode]');
    for (var m = 0; m < modePills.length; m++) {
      modePills[m].classList.toggle(
        'selected',
        modePills[m].getAttribute('data-win-mode') === (settings.winMode || 'classic_4goals')
      );
      modePills[m].disabled = !isHost;
    }

    var targets = settings.goalTargets || State.DEFAULT_GOAL_TARGETS || { wealth: 80, career: 80, education: 80, happiness: 80 };
    ['wealth', 'career', 'education', 'happiness'].forEach(function (k) {
      var val = State.clamp(Number(targets[k]) || 80, 50, 100);
      var slider = document.querySelector('#lobby-step-waiting [data-goal-slider="' + k + '"]');
      if (slider) {
        slider.value = String(val);
        slider.disabled = !isHost;
      }
      var lbl = document.getElementById('lobby-goal-val-' + k);
      if (lbl) {
        if (k === 'wealth') {
          var targetBaht = Math.round(State.CONSTANTS.GOAL_MONEY * (val / 100));
          lbl.textContent = val + '% (' + formatCompactMoney(targetBaht) + ')';
        } else {
          lbl.textContent = val + '%';
        }
      }
    });

    var addBotBtn = document.getElementById('btn-add-bot');
    if (addBotBtn) {
      addBotBtn.disabled = !isHost || players.length >= 6;
      addBotBtn.classList.toggle('hidden', !isHost);
    }

    var addLocalBtn = document.getElementById('btn-add-local-player');
    if (addLocalBtn) {
      var showLocalAdd = isHost && room.mode === 'local';
      addLocalBtn.disabled = !isHost || players.length >= 6;
      addLocalBtn.classList.toggle('hidden', !showLocalAdd);
    }

    var startBtn = document.getElementById('btn-start-match');
    var startHint = document.getElementById('waiting-start-hint');
    var canStart = isHost && players.length >= 2;
    if (startBtn) {
      startBtn.disabled = !canStart;
      startBtn.classList.toggle('hidden', !isHost);
    }
    if (startHint) {
      if (!isHost) {
        startHint.textContent = 'กำลังรอหัวห้องตั้งค่าและกดเริ่มเกม...';
      } else if (players.length < 2) {
        startHint.textContent = 'ต้องมีผู้เล่นอย่างน้อย 2 คน (เชิญเพื่อนหรือกด "+ เพิ่มบอท")';
      } else {
        startHint.textContent = 'พร้อมลุย! (' + players.length + '/6 คน — ไม่จับเวลาคิดเทิร์น)';
      }
    }
  }

  function renderBackpackModal(gameState, viewerPlayer) {
    var body = document.getElementById('backpack-body');
    if (!body || !gameState) return;
    var State = LifeGrind.State;
    var DATA = LifeGrind.DATA;
    var p = viewerPlayer || State.getActivePlayer(gameState);
    if (!p) return;

    var buffBadges = [];
    if (p.doublePayActive) {
      buffBadges.push(
        '<span class="buff-pill buff-gold"><span class="ci">' +
          icon('card_double', 16) +
          '</span> เงินเดือน x2 เปิดใช้งานอยู่วันนี้!</span>'
      );
    }
    if ((p.rentDebt || 0) > 0) {
      buffBadges.push(
        '<span class="buff-pill buff-debt"><span class="ci">' +
          icon('warn', 16) +
          '</span> ค้างค่าเช่า ' +
          formatMoney(p.rentDebt) +
          ' (หัก 30% เมื่อทำงาน)</span>'
      );
    }

    var buffsHtml = buffBadges.length
      ? '<div class="bp-buffs-row">' + buffBadges.join('') + '</div>'
      : '';

    var supplyCards = [
      {
        action: 'eat_backpack_food',
        payload: '',
        icon: 'lunchbox',
        title: 'ข้าวกล่องเซเว่น',
        count: p.foodStock || 0,
        desc: 'เปิดกินได้ทุกที่: ความหิว +45%, พลัง +6%, สุข +4% (30 น.)',
        btnText: 'เปิดกินเลย'
      },
      {
        action: 'use_coffee',
        payload: '',
        icon: 'coffee_can',
        title: 'กาแฟกระป๋องสุดเข้ม',
        count: p.cannedCoffee || 0,
        desc: 'กระดกเติมไฟทุกที่: พลังงาน +30%, สุข +3% (30 น.)',
        btnText: 'ดื่มแก้ง่วง'
      },
      {
        action: 'use_inhaler',
        payload: '',
        icon: 'inhaler',
        title: 'ยาดมสมุนไพร',
        count: p.herbalInhalers || 0,
        desc: 'สูดสดชื่นทันที: พลัง +25%, สุขภาพ +12%, สุข +10% (30 น.)',
        btnText: 'สูดดมเลย'
      }
    ];

    var supplyHtml = supplyCards
      .map(function (c) {
        var disabled = c.count <= 0;
        return (
          '<div class="backpack-card' +
          (disabled ? ' empty' : '') +
          '">' +
          '<div class="bp-card-top">' +
          '<span class="ci">' +
          icon(c.icon, 32) +
          '</span>' +
          '<div><strong>' +
          escapeHtml(c.title) +
          '</strong><span class="bp-count-pill">เหลือ ' +
          c.count +
          ' ชิ้น</span></div>' +
          '</div>' +
          '<p class="bp-card-desc">' +
          escapeHtml(c.desc) +
          '</p>' +
          '<button type="button" class="btn-comic btn-comic-cyan bp-use-btn" data-backpack-action="' +
          c.action +
          '" data-payload="' +
          c.payload +
          '"' +
          (disabled ? ' disabled' : '') +
          '>' +
          escapeHtml(disabled ? 'หมดแล้ว' : c.btnText) +
          '</button>' +
          '</div>'
        );
      })
      .join('');

    var cardCounts = {};
    (p.actionCards || []).forEach(function (cid) {
      cardCounts[cid] = (cardCounts[cid] || 0) + 1;
    });
    var cardHtml = '';
    (DATA.ACTION_CARDS || []).forEach(function (card) {
      var cnt = cardCounts[card.id] || 0;
      if (cnt <= 0) return;
      cardHtml +=
        '<div class="backpack-card bp-action-card">' +
        '<div class="bp-card-top">' +
        '<span class="ci">' +
        icon(card.icon, 34) +
        '</span>' +
        '<div><strong>' +
        escapeHtml(card.name) +
        '</strong><span class="bp-count-pill gold">มี ' +
        cnt +
        ' ใบ</span></div>' +
        '</div>' +
        '<p class="bp-card-desc">' +
        escapeHtml(card.effectText) +
        '</p>' +
        '<button type="button" class="btn-comic btn-comic-yellow bp-use-btn" data-backpack-action="use_action_card" data-payload="' +
        card.id +
        '">เปิดใช้การ์ด!</button>' +
        '</div>';
    });
    if (!cardHtml) {
      cardHtml =
        '<div class="bp-empty-cards"><span class="ci">' +
        icon('card_double', 20) +
        '</span> ยังไม่มีการ์ดแอ็กชันในกระเป๋า — แวะซื้อได้ที่ <strong>ห้าง/ตลาดนัด</strong> หรือ <strong>แผงธนาคาร</strong>!</div>';
    }

    var myTickets = Array.isArray(p.lotteryTickets) ? p.lotteryTickets : [];
    var maxTickets = State.CONSTANTS.LOTTERY_MAX_TICKETS_PER_DRAW || 3;
    var nextDrawRound = (Math.floor((gameState.roundCount || 0) / 3) + 1) * 3;
    var lotterySectionHtml =
      '<div class="bp-lottery-section">' +
      '<div class="bp-lottery-head">' +
      '<span><span class="ci">' +
      icon('lottery', 16) +
      '</span> สลากกินแบ่งงวดนี้ (' +
      myTickets.length +
      '/' +
      maxTickets +
      ' ใบ)</span>' +
      '<span>ออกผลหลังจบรอบที่ ' +
      nextDrawRound +
      '</span>' +
      '</div>' +
      '<div class="lottery-picker-owned">' +
      (myTickets.length > 0
        ? myTickets
            .map(function (t, i) {
              return (
                '<span class="lottery-ticket-chip">ใบที่ ' +
                (i + 1) +
                ': <strong>' +
                escapeHtml(t) +
                '</strong></span>'
              );
            })
            .join('')
        : '<span style="font-size:12px; font-weight:700; color:#475569;">ยังไม่มีสลากในงวดนี้ (แวะซื้อได้ที่ตลาดโต้รุ่งหรือห้าง ฿100/ใบ)</span>') +
      '</div>' +
      '</div>';

    body.innerHTML =
      buffsHtml +
      lotterySectionHtml +
      '<div class="bp-section-head">เสบียง &amp; ของใช้พกพา (กดใช้ได้ทุกที่บนแผนที่)</div>' +
      '<div class="backpack-modal-grid">' +
      supplyHtml +
      '</div>' +
      '<div class="bp-section-head" style="margin-top:10px;">การ์ดแอ็กชันพิเศษ (Playable Action Cards)</div>' +
      '<div class="backpack-modal-grid">' +
      cardHtml +
      '</div>';

    openModal('modal-backpack');
  }

  var cardSplashTimer = null;
  var spyCountdownTimer = null;

  function renderCardsModal(gameState, viewerPlayer, canPlayNow) {
    var body = document.getElementById('cards-modal-body');
    var countEl = document.getElementById('cards-modal-count');
    if (!body || !gameState) return;

    var State = LifeGrind.State;
    var Cards = LifeGrind.Cards;
    var p = viewerPlayer || State.getActivePlayer(gameState);
    if (!p || !Cards) return;

    var cards = Array.isArray(p.cards) ? p.cards : [];
    var maxHand = Cards.MAX_HAND_SIZE || 5;
    if (countEl) countEl.textContent = cards.length + '/' + maxHand;

    var fx = p.cardEffects || {};
    var activeBuffPills = [];
    if (fx.freeTravelThisTurn) {
      activeBuffPills.push('<span class="buff-pill buff-gold"><span class="ci">' + icon('motorcycle', 15) + '</span> พี่วินเจ้าถิ่น: เดินทางฟรีทั้งเทิร์น</span>');
    }
    if (fx.doubleNextWorkOrStudy) {
      activeBuffPills.push('<span class="buff-pill buff-gold"><span class="ci">' + icon('sparkle', 15) + '</span> ดวงพุ่งสายมู: ทำงาน/เรียนรอบหน้า x2</span>');
    }
    if (fx.doubleTravelEnergyActive || fx.doubleTravelEnergyNextTurn) {
      activeBuffPills.push('<span class="buff-pill buff-debt"><span class="ci">' + icon('flat_tire', 15) + '</span> ยางแตก/พายุ: ค่าแรงเดินทาง x2</span>');
    }
    if (gameState.marketSaleOwnerId && (gameState.marketSaleDiscount || 0) > 0) {
      activeBuffPills.push('<span class="buff-pill buff-gold"><span class="ci">' + icon('sale_tag', 15) + '</span> ตลาดนัดลดล้างสต็อก -30%!</span>');
    }

    var opponents = (gameState.players || []).filter(function (op) {
      return op && op.id !== p.id;
    });

    var cardsHtml = '';
    if (!cards.length) {
      cardsHtml =
        '<div class="cards-hand-empty"><span class="ci">' +
        icon('card', 22) +
        '</span> ยังไม่มีการ์ดบนมือ — รอรับฟรี +1 ใบเมื่อวนกลับมาถึงเทิร์นของคุณ หรือแวะซื้อซองสุ่ม (฿400) ที่ตลาดนัด/ห้าง!</div>';
    } else {
      cardsHtml = cards
        .map(function (cardId, idx) {
          var card = Cards.getCardById(cardId);
          if (!card) return '';
          var cat = Cards.getCategoryMeta(card.category);
          var isPassive = Boolean(cat.passive);
          var needsTarget = Boolean(cat.requiresTarget);
          var noTargets = needsTarget && opponents.length === 0;
          var btnDisabled = !canPlayNow || noTargets;

          var footerHtml = isPassive
            ? '<div class="card-passive-pill">ติดตัวอัตโนมัติ (ทำงานเองเมื่อถูกป่วน)</div>'
            : '<button type="button" class="btn-comic ' +
              (card.category === 'attack'
                ? 'btn-comic-red'
                : card.category === 'buff'
                ? 'btn-comic-start-green'
                : 'btn-comic-cyan') +
              ' mp-card-use-btn" data-play-card-idx="' +
              idx +
              '"' +
              (btnDisabled ? ' disabled' : '') +
              '>' +
              escapeHtml(!canPlayNow ? 'รอถึงเทิร์นคุณก่อน' : noTargets ? 'ไม่มีเพื่อนในห้อง' : needsTarget ? 'เลือกเพื่อนป่วน!' : 'ใช้การ์ดนี้!') +
              '</button>';

          return (
            '<div class="mp-card cat-' +
            escapeHtml(card.category) +
            '">' +
            '<div class="mp-card-head">' +
            '<span class="card-cat-badge cat-' +
            escapeHtml(card.category) +
            '">' +
            escapeHtml(cat.label) +
            '</span>' +
            '<span style="font-size:10px;font-weight:900;color:#475569;">#' +
            (idx + 1) +
            '</span>' +
            '</div>' +
            '<div class="mp-card-icon-wrap"><span class="ci">' +
            icon(card.icon, 32) +
            '</span></div>' +
            '<h4 class="mp-card-title">' +
            escapeHtml(card.name) +
            '</h4>' +
            '<p class="mp-card-desc">' +
            escapeHtml(card.description || card.desc || '') +
            '</p>' +
            footerHtml +
            '</div>'
          );
        })
        .join('');
    }

    body.innerHTML =
      '<div class="cards-modal-hint">' +
      '<span><span class="ci">' +
      icon('card', 15) +
      '</span> จั่วฟรี +1 ใบเมื่อถึงเทิร์นของคุณ (ถือสูงสุด ' +
      maxHand +
      ' ใบ) หรือซื้อซองสุ่ม ฿400 ที่ตลาดนัด/ห้าง</span>' +
      '<span>' +
      escapeHtml(canPlayNow ? 'เทิร์นของคุณ: กดใช้การ์ดได้ทันที!' : 'โหมดดูการ์ด: ใช้ได้เมื่อถึงเทิร์นคุณ') +
      '</span>' +
      '</div>' +
      (activeBuffPills.length ? '<div class="cards-active-buffs">' + activeBuffPills.join('') + '</div>' : '') +
      '<div class="cards-hand-tray">' +
      cardsHtml +
      '</div>';

    openModal('modal-cards');
  }

  function renderTargetPickerModal(gameState, cardIdx, cardObj) {
    var body = document.getElementById('card-target-body');
    if (!body || !gameState || !cardObj) return;
    var State = LifeGrind.State;
    var Avatar = LifeGrind.Avatar;
    var active = State.getActivePlayer(gameState);
    if (!active) return;

    var opponents = (gameState.players || []).filter(function (pl) {
      return pl && pl.id !== active.id;
    });

    var cardsGrid = opponents
      .map(function (fr) {
        var theme = Avatar ? Avatar.getBgTheme(fr.appearance && fr.appearance.bgColor) : { bg: '#e2e8f0' };
        var avHtml = Avatar ? Avatar.renderCustomAvatarSVG(fr.appearance, 64) : '';
        return (
          '<button type="button" class="target-friend-btn" data-pick-target-id="' +
          escapeHtml(fr.id) +
          '" data-target-card-idx="' +
          cardIdx +
          '">' +
          '<div class="target-friend-avatar" style="background:' +
          escapeHtml(theme.bg) +
          ';">' +
          avHtml +
          '</div>' +
          '<div class="target-friend-name"><span class="target-color-dot" style="background:' +
          escapeHtml(fr.color || '#ef4444') +
          ';"></span><span>' +
          escapeHtml(fr.name) +
          '</span></div>' +
          '<span class="target-friend-sub">เลือกคนนี้!</span>' +
          '</button>'
        );
      })
      .join('');

    body.innerHTML =
      '<div class="target-picker-card-preview">' +
      '<span class="ci">' +
      icon(cardObj.icon, 28) +
      '</span>' +
      '<div><strong>' +
      escapeHtml(cardObj.name) +
      '</strong><div style="font-size:11.5px;color:#475569;">' +
      escapeHtml(cardObj.description || cardObj.desc || '') +
      '</div></div>' +
      '</div>' +
      '<div class="target-picker-grid">' +
      (cardsGrid || '<p>ไม่พบเพื่อนคนอื่นในห้อง</p>') +
      '</div>';

    openModal('modal-card-target');
  }

  function showSpyPeekModal(gameState, targetPlayer) {
    var body = document.getElementById('spy-peek-body');
    if (!body || !gameState || !targetPlayer) return;
    var State = LifeGrind.State;
    var Avatar = LifeGrind.Avatar;
    var g = State.getGoals(targetPlayer, gameState);
    var theme = Avatar ? Avatar.getBgTheme(targetPlayer.appearance && targetPlayer.appearance.bgColor) : { bg: '#ede9fe' };
    var avHtml = Avatar ? Avatar.renderCustomAvatarSVG(targetPlayer.appearance, 56) : '';

    body.innerHTML =
      '<div class="spy-peek-top">' +
      '<div class="target-friend-avatar" style="width:56px;height:56px;background:' +
      escapeHtml(theme.bg) +
      ';">' +
      avHtml +
      '</div>' +
      '<div><strong style="font-size:16px;">' +
      escapeHtml(targetPlayer.name) +
      '</strong><div style="font-size:12px;color:#6d28d9;font-weight:800;">เห็นได้เฉพาะหน้าจอของคุณเท่านั้น!</div></div>' +
      '</div>' +
      '<div class="spy-cash-box"><span>เงินสดในมือ:</span><span>฿' +
      Math.round(targetPlayer.cash || 0).toLocaleString('en-US') +
      '</span></div>' +
      '<div class="spy-goals-grid">' +
      '<div class="spy-goal-pill"><span>เงินเก็บสุทธิ</span><strong>' +
      g.moneyPct +
      '%</strong></div>' +
      '<div class="spy-goal-pill"><span>การงาน</span><strong>' +
      g.careerPct +
      '%</strong></div>' +
      '<div class="spy-goal-pill"><span>การศึกษา</span><strong>' +
      g.educationPct +
      '%</strong></div>' +
      '<div class="spy-goal-pill"><span>ความสุข</span><strong>' +
      g.happinessPct +
      '%</strong></div>' +
      '</div>' +
      '<div class="spy-countdown-wrap">' +
      '<div class="spy-countdown-label">หน้าต่างลับจะปิดอัตโนมัติใน <span id="spy-countdown-sec">6</span> วินาที</div>' +
      '<div class="spy-countdown-track"><div id="spy-countdown-fill"></div></div>' +
      '</div>';

    openModal('modal-spy-peek');
    if (spyCountdownTimer) clearInterval(spyCountdownTimer);
    var remainMs = 6000;
    spyCountdownTimer = setInterval(function () {
      remainMs -= 200;
      var modalEl = document.getElementById('modal-spy-peek');
      if (!modalEl || modalEl.classList.contains('hidden') || remainMs <= 0) {
        clearInterval(spyCountdownTimer);
        spyCountdownTimer = null;
        if (remainMs <= 0) closeModal('modal-spy-peek');
        return;
      }
      var secEl = document.getElementById('spy-countdown-sec');
      var fillEl = document.getElementById('spy-countdown-fill');
      if (secEl) secEl.textContent = String(Math.ceil(remainMs / 1000));
      if (fillEl) fillEl.style.width = Math.max(0, (remainMs / 6000) * 100) + '%';
    }, 200);
  }

  function showCardSplash(ev) {
    if (typeof document === 'undefined' || !ev) return;
    var overlay = document.getElementById('card-splash-overlay');
    if (!overlay) return;

    var outcomeClass =
      ev.outcome === 'blocked'
        ? 'is-blocked'
        : ev.outcome === 'reflected'
        ? 'is-reflected'
        : 'cat-' + (ev.category || 'buff');

    var kickerText =
      ev.outcome === 'blocked'
        ? 'COUNTER BLOCKED!'
        : ev.outcome === 'reflected'
        ? 'CARD REFLECTED!'
        : ev.category === 'attack'
        ? 'ATTACK CARD!'
        : ev.category === 'global'
        ? 'GLOBAL EVENT CARD!'
        : 'BUFF CARD ACTIVATED!';

    overlay.innerHTML =
      '<div class="card-splash-banner ' +
      escapeHtml(outcomeClass) +
      '">' +
      '<div class="card-splash-icon"><span class="ci">' +
      icon(ev.icon || 'card', 36) +
      '</span></div>' +
      '<div class="card-splash-text">' +
      '<span class="card-splash-kicker">' +
      escapeHtml(kickerText) +
      '</span>' +
      '<div class="card-splash-title">' +
      escapeHtml(ev.title || ev.cardName || 'ใช้การ์ด!') +
      '</div>' +
      '<div class="card-splash-sub">' +
      escapeHtml(ev.subtitle || '') +
      '</div>' +
      '</div>' +
      '</div>';

    overlay.classList.remove('hidden');
    if (cardSplashTimer) clearTimeout(cardSplashTimer);
    cardSplashTimer = setTimeout(function () {
      overlay.classList.add('hidden');
      overlay.innerHTML = '';
      cardSplashTimer = null;
    }, 3000);
  }

  function renderStatusInfoModal(statusId) {
    var body = document.getElementById('status-info-body');
    if (!body || !LifeGrind.State || !LifeGrind.State.STATUS_EFFECTS_MAP) return;
    var st = LifeGrind.State.STATUS_EFFECTS_MAP[statusId];
    if (!st) return;

    body.innerHTML =
      '<div class="status-detail-card">' +
      '<div class="status-detail-head tone-' +
      escapeHtml(st.tone || 'danger') +
      '">' +
      '<span class="ci">' +
      icon(st.icon || 'warn', 38) +
      '</span>' +
      '<div><strong style="font-size:17px;">' +
      escapeHtml(st.name) +
      '</strong><div style="font-size:11.5px;color:#475569;font-weight:800;">สถานะผิดปกติติดตัว</div></div>' +
      '</div>' +
      '<div class="status-detail-box"><strong>ผลกระทบ:</strong> ' +
      escapeHtml(st.effectText) +
      '</div>' +
      '<div class="status-detail-box cure-box"><strong>วิธีรักษาให้หาย:</strong> ' +
      escapeHtml(st.cureText) +
      '</div>' +
      '</div>';

    openModal('modal-status-info');
  }

  var roundEventTimer = null;

  function showRoundEventModal(ev) {
    if (typeof document === 'undefined' || !ev) return;
    var overlay = document.getElementById('round-event-overlay');
    if (!overlay) return;

    var toneCls = 'tone-' + (ev.tone || 'gold');
    overlay.innerHTML =
      '<div class="round-event-card ' +
      escapeHtml(toneCls) +
      '">' +
      '<div class="round-event-top">' +
      '<span class="round-event-eyebrow">CITY ROUND EVENT • รอบที่ ' +
      escapeHtml(String(ev.roundCount || 1)) +
      '</span>' +
      '<button type="button" class="btn-comic-close" id="btn-close-round-event">X</button>' +
      '</div>' +
      '<div class="round-event-body">' +
      '<div class="round-event-icon-box"><span class="ci">' +
      icon(ev.icon || 'lottery', 40) +
      '</span></div>' +
      '<div>' +
      '<h3 class="round-event-title">' +
      escapeHtml(ev.title || 'อีเวนต์ประจำรอบ!') +
      '</h3>' +
      '<p class="round-event-sub">' +
      escapeHtml(ev.subtitle || '') +
      '</p>' +
      '</div>' +
      '</div>' +
      '<div class="round-event-timer-track"><div id="round-event-timer-fill"></div></div>' +
      '</div>';

    overlay.classList.remove('hidden');

    var closeBtn = document.getElementById('btn-close-round-event');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        if (roundEventTimer) {
          clearInterval(roundEventTimer);
          roundEventTimer = null;
        }
        overlay.classList.add('hidden');
        overlay.innerHTML = '';
      });
    }

    if (roundEventTimer) clearInterval(roundEventTimer);
    var remainMs = 5000;
    roundEventTimer = setInterval(function () {
      remainMs -= 200;
      if (remainMs <= 0 || overlay.classList.contains('hidden')) {
        clearInterval(roundEventTimer);
        roundEventTimer = null;
        overlay.classList.add('hidden');
        overlay.innerHTML = '';
        return;
      }
      var fillEl = document.getElementById('round-event-timer-fill');
      if (fillEl) fillEl.style.width = Math.max(0, (remainMs / 5000) * 100) + '%';
    }, 200);
  }

  function spawnFloatingPopup(text, tone, anchorKey, delayMs) {
    if (typeof document === 'undefined') return;
    var layer = document.getElementById('floating-popup-layer');
    if (!layer || !text) return;

    var anchorEl = null;
    if (anchorKey === 'clock') anchorEl = document.querySelector('.analog-clock-widget');
    else if (anchorKey === 'modal') anchorEl = document.getElementById('location-window');
    else if (anchorKey === 'hud') anchorEl = document.getElementById('hud-char-card');
    else anchorEl = document.getElementById('avatar-active') || document.getElementById('hud-char-card');

    if (!anchorEl && uiState.locationModalOpen) {
      anchorEl = document.getElementById('location-window');
    }

    var x = 640;
    var y = 320;
    if (anchorEl && typeof anchorEl.getBoundingClientRect === 'function') {
      var rect = anchorEl.getBoundingClientRect();
      if (rect && rect.width > 0) {
        x = rect.left + rect.width * 0.5;
        y = anchorKey === 'modal' ? rect.top + 68 : rect.top + 10;
      }
    }

    var emit = function () {
      var pop = document.createElement('div');
      pop.className = 'floating-popup tone-' + (tone || 'gain');
      pop.style.left = Math.round(x + (Math.random() * 28 - 14)) + 'px';
      pop.style.top = Math.round(y) + 'px';
      pop.textContent = text;
      layer.appendChild(pop);
      setTimeout(function () {
        if (pop.parentNode) pop.parentNode.removeChild(pop);
      }, 1220);
    };

    if (delayMs && delayMs > 0) {
      setTimeout(emit, delayMs);
    } else {
      emit();
    }
  }

  function spawnStatDiffPopups(beforeSnap, afterSnap, extraItems, anchorHint) {
    if (!beforeSnap || !afterSnap) return;
    var items = [];
    var mainAnchor = anchorHint || (uiState.locationModalOpen ? 'modal' : 'player');

    var dCash = Math.round((afterSnap.cash || 0) - (beforeSnap.cash || 0));
    if (dCash !== 0) {
      items.push({
        text: (dCash > 0 ? '+฿' : '-฿') + Math.abs(dCash).toLocaleString('en-US'),
        tone: dCash > 0 ? 'gain' : 'spend',
        anchor: mainAnchor
      });
    }

    var dHappy = Math.round((afterSnap.happiness || 0) - (beforeSnap.happiness || 0));
    if (dHappy !== 0) {
      items.push({
        text: (dHappy > 0 ? '+' : '') + dHappy + '% สุข',
        tone: dHappy > 0 ? 'happy' : 'spend',
        anchor: mainAnchor
      });
    }

    var dFood = Math.round((afterSnap.food || 0) - (beforeSnap.food || 0));
    if (Math.abs(dFood) >= 4) {
      items.push({
        text: (dFood > 0 ? '+' : '') + dFood + '% อิ่ม',
        tone: dFood > 0 ? 'gain' : 'time',
        anchor: mainAnchor
      });
    }

    var dEnergy = Math.round((afterSnap.energy || 0) - (beforeSnap.energy || 0));
    if (dEnergy !== 0) {
      items.push({
        text: (dEnergy > 0 ? '+' : '') + dEnergy + '% พลัง',
        tone: dEnergy > 0 ? 'energy' : 'spend',
        anchor: mainAnchor
      });
    }

    var dHealth = Math.round((afterSnap.health || 0) - (beforeSnap.health || 0));
    if (dHealth !== 0) {
      items.push({
        text: (dHealth > 0 ? '+' : '') + dHealth + '% สุขภาพ',
        tone: dHealth > 0 ? 'health' : 'debt',
        anchor: mainAnchor
      });
    }

    var dMins = Math.round((afterSnap.totalMins || 0) - (beforeSnap.totalMins || 0));
    if (dMins > 0) {
      items.push({
        text: '-' + LifeGrind.State.formatDuration(dMins),
        tone: 'time',
        anchor: 'clock'
      });
    }

    (extraItems || []).forEach(function (ex) {
      if (ex && ex.text) items.push(ex);
    });

    items.slice(0, 5).forEach(function (it, idx) {
      spawnFloatingPopup(it.text, it.tone, it.anchor, idx * 120);
    });
  }

  function renderGameOverModal(gameState) {
    var State = LifeGrind.State;
    var players = (gameState && gameState.players) || [];
    var winner = State.getPlayerById(gameState, gameState.winner) || players[0];
    if (!winner) return;

    var winMode = gameState.settings && gameState.settings.winMode;
    var headline = 'ยินดีด้วย! "' + escapeHtml(winner.name) + '" คว้าแชมป์วัยรุ่นสร้างตัว!';
    var sub =
      winMode === 'sprint_14days'
        ? 'จบการแข่งขัน 14 วัน! ผู้ชนะทำคะแนนดาวรวมสูงสุด!'
        : 'พิชิต 4 เป้าหมายสำเร็จครบถ้วนภายใน ' + gameState.week + ' สัปดาห์!';

    var avatarHtml = LifeGrind.Avatar
      ? LifeGrind.Avatar.renderCustomAvatarSVG(winner.appearance, 92)
      : '';
    var wTheme = LifeGrind.Avatar
      ? LifeGrind.Avatar.getBgTheme(winner.appearance && winner.appearance.bgColor)
      : { bg: '#5cc6f2', pin: '#38bdf8' };

    var ranked = players
      .map(function (pl) {
        return { pl: pl, g: State.getGoals(pl, gameState) };
      })
      .sort(function (a, b) {
        if (a.pl.id === winner.id) return -1;
        if (b.pl.id === winner.id) return 1;
        if (b.g.starScore !== a.g.starScore) return b.g.starScore - a.g.starScore;
        return b.g.netWorth - a.g.netWorth;
      });

    var rankingHtml =
      '<div class="gameover-ranking-list">' +
      ranked
        .map(function (entry, idx) {
          var th = LifeGrind.Avatar
            ? LifeGrind.Avatar.getBgTheme(entry.pl.appearance && entry.pl.appearance.bgColor)
            : { pin: '#38bdf8' };
          return (
            '<div class="gameover-rank-row' +
            (idx === 0 ? ' is-winner' : '') +
            '">' +
            '<span class="rank-num">#' +
            (idx + 1) +
            '</span>' +
            '<span class="turn-queue-dot" style="background:' +
            th.pin +
            ';"></span>' +
            '<strong class="rank-name">' +
            escapeHtml(entry.pl.name) +
            '</strong>' +
            '<span class="rank-stat">ดาว ' +
            (entry.g.starScore || 0).toLocaleString('en-US') +
            '</span>' +
            '<span class="rank-stat">เฉลี่ย ' +
            entry.g.avgPct +
            '%</span>' +
            '<span class="rank-stat">' +
            formatMoney(entry.g.netWorth) +
            '</span>' +
            '</div>'
          );
        })
        .join('') +
      '</div>';

    document.getElementById('gameover-body').innerHTML =
      '<span class="comic-eyebrow">VICTORY // MULTIPLAYER CHAMPION</span>' +
      '<div class="gameover-winner-banner">' +
      '<div class="gameover-avatar-frame" style="background:' +
      wTheme.bg +
      ';">' +
      avatarHtml +
      '</div>' +
      '<div>' +
      '<h2 class="start-title" style="font-size:22px; margin:0 0 4px;"><span class="ci">' +
      icon('trophy', 24) +
      '</span> ' +
      headline +
      '</h2>' +
      '<p class="start-desc" style="margin:0;">' +
      sub +
      '</p>' +
      '</div>' +
      '</div>' +
      rankingHtml;

    openModal('modal-gameover');
  }

  function renderAll(gameState, viewerCtx) {
    renderHUD(gameState, viewerCtx);
    renderMap(gameState, viewerCtx);
    if (uiState.locationModalOpen) {
      renderLocationModal(gameState);
    }
    var savModal = document.getElementById('modal-savings');
    if (savModal && !savModal.classList.contains('hidden')) {
      renderSavingsModal(gameState, viewerCtx && viewerCtx.viewerPlayerId, false);
    }
  }

  function renderLifeTwistModal(gameState, pendingTwist) {
    var headEl = document.getElementById('life-twist-heading');
    var subEl = document.getElementById('life-twist-subhint');
    var cardEl = document.getElementById('life-twist-card');
    var frontEl = document.getElementById('life-twist-front-body');
    var flipBtn = document.getElementById('btn-flip-life-twist');
    var acceptBtn = document.getElementById('btn-accept-life-twist');

    var turnNum = (pendingTwist && pendingTwist.turnNumber) || 4;
    var actorName =
      (pendingTwist && pendingTwist.actorName) ||
      (LifeGrind.State.getActivePlayer(gameState) && LifeGrind.State.getActivePlayer(gameState).name) ||
      'คุณ';

    if (headEl) {
      headEl.textContent = 'การ์ดสุ่มชะตาชีวิต (รอบที่ ' + turnNum + ')';
    }
    if (subEl) {
      subEl.textContent =
        'ครบ 3 รอบแล้ว! ' + actorName + ' ต้องกดเปิดการ์ดลุ้นชะตาชีวิตก่อนเริ่มเดินในเทิร์นนี้';
    }
    if (cardEl) cardEl.classList.remove('is-flipped');
    if (frontEl) {
      frontEl.className = 'life-twist-face life-twist-face-front';
      frontEl.innerHTML = '';
    }
    if (flipBtn) {
      flipBtn.disabled = false;
      flipBtn.classList.remove('hidden');
    }
    if (acceptBtn) {
      acceptBtn.classList.add('hidden');
    }
    openModal('modal-life-twist');
  }

  function revealLifeTwistModal(twistResult) {
    if (!twistResult || !twistResult.card) return;
    var card = twistResult.card;
    var cardEl = document.getElementById('life-twist-card');
    var frontEl = document.getElementById('life-twist-front-body');
    var subEl = document.getElementById('life-twist-subhint');
    var flipBtn = document.getElementById('btn-flip-life-twist');
    var acceptBtn = document.getElementById('btn-accept-life-twist');

    if (frontEl) {
      frontEl.className =
        'life-twist-face life-twist-face-front ' +
        (twistResult.isLucky ? 'is-lucky' : 'is-unlucky');
      frontEl.innerHTML =
        '<span class="life-twist-pill">' +
        (twistResult.isLucky ? 'การ์ดโชคดี!' : 'การ์ดซวยประจำรอบ!') +
        '</span>' +
        '<div class="life-twist-icon-box">' +
        icon(card.icon || 'card', 46) +
        '</div>' +
        '<h3 class="life-twist-title">' +
        escapeHtml(card.name) +
        '</h3>' +
        '<p class="life-twist-desc">' +
        escapeHtml(card.subtitle) +
        '</p>';
    }
    if (subEl) {
      subEl.textContent = twistResult.feedText || '';
    }
    if (flipBtn) {
      flipBtn.classList.add('hidden');
    }
    if (acceptBtn) {
      acceptBtn.classList.remove('hidden');
    }
    if (cardEl) {
      cardEl.classList.add('is-flipped');
    }
  }

  function renderLotteryPickerModal(gameState, actor) {
    var State = LifeGrind.State;
    var p = actor || State.getActivePlayer(gameState);
    if (!p) return;

    var tickets = Array.isArray(p.lotteryTickets) ? p.lotteryTickets : [];
    var maxTickets = State.CONSTANTS.LOTTERY_MAX_TICKETS_PER_DRAW || 3;
    var price = State.CONSTANTS.LOTTERY_TWO_DIGIT_PRICE || 100;
    var nextDrawRound = (Math.floor((gameState.roundCount || 0) / 3) + 1) * 3;

    var metaEl = document.getElementById('lottery-picker-meta');
    if (metaEl) {
      metaEl.textContent =
        p.name +
        ' • ถือสลากงวดนี้ ' +
        tickets.length +
        '/' +
        maxTickets +
        ' ใบ (ประกาศผลหลังจบรอบที่ ' +
        nextDrawRound +
        ')';
    }

    var ownedEl = document.getElementById('lottery-picker-owned');
    if (ownedEl) {
      ownedEl.innerHTML =
        tickets.length > 0
          ? tickets
              .map(function (t, i) {
                return (
                  '<span class="lottery-ticket-chip"><span class="ci">' +
                  icon('lottery', 13) +
                  '</span> ใบที่ ' +
                  (i + 1) +
                  ': <strong>' +
                  escapeHtml(t) +
                  '</strong></span>'
                );
              })
              .join('')
          : '<span style="font-size:12px; font-weight:700; color:#64748b;">ยังไม่ได้ซื้อสลากในงวดนี้</span>';
    }

    var inputEl = document.getElementById('lottery-number-input');
    if (inputEl && !inputEl.value) {
      inputEl.value = State.randomLotteryNumber ? State.randomLotteryNumber() : '28';
    }

    var buyBtn = document.getElementById('btn-lottery-buy-confirm');
    if (buyBtn) {
      var full = tickets.length >= maxTickets;
      var cantAfford = (p.cash || 0) < price;
      buyBtn.disabled = full || cantAfford;
      buyBtn.innerHTML =
        '<span class="ci">' +
        icon(full ? 'check' : cantAfford ? 'lock' : 'lottery', 18) +
        '</span><span>' +
        (full
          ? 'ซื้อครบ ' + maxTickets + ' ใบแล้วในงวดนี้'
          : cantAfford
          ? 'เงินสดไม่พอ (ต้องการ ฿' + price + ')'
          : 'ซื้อสลากใบนี้ (-฿' + price + ' • 30 นาที)') +
        '</span>';
    }

    openModal('modal-lottery-picker');
  }

  var lotteryResultTimer = null;

  function showLotteryResultModal(lotRes) {
    if (typeof document === 'undefined' || !lotRes) return;
    var overlay = document.getElementById('lottery-result-overlay');
    if (!overlay) return;

    var results = Array.isArray(lotRes.results) ? lotRes.results : [];
    var rowsHtml = results
      .map(function (row) {
        var stCls = 'is-' + (row.status || 'none');
        var ticketsText =
          Array.isArray(row.tickets) && row.tickets.length > 0
            ? 'เลขที่ซื้อ: ' + row.tickets.join(', ')
            : 'ยังไม่มีสลาก';
        return (
          '<div class="lottery-result-row ' +
          escapeHtml(stCls) +
          '">' +
          '<div class="lottery-row-player">' +
          '<strong>' +
          escapeHtml(row.playerName || 'ผู้เล่น') +
          '</strong>' +
          '<span class="lottery-row-tickets">' +
          escapeHtml(ticketsText) +
          '</span>' +
          '</div>' +
          '<div class="lottery-row-outcome">' +
          escapeHtml(row.label || '') +
          '</div>' +
          '</div>'
        );
      })
      .join('');

    overlay.innerHTML =
      '<div class="lottery-result-card">' +
      '<div class="lottery-result-top">' +
      '<span class="round-event-eyebrow">LOTTERY DRAW • ประกาศผลงวดรอบที่ ' +
      escapeHtml(String(lotRes.roundCount || 3)) +
      '</span>' +
      '<button type="button" class="btn-comic-close" id="btn-close-lottery-result">X</button>' +
      '</div>' +
      '<div class="lottery-hero-row">' +
      '<div class="lottery-ball-badge">' +
      '<span class="lottery-ball-lbl">เลขท้าย 2 ตัว</span>' +
      '<span class="lottery-ball-num">' +
      escapeHtml(lotRes.winningNumber || '00') +
      '</span>' +
      '</div>' +
      '<div>' +
      '<h3 class="round-event-title">ผลสลากกินแบ่งประจำเมือง!</h3>' +
      '<p class="round-event-sub">เลขตรง: <strong>' +
      escapeHtml(lotRes.winningNumber || '00') +
      '</strong> (+฿3,000) • เลขกลับ: <strong>' +
      escapeHtml(lotRes.reversedNumber || '00') +
      '</strong> (+฿500)</p>' +
      '</div>' +
      '</div>' +
      '<div class="lottery-result-list">' +
      rowsHtml +
      '</div>' +
      '<div class="round-event-timer-track"><div id="lottery-result-timer-fill"></div></div>' +
      '</div>';

    overlay.classList.remove('hidden');

    var closeBtn = document.getElementById('btn-close-lottery-result');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        if (lotteryResultTimer) {
          clearInterval(lotteryResultTimer);
          lotteryResultTimer = null;
        }
        overlay.classList.add('hidden');
        overlay.innerHTML = '';
      });
    }

    if (lotteryResultTimer) clearInterval(lotteryResultTimer);
    var remainMs = 5000;
    lotteryResultTimer = setInterval(function () {
      remainMs -= 200;
      if (remainMs <= 0 || overlay.classList.contains('hidden')) {
        clearInterval(lotteryResultTimer);
        lotteryResultTimer = null;
        overlay.classList.add('hidden');
        overlay.innerHTML = '';
        return;
      }
      var fillEl = document.getElementById('lottery-result-timer-fill');
      if (fillEl) fillEl.style.width = Math.max(0, (remainMs / 5000) * 100) + '%';
    }, 200);
  }

  LifeGrind.UI = {
    ROAD_NODES: ROAD_NODES,
    ROAD_ADJ: ROAD_ADJ,
    findRoadPath: findRoadPath,
    animateActorAlongRoad: animateActorAlongRoad,
    animateActorRoute: animateActorRoute,
    isAnimatingMove: function () {
      return isAnimatingMove;
    },
    getPositions: function () {
      return {
        activePos: { x: activePos.x, y: activePos.y }
      };
    },
    isAnimating: function () {
      return Boolean(animState.active);
    },
    cancelAnimations: function () {
      cancelActorAnimation();
    },
    getUIState: function () {
      return uiState;
    },
    setHoveredLocation: setHoveredLocation,
    getLocationTabsAndItems: getLocationTabsAndItems,
    isLocationModalOpen: function () {
      return uiState.locationModalOpen;
    },
    setActiveCategoryTab: function (tabId, gameState) {
      uiState.activeTabId = tabId;
      var active = LifeGrind.State.getActivePlayer(gameState);
      var tabs = getLocationTabsAndItems(gameState, active ? active.location : 'dorm');
      var found = tabs.find(function (t) {
        return t.id === tabId;
      });
      uiState.selectedItemKey =
        found && found.items[0] ? found.items[0].key : null;
      renderLocationModal(gameState);
    },
    selectLocationItem: function (itemKey, gameState) {
      if (uiState.selectedItemKey === itemKey) return;
      uiState.selectedItemKey = itemKey;
      var gridEl = document.getElementById('location-grid');
      if (gridEl) {
        var tiles = gridEl.querySelectorAll('[data-grid-key]');
        for (var i = 0; i < tiles.length; i++) {
          tiles[i].classList.toggle('selected', tiles[i].getAttribute('data-grid-key') === itemKey);
        }
      }
      var active = LifeGrind.State.getActivePlayer(gameState);
      var tabs = getLocationTabsAndItems(gameState, active ? active.location : 'dorm');
      var activeTab =
        tabs.find(function (t) {
          return t.id === uiState.activeTabId;
        }) || tabs[0];
      var found =
        activeTab &&
        activeTab.items.find(function (it) {
          return it.key === itemKey;
        });
      var inspEl = document.getElementById('location-inspector');
      if (inspEl && found) {
        inspEl.innerHTML = renderInspectorHtml(found);
      }
    },
    toggleNotebookView: toggleNotebookView,
    flashQuestComplete: flashQuestComplete,
    syncSoundToggleButtons: syncSoundToggleButtons,
    setNpcSpeech: setNpcSpeech,
    showToast: showToast,
    openModal: openModal,
    closeModal: closeModal,
    openLocationModal: openLocationModal,
    closeLocationModal: closeLocationModal,
    projectMapCoord: projectMapCoord,
    renderAll: renderAll,
    renderHUD: renderHUD,
    renderMap: renderMap,
    renderLobby: renderLobby,
    renderWaitingRoom: renderWaitingRoom,
    renderTurnHandoffModal: renderTurnHandoffModal,
    renderBackpackModal: renderBackpackModal,
    renderCardsModal: renderCardsModal,
    renderTargetPickerModal: renderTargetPickerModal,
    showSpyPeekModal: showSpyPeekModal,
    showCardSplash: showCardSplash,
    renderStatusInfoModal: renderStatusInfoModal,
    showRoundEventModal: showRoundEventModal,
    renderLifeTwistModal: renderLifeTwistModal,
    revealLifeTwistModal: revealLifeTwistModal,
    renderLotteryPickerModal: renderLotteryPickerModal,
    showLotteryResultModal: showLotteryResultModal,
    spawnFloatingPopup: spawnFloatingPopup,
    spawnStatDiffPopups: spawnStatDiffPopups,
    renderGoalsModal: renderGoalsModal,
    renderSavingsModal: renderSavingsModal,
    renderLiveActionFeed: renderLiveActionFeed,
    toggleLiveActionFeed: toggleLiveActionFeed,
    resetLiveActionFeed: resetLiveActionFeed,
    renderDaySummaryModal: renderDaySummaryModal,
    renderWeekSummaryModal: renderWeekSummaryModal,
    renderEventModal: renderEventModal,
    renderHospitalBurnoutModal: renderHospitalBurnoutModal,
    renderPassOutModal: renderPassOutModal,
    renderGameOverModal: renderGameOverModal
  };
})(typeof window !== 'undefined' ? window : globalThis);
