(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});

  // =========================================================================
  // 1. ตั้งค่า Firebase Realtime Database (กรอกค่าจาก Firebase Console ได้ที่นี่)
  // หากยังไม่กรอก ระบบจะทำงานในโหมด "เทสในเครื่อง (Local Pass & Play)" ให้อัตโนมัติ
  // =========================================================================
  var firebaseConfig = {
    apiKey: 'AIzaSyDTnU8LSwYhHIGG1iPWd29tE-7zCyFuf5Q',
    authDomain: 'life-grind-th.firebaseapp.com',
    databaseURL: 'https://life-grind-th-default-rtdb.asia-southeast1.firebasedatabase.app',
    projectId: 'life-grind-th',
    storageBucket: 'life-grind-th.firebasestorage.app',
    messagingSenderId: '917357472174',
    appId: '1:917357472174:web:218a607b2d4509f58c403f',
    measurementId: 'G-X978CRJ2ME'
  };

  var FIREBASE_APP_CDN = 'https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js';
  var FIREBASE_DB_CDN = 'https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js';
  var ROOM_STORAGE_PREFIX = 'life_grind_th_room_';
  var BROADCAST_NAME = 'life_grind_th_mp_v1';
  var MAX_PLAYERS = 6;

  var BG_PALETTE = ['blue', 'pink', 'gold', 'mint', 'purple', 'orange'];
  var BOT_PRESETS = [
    { name: 'บอทปอนด์', bg: 'dorm_kid', hairStyle: 'cap_back', hairColor: 'black', faceStyle: 'goofy', outfitStyle: 'hoodie' },
    { name: 'บอทมิ้นต์', bg: 'nerd_scholar', hairStyle: 'bob', hairColor: 'brown', faceStyle: 'nerd_glasses', outfitStyle: 'office' },
    { name: 'บอทบอส', bg: 'fallen_rich', hairStyle: 'undercut', hairColor: 'blonde', faceStyle: 'sunglasses', outfitStyle: 'jacket' },
    { name: 'บอทแพร', bg: 'lucky_mu', hairStyle: 'bun', hairColor: 'red', faceStyle: 'smirk', outfitStyle: 'hawaiian' },
    { name: 'บอทเจมส์', bg: 'dorm_kid', hairStyle: 'messy', hairColor: 'blue', faceStyle: 'bandage', outfitStyle: 'mechanic' }
  ];

  var fbApi = null;
  var fbApp = null;
  var fbDb = null;
  var fbUnsubscribe = null;
  var channel = null;
  var storageBound = false;

  var session = {
    roomCode: null,
    myPlayerId: null,
    isHost: false,
    mode: 'local', // 'firebase' | 'local'
    roomData: null
  };

  var listeners = {
    onRoomUpdate: null,
    onRemoteMove: null,
    onCardEvent: null,
    onFeedUpdate: null,
    onTimeUpdate: null,
    onRoundEvent: null,
    onLotteryResult: null
  };
  var lastSeenMoveSeq = 0;
  var lastSeenCardEventId = null;
  var lastSeenRoundEventId = null;
  var lastSeenLotteryResultId = null;
  var seenFeedIds = {};
  var localFallbackFeed = [];
  var localFallbackTime = null;
  var MAX_FEED_ITEMS = 15;

  function isFirebaseConfigured() {
    var key = (firebaseConfig && firebaseConfig.apiKey) || '';
    var dbUrl = (firebaseConfig && firebaseConfig.databaseURL) || '';
    return (
      typeof key === 'string' &&
      key.trim().length > 6 &&
      key.trim().indexOf('YOUR_') !== 0 &&
      typeof dbUrl === 'string' &&
      dbUrl.trim().indexOf('https://') === 0 &&
      dbUrl.trim().indexOf('YOUR_') === -1
    );
  }

  function sanitizeForFirebase(val) {
    if (val === undefined) return null;
    if (val === null || typeof val !== 'object') return val;
    if (Array.isArray(val)) {
      return val.map(function (item) {
        return item === undefined ? null : sanitizeForFirebase(item);
      });
    }
    var out = {};
    Object.keys(val).forEach(function (k) {
      var v = val[k];
      if (v !== undefined) {
        out[k] = sanitizeForFirebase(v);
      }
    });
    return out;
  }

  function cloneJson(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function generateRoomCode() {
    return String(1000 + Math.floor(Math.random() * 9000));
  }

  function generatePlayerId(prefix) {
    return (prefix || 'p') + '_' + Date.now().toString(36) + '_' + Math.floor(100 + Math.random() * 900);
  }

  function pickDistinctBgColor(existingPlayers, preferredColor) {
    var used = {};
    (existingPlayers || []).forEach(function (p) {
      var c = p && p.appearance && p.appearance.bgColor;
      if (c) used[c] = true;
    });
    if (preferredColor && !used[preferredColor]) return preferredColor;
    for (var i = 0; i < BG_PALETTE.length; i++) {
      if (!used[BG_PALETTE[i]]) return BG_PALETTE[i];
    }
    return preferredColor || BG_PALETTE[(existingPlayers ? existingPlayers.length : 0) % BG_PALETTE.length];
  }

  function normalizeProfile(profile, existingPlayers, isHostFlag, isAI, isLocalControlled) {
    var defAp =
      LifeGrind.Avatar && LifeGrind.Avatar.getDefaultAppearance
        ? LifeGrind.Avatar.getDefaultAppearance()
        : {
            skinColor: 'mascot',
            hairStyle: 'bald',
            hairColor: 'black',
            faceStyle: 'goofy',
            outfitStyle: 'jacket',
            bgColor: 'blue'
          };
    var rawAp = (profile && profile.appearance) || {};
    var ap = Object.assign({}, defAp, rawAp);
    ap.bgColor = pickDistinctBgColor(existingPlayers, ap.bgColor);

    var cleanName =
      profile && typeof profile.name === 'string' && profile.name.trim()
        ? profile.name.trim().slice(0, 16)
        : isHostFlag
        ? 'หัวห้อง'
        : 'ผู้เล่น';

    return {
      id: (profile && profile.id) || generatePlayerId(isAI ? 'bot' : 'p'),
      name: cleanName,
      isHost: Boolean(isHostFlag),
      isAI: Boolean(isAI),
      isLocalControlled: Boolean(isLocalControlled),
      backgroundId: (profile && profile.backgroundId) || 'dorm_kid',
      appearance: ap,
      joinedAt: Date.now()
    };
  }

  function formatFirebaseError(err) {
    var raw = (err && (err.code || err.message)) ? String(err.code || err.message) : '';
    if (/permission|PERMISSION_DENIED/i.test(raw)) {
      return 'ฐานข้อมูล Firebase ปฏิเสธสิทธิ์ (Permission denied) — กรุณาเปิดสิทธิ์ .read/.write ให้ /rooms ใน Firebase Console หรือกด "เทสในเครื่อง (Local Pass & Play)"';
    }
    return (err && err.message) || 'เชื่อมต่อ Firebase ไม่สำเร็จ';
  }

  function ensureFirebase() {
    if (!isFirebaseConfigured()) {
      return Promise.reject(new Error('ยังไม่ได้ตั้งค่า Firebase Config'));
    }
    if (fbDb && fbApi) {
      return Promise.resolve({ db: fbDb, api: fbApi });
    }
    try {
      var dynamicImport = new Function('u', 'return import(u)');
      return Promise.all([dynamicImport(FIREBASE_APP_CDN), dynamicImport(FIREBASE_DB_CDN)]).then(function (mods) {
        var appMod = mods[0];
        var dbMod = mods[1];
        fbApi = dbMod;
        fbApp =
          appMod.getApps && appMod.getApps().length
            ? appMod.getApps()[0]
            : appMod.initializeApp(firebaseConfig);
        fbDb = dbMod.getDatabase(fbApp, firebaseConfig.databaseURL);
        return { db: fbDb, api: fbApi };
      });
    } catch (err) {
      return Promise.reject(err);
    }
  }

  function ensureLocalChannel() {
    if (typeof BroadcastChannel !== 'undefined' && !channel) {
      try {
        channel = new BroadcastChannel(BROADCAST_NAME);
        channel.onmessage = function (ev) {
          var d = ev && ev.data;
          if (!d || d.roomCode !== session.roomCode) return;
          if (d.type === 'room_update' && d.roomData) {
            handleIncomingRoom(d.roomData);
          } else if (d.type === 'move_event' && d.moveEvent) {
            handleIncomingMove(d.moveEvent);
          } else if (d.type === 'card_event' && d.cardEvent) {
            handleIncomingCardEvent(d.cardEvent);
          } else if (d.type === 'feed_event' && d.feedEntry) {
            handleIncomingFeedEntry(d.feedEntry);
          } else if (d.type === 'time_update' && d.currentTime) {
            handleIncomingTime(d.currentTime);
          } else if (d.type === 'round_event' && d.roundEvent) {
            handleIncomingRoundEvent(d.roundEvent);
          } else if (d.type === 'lottery_result' && d.lotteryResult) {
            handleIncomingLotteryResult(d.lotteryResult);
          }
        };
      } catch (e) {
        channel = null;
      }
    }
    if (typeof global.addEventListener === 'function' && !storageBound) {
      storageBound = true;
      global.addEventListener('storage', function (ev) {
        if (!session.roomCode || session.mode !== 'local') return;
        if (ev.key === ROOM_STORAGE_PREFIX + session.roomCode && ev.newValue) {
          try {
            var parsed = JSON.parse(ev.newValue);
            handleIncomingRoom(parsed);
          } catch (e) {
            // Ignore malformed JSON
          }
        }
      });
    }
  }

  function readLocalRoom(code) {
    try {
      if (!global.localStorage) return null;
      var raw = global.localStorage.getItem(ROOM_STORAGE_PREFIX + code);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function writeLocalRoom(code, roomData) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(ROOM_STORAGE_PREFIX + code, JSON.stringify(roomData));
      }
    } catch (e) {
      // Ignore quota errors
    }
    ensureLocalChannel();
    if (channel) {
      try {
        channel.postMessage({ type: 'room_update', roomCode: code, roomData: roomData });
      } catch (e) {
        // Ignore postMessage failure
      }
    }
  }

  function handleIncomingMove(mv) {
    if (!mv || !mv.seq || mv.seq <= lastSeenMoveSeq) return;
    lastSeenMoveSeq = mv.seq;
    if (mv.senderId && mv.senderId === session.myPlayerId) return;
    if (typeof listeners.onRemoteMove === 'function') {
      listeners.onRemoteMove(mv);
    }
  }

  function normalizeFeedList(rawFeed) {
    var arr = Array.isArray(rawFeed)
      ? rawFeed
      : rawFeed && typeof rawFeed === 'object'
      ? Object.values(rawFeed)
      : [];
    var byId = {};
    var unique = [];
    for (var i = 0; i < arr.length; i++) {
      var item = arr[i];
      if (!item || !item.id || byId[item.id]) continue;
      byId[item.id] = true;
      unique.push(item);
    }
    unique.sort(function (a, b) {
      return (Number(b.ts) || 0) - (Number(a.ts) || 0);
    });
    return unique.slice(0, MAX_FEED_ITEMS);
  }

  function handleIncomingFeedEntry(entry) {
    if (!entry || !entry.id) return;
    if (seenFeedIds[entry.id]) return;
    seenFeedIds[entry.id] = true;
    var base =
      session.roomData && Array.isArray(session.roomData.actionFeed)
        ? session.roomData.actionFeed
        : localFallbackFeed;
    var nextFeed = normalizeFeedList([entry].concat(base));
    if (session.roomData) session.roomData.actionFeed = nextFeed;
    else localFallbackFeed = nextFeed;
    if (typeof listeners.onFeedUpdate === 'function') {
      listeners.onFeedUpdate(nextFeed);
    }
  }

  function buildClockPayload(input) {
    if (!input) return null;
    if (typeof input.timeMinutes === 'number' && typeof input.dayOfWeek === 'number') {
      var rawPassed =
        typeof input.rawMinutes === 'number'
          ? Math.round(input.rawMinutes)
          : Math.round(input.timeMinutes);
      var normPassed = ((rawPassed % 1440) + 1440) % 1440;
      var wPassed = Number(input.week) || 1;
      var dowPassed = Number(input.dayOfWeek) || 1;
      return sanitizeForFirebase({
        day: Number(input.day) || (wPassed - 1) * 7 + dowPassed,
        totalDays: Number(input.totalDays) || (wPassed - 1) * 7 + dowPassed,
        week: wPassed,
        dayOfWeek: dowPassed,
        hour: Math.floor(normPassed / 60),
        minute: normPassed % 60,
        timeMinutes: normPassed,
        rawMinutes: rawPassed,
        activePlayerId: input.activePlayerId || null,
        activePlayerName: input.activePlayerName || '',
        ts: Number(input.ts) || Date.now()
      });
    }
    var gs = input;
    var active =
      Array.isArray(gs.players) && gs.players.length > 0
        ? gs.players[Number(gs.currentPlayerIndex) || 0] || gs.players[0]
        : null;
    var rawCandidate =
      active && active.currentMinutes != null ? active.currentMinutes : gs.currentMinutes;
    var rawNum =
      rawCandidate != null && !isNaN(Number(rawCandidate)) ? Math.round(Number(rawCandidate)) : 480;
    var normMins = ((rawNum % 1440) + 1440) % 1440;
    var dow = (active && active.dayOfWeek) || gs.dayOfWeek || 1;
    var wk = (active && active.week) || gs.week || 1;
    var absDay = (wk - 1) * 7 + dow;
    return sanitizeForFirebase({
      day: absDay,
      totalDays: gs.totalDays || absDay,
      week: wk,
      dayOfWeek: dow,
      hour: Math.floor(normMins / 60),
      minute: normMins % 60,
      timeMinutes: normMins,
      rawMinutes: rawNum,
      activePlayerId: active ? active.id : null,
      activePlayerName: active ? active.name : '',
      ts: Date.now()
    });
  }

  function handleIncomingTime(clockData) {
    if (!clockData || typeof clockData.timeMinutes !== 'number') return;
    var cleanClock = buildClockPayload(clockData);
    if (session.roomData) session.roomData.currentTime = cleanClock;
    else localFallbackTime = cleanClock;
    if (typeof listeners.onTimeUpdate === 'function') {
      listeners.onTimeUpdate(cleanClock);
    }
  }

  function handleIncomingCardEvent(ev) {
    if (!ev || !ev.id) return;
    if (ev.id === lastSeenCardEventId) return;
    lastSeenCardEventId = ev.id;
    if (typeof listeners.onCardEvent === 'function') {
      listeners.onCardEvent(ev);
    }
  }

  function handleIncomingRoundEvent(ev) {
    if (!ev || !ev.id) return;
    if (ev.id === lastSeenRoundEventId) return;
    lastSeenRoundEventId = ev.id;
    if (session.roomData) session.roomData.lastRoundEvent = ev;
    if (typeof listeners.onRoundEvent === 'function') {
      listeners.onRoundEvent(ev);
    }
  }

  function handleIncomingLotteryResult(lotRes) {
    if (!lotRes || !lotRes.id) return;
    if (lotRes.id === lastSeenLotteryResultId) return;
    lastSeenLotteryResultId = lotRes.id;
    if (session.roomData) session.roomData.lastLotteryResult = lotRes;
    if (typeof listeners.onLotteryResult === 'function') {
      listeners.onLotteryResult(lotRes);
    }
  }

  function handleIncomingRoom(rawRoom) {
    if (!rawRoom) return;
    var room = cloneJson(rawRoom);
    if (!Array.isArray(room.lobbyPlayers)) {
      room.lobbyPlayers = room.lobbyPlayers ? Object.values(room.lobbyPlayers) : [];
    }
    room.actionFeed = normalizeFeedList(room.actionFeed);
    room.actionFeed.forEach(function (it) {
      if (it && it.id) seenFeedIds[it.id] = true;
    });
    session.roomData = room;
    session.isHost = Boolean(session.myPlayerId && room.hostId === session.myPlayerId);

    if (room.lastMoveEvent) {
      handleIncomingMove(room.lastMoveEvent);
    }
    if (room.lastCardEvent) {
      handleIncomingCardEvent(room.lastCardEvent);
    }
    if (room.lastRoundEvent) {
      handleIncomingRoundEvent(room.lastRoundEvent);
    }
    if (room.lastLotteryResult) {
      handleIncomingLotteryResult(room.lastLotteryResult);
    }
    if (room.currentTime) {
      handleIncomingTime(room.currentTime);
    }
    if (typeof listeners.onFeedUpdate === 'function') {
      listeners.onFeedUpdate(room.actionFeed);
    }

    if (typeof listeners.onRoomUpdate === 'function') {
      listeners.onRoomUpdate(room);
    }
  }

  function teardownSubscription() {
    if (typeof fbUnsubscribe === 'function') {
      try {
        fbUnsubscribe();
      } catch (e) {
        // Ignore unsubscribe error
      }
      fbUnsubscribe = null;
    }
  }

  function subscribeRoom(code, mode) {
    teardownSubscription();
    if (mode === 'local') {
      ensureLocalChannel();
      return Promise.resolve();
    }
    return ensureFirebase().then(function (ctx) {
      var roomRef = ctx.api.ref(ctx.db, 'rooms/' + code);
      fbUnsubscribe = ctx.api.onValue(
        roomRef,
        function (snap) {
          var val = snap.val();
          if (val) {
            handleIncomingRoom(val);
          }
        },
        function () {
          // Handled cleanly on explicit promise rejection without uncaught console noise
        }
      );
    });
  }

  function persistRoom(room) {
    var clean = sanitizeForFirebase(room);
    session.roomData = cloneJson(clean);
    if (session.mode === 'local') {
      writeLocalRoom(clean.code, clean);
      handleIncomingRoom(clean);
      return Promise.resolve(clean);
    }
    return ensureFirebase().then(function (ctx) {
      return ctx.api.set(ctx.api.ref(ctx.db, 'rooms/' + clean.code), clean).then(function () {
        return clean;
      });
    });
  }

  function createRoom(playerProfile, options) {
    var opts = options || {};
    var useLocal = Boolean(opts.forceLocal) || !isFirebaseConfigured();
    var mode = useLocal ? 'local' : 'firebase';
    var myId = generatePlayerId('p');
    var hostPlayer = normalizeProfile(
      Object.assign({}, playerProfile, { id: myId }),
      [],
      true,
      false,
      useLocal
    );

    var createWithCode = function (code) {
      var room = {
        code: code,
        mode: mode,
        status: 'waiting',
        hostId: myId,
        stateVersion: 1,
        createdAt: Date.now(),
        settings: {
          winMode: (opts.settings && opts.settings.winMode) || 'classic_4goals',
          maxDays: opts.settings && opts.settings.winMode === 'sprint_14days' ? 14 : null,
          goalTargets: (opts.settings && opts.settings.goalTargets) || {
            wealth: 80,
            career: 80,
            education: 80,
            happiness: 80
          }
        },
        lobbyPlayers: [hostPlayer],
        gameState: null,
        lastMoveEvent: null,
        lastCardEvent: null,
        lastRoundEvent: null,
        actionFeed: [],
        currentTime: null
      };

      lastSeenMoveSeq = 0;
      lastSeenCardEventId = null;
      lastSeenRoundEventId = null;
      seenFeedIds = {};
      localFallbackFeed = [];
      localFallbackTime = null;
      session.roomCode = code;
      session.myPlayerId = myId;
      session.isHost = true;
      session.mode = mode;

      return subscribeRoom(code, mode)
        .then(function () {
          return persistRoom(room);
        })
        .then(function (saved) {
          return { ok: true, room: saved, session: getSession() };
        });
    };

    if (mode === 'local') {
      var localCode = generateRoomCode();
      var attempts = 0;
      while (readLocalRoom(localCode) && attempts < 20) {
        localCode = generateRoomCode();
        attempts++;
      }
      return createWithCode(localCode);
    }

    return ensureFirebase()
      .then(function (ctx) {
        var tryPick = function (triesLeft) {
          var code = generateRoomCode();
          return ctx.api.get(ctx.api.ref(ctx.db, 'rooms/' + code)).then(function (snap) {
            if (snap.exists() && triesLeft > 0) {
              return tryPick(triesLeft - 1);
            }
            return createWithCode(code);
          });
        };
        return tryPick(10);
      })
      .catch(function (err) {
        teardownSubscription();
        session.roomCode = null;
        session.myPlayerId = null;
        session.isHost = false;
        session.mode = 'local';
        session.roomData = null;
        return { ok: false, error: formatFirebaseError(err) };
      });
  }

  function joinRoom(roomCodeInput, playerProfile) {
    var code = String(roomCodeInput || '').replace(/\D/g, '').slice(0, 4);
    if (code.length !== 4) {
      return Promise.resolve({ ok: false, error: 'กรุณากรอกรหัสห้อง 4 หลักให้ครบถ้วน' });
    }

    var localRoom = readLocalRoom(code);
    var preferLocal = !isFirebaseConfigured() || Boolean(localRoom && localRoom.mode === 'local');

    if (preferLocal) {
      if (!localRoom) {
        return Promise.resolve({
          ok: false,
          error: 'ไม่พบห้อง #' + code + ' ในเบราว์เซอร์นี้ (สำหรับเล่นคนละเครื่องให้กรอก Firebase Config)'
        });
      }
      if (localRoom.status !== 'waiting') {
        return Promise.resolve({ ok: false, error: 'ห้อง #' + code + ' เริ่มเกมไปแล้ว' });
      }
      var list = localRoom.lobbyPlayers || [];
      if (list.length >= MAX_PLAYERS) {
        return Promise.resolve({ ok: false, error: 'ห้อง #' + code + ' เต็มแล้ว (6/6 คน)' });
      }

      var myId = generatePlayerId('p');
      var guest = normalizeProfile(
        Object.assign({}, playerProfile, { id: myId }),
        list,
        false,
        false,
        false
      );
      localRoom.lobbyPlayers = list.concat([guest]);

      lastSeenMoveSeq = 0;
      session.roomCode = code;
      session.myPlayerId = myId;
      session.isHost = false;
      session.mode = 'local';

      return subscribeRoom(code, 'local')
        .then(function () {
          return persistRoom(localRoom);
        })
        .then(function (saved) {
          return { ok: true, room: saved, session: getSession() };
        });
    }

    return ensureFirebase()
      .then(function (ctx) {
        var roomRef = ctx.api.ref(ctx.db, 'rooms/' + code);
        return ctx.api.get(roomRef).then(function (snap) {
          if (!snap.exists()) {
            return { ok: false, error: 'ไม่พบห้องรหัส #' + code };
          }
          var room = snap.val();
          if (room.status !== 'waiting') {
            return { ok: false, error: 'ห้อง #' + code + ' เริ่มเกมไปแล้ว' };
          }
          var list = Array.isArray(room.lobbyPlayers)
            ? room.lobbyPlayers
            : room.lobbyPlayers
            ? Object.values(room.lobbyPlayers)
            : [];
          if (list.length >= MAX_PLAYERS) {
            return { ok: false, error: 'ห้อง #' + code + ' เต็มแล้ว (6/6 คน)' };
          }

          var guestId = generatePlayerId('p');
          var guest = normalizeProfile(
            Object.assign({}, playerProfile, { id: guestId }),
            list,
            false,
            false,
            false
          );
          room.lobbyPlayers = list.concat([guest]);

          lastSeenMoveSeq = 0;
          lastSeenCardEventId = null;
          lastSeenRoundEventId = null;
          seenFeedIds = {};
          localFallbackFeed = [];
          session.roomCode = code;
          session.myPlayerId = guestId;
          session.isHost = false;
          session.mode = 'firebase';

          var subscribeAndApply = function () {
            if (typeof ctx.api.runTransaction === 'function') {
              var joinError = null;
              return ctx.api
                .runTransaction(roomRef, function (cur) {
                  if (!cur) {
                    joinError = 'ไม่พบห้องรหัส #' + code;
                    return;
                  }
                  if (cur.status !== 'waiting') {
                    joinError = 'ห้อง #' + code + ' เริ่มเกมไปแล้ว';
                    return;
                  }
                  var curList = Array.isArray(cur.lobbyPlayers)
                    ? cur.lobbyPlayers
                    : cur.lobbyPlayers
                    ? Object.values(cur.lobbyPlayers)
                    : [];
                  if (curList.length >= MAX_PLAYERS) {
                    joinError = 'ห้อง #' + code + ' เต็มแล้ว (6/6 คน)';
                    return;
                  }
                  var g = normalizeProfile(
                    Object.assign({}, playerProfile, { id: guestId }),
                    curList,
                    false,
                    false,
                    false
                  );
                  cur.lobbyPlayers = sanitizeForFirebase(curList.concat([g]));
                  return cur;
                })
                .then(function (txRes) {
                  if (!txRes || !txRes.committed || !txRes.snapshot || !txRes.snapshot.exists()) {
                    return { ok: false, error: joinError || 'ไม่สามารถเข้าร่วมห้องได้ กรุณาลองใหม่' };
                  }
                  var updatedRoom = txRes.snapshot.val();
                  session.roomData = cloneJson(updatedRoom);
                  return subscribeRoom(code, 'firebase').then(function () {
                    return { ok: true, room: updatedRoom, session: getSession() };
                  });
                });
            }
            return subscribeRoom(code, 'firebase')
              .then(function () {
                return ctx.api.update(roomRef, {
                  lobbyPlayers: sanitizeForFirebase(room.lobbyPlayers)
                });
              })
              .then(function () {
                session.roomData = cloneJson(room);
                return { ok: true, room: room, session: getSession() };
              });
          };

          return subscribeAndApply();
        });
      })
      .catch(function (err) {
        teardownSubscription();
        session.roomCode = null;
        session.myPlayerId = null;
        session.isHost = false;
        session.mode = 'local';
        session.roomData = null;
        return { ok: false, error: formatFirebaseError(err) };
      });
  }

  function addBotToRoom() {
    if (!session.roomData || !session.isHost) {
      return Promise.resolve({ ok: false, error: 'เฉพาะหัวห้องเท่านั้นที่เพิ่มบอทได้' });
    }
    var room = cloneJson(session.roomData);
    if (room.status !== 'waiting') {
      return Promise.resolve({ ok: false, error: 'เกมเริ่มแล้ว' });
    }
    if (room.lobbyPlayers.length >= MAX_PLAYERS) {
      return Promise.resolve({ ok: false, error: 'ผู้เล่นครบ 6 คนแล้ว' });
    }

    var usedNames = {};
    room.lobbyPlayers.forEach(function (pl) {
      usedNames[pl.name] = true;
    });
    var preset = BOT_PRESETS[0];
    for (var i = 0; i < BOT_PRESETS.length; i++) {
      if (!usedNames[BOT_PRESETS[i].name]) {
        preset = BOT_PRESETS[i];
        break;
      }
    }
    var botName = usedNames[preset.name] ? 'บอท #' + (room.lobbyPlayers.length + 1) : preset.name;
    var botProfile = normalizeProfile(
      {
        name: botName,
        backgroundId: preset.bg,
        appearance: {
          skinColor: 'mascot',
          hairStyle: preset.hairStyle,
          hairColor: preset.hairColor,
          faceStyle: preset.faceStyle,
          outfitStyle: preset.outfitStyle,
          bgColor: pickDistinctBgColor(room.lobbyPlayers, 'pink')
        }
      },
      room.lobbyPlayers,
      false,
      true,
      false
    );

    room.lobbyPlayers.push(botProfile);
    return persistRoom(room).then(function (saved) {
      return { ok: true, room: saved, added: botProfile };
    });
  }

  function addLocalPlayerToRoom(customProfile) {
    if (!session.roomData || !session.isHost) {
      return Promise.resolve({ ok: false, error: 'เฉพาะหัวห้องเท่านั้นที่เพิ่มผู้เล่นได้' });
    }
    var room = cloneJson(session.roomData);
    if (room.mode !== 'local') {
      return Promise.resolve({ ok: false, error: 'ใช้ได้เฉพาะโหมดเทสในเครื่อง (Local)' });
    }
    if (room.status !== 'waiting') {
      return Promise.resolve({ ok: false, error: 'เกมเริ่มแล้ว' });
    }
    if (room.lobbyPlayers.length >= MAX_PLAYERS) {
      return Promise.resolve({ ok: false, error: 'ผู้เล่นครบ 6 คนแล้ว' });
    }

    var num = room.lobbyPlayers.length + 1;
    var randomAp =
      LifeGrind.Avatar && LifeGrind.Avatar.randomizeAppearance
        ? LifeGrind.Avatar.randomizeAppearance()
        : {};
    var bgs = ['dorm_kid', 'fallen_rich', 'nerd_scholar', 'lucky_mu'];
    var localProfile = normalizeProfile(
      customProfile || {
        name: 'เพื่อนคนที่ ' + num,
        backgroundId: bgs[(num - 1) % bgs.length],
        appearance: randomAp
      },
      room.lobbyPlayers,
      false,
      false,
      true
    );

    room.lobbyPlayers.push(localProfile);
    return persistRoom(room).then(function (saved) {
      return { ok: true, room: saved, added: localProfile };
    });
  }

  function removePlayerFromRoom(playerId) {
    if (!session.roomData || !session.isHost) {
      return Promise.resolve({ ok: false, error: 'เฉพาะหัวห้องเท่านั้นที่ลบผู้เล่นได้' });
    }
    var room = cloneJson(session.roomData);
    if (playerId === room.hostId) {
      return Promise.resolve({ ok: false, error: 'ไม่สามารถลบหัวห้องได้' });
    }
    room.lobbyPlayers = room.lobbyPlayers.filter(function (p) {
      return p.id !== playerId;
    });
    return persistRoom(room).then(function (saved) {
      return { ok: true, room: saved };
    });
  }

  function updateRoomSettings(partialSettings) {
    if (!session.roomData || !session.isHost) return Promise.resolve(null);
    var room = cloneJson(session.roomData);
    room.settings = Object.assign({}, room.settings || {}, partialSettings || {});
    if (room.settings.winMode === 'sprint_14days') {
      room.settings.maxDays = 14;
    } else {
      room.settings.maxDays = null;
    }
    return persistRoom(room);
  }

  function startGame(initialGameState) {
    if (!session.roomData || !session.isHost) {
      return Promise.resolve({ ok: false, error: 'เฉพาะหัวห้องเท่านั้นที่เริ่มเกมได้' });
    }
    var room = cloneJson(session.roomData);
    if (!room.lobbyPlayers || room.lobbyPlayers.length < 2) {
      return Promise.resolve({ ok: false, error: 'ต้องมีผู้เล่นอย่างน้อย 2 คนในห้อง!' });
    }
    room.status = 'playing';
    room.stateVersion = (room.stateVersion || 1) + 1;
    initialGameState.stateVersion = room.stateVersion;
    room.gameState = sanitizeForFirebase(initialGameState);
    room.lastMoveEvent = null;
    room.lastCardEvent = null;
    room.lastRoundEvent = null;
    room.lastLotteryResult = null;
    room.actionFeed = [];
    room.currentTime = buildClockPayload(initialGameState);
    lastSeenCardEventId = null;
    lastSeenRoundEventId = null;
    lastSeenLotteryResultId = null;
    seenFeedIds = {};
    localFallbackFeed = [];
    localFallbackTime = room.currentTime;
    return persistRoom(room).then(function (saved) {
      return { ok: true, room: saved };
    });
  }

  function broadcastMove(movePayload) {
    if (!session.roomCode || !session.roomData) return Promise.resolve();
    var nextSeq = Math.max(lastSeenMoveSeq, (session.roomData.lastMoveEvent && session.roomData.lastMoveEvent.seq) || 0) + 1;
    lastSeenMoveSeq = nextSeq;
    var mv = sanitizeForFirebase({
      seq: nextSeq,
      senderId: session.myPlayerId,
      playerId: movePayload.playerId,
      fromLoc: movePayload.fromLoc,
      toLoc: movePayload.toLoc,
      route: movePayload.route || [movePayload.fromLoc, movePayload.toLoc],
      ts: Date.now()
    });

    session.roomData.lastMoveEvent = mv;
    if (session.mode === 'local') {
      writeLocalRoom(session.roomCode, session.roomData);
      if (channel) {
        try {
          channel.postMessage({ type: 'move_event', roomCode: session.roomCode, moveEvent: mv });
        } catch (e) {
          // Ignore postMessage failure
        }
      }
      return Promise.resolve(mv);
    }

    return ensureFirebase()
      .then(function (ctx) {
        return ctx.api
          .update(ctx.api.ref(ctx.db, 'rooms/' + session.roomCode), {
            lastMoveEvent: mv
          })
          .then(function () {
            return mv;
          });
      })
      .catch(function () {
        return mv;
      });
  }

  function broadcastCardEvent(cardEventPayload) {
    if (!cardEventPayload) return Promise.resolve(null);
    var evId = 'ce_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    var ev = sanitizeForFirebase(
      Object.assign({}, cardEventPayload, {
        id: evId,
        senderId: session.myPlayerId || 'local',
        ts: Date.now()
      })
    );

    handleIncomingCardEvent(ev);

    if (!session.roomCode || !session.roomData) {
      return Promise.resolve(ev);
    }

    session.roomData.lastCardEvent = ev;
    if (session.mode === 'local') {
      writeLocalRoom(session.roomCode, session.roomData);
      if (channel) {
        try {
          channel.postMessage({ type: 'card_event', roomCode: session.roomCode, cardEvent: ev });
        } catch (e) {
          // Ignore postMessage failure
        }
      }
      return Promise.resolve(ev);
    }

    return ensureFirebase()
      .then(function (ctx) {
        return ctx.api
          .update(ctx.api.ref(ctx.db, 'rooms/' + session.roomCode), {
            lastCardEvent: ev
          })
          .then(function () {
            return ev;
          });
      })
      .catch(function () {
        return ev;
      });
  }

  function broadcastRoundEvent(roundEvPayload) {
    if (!roundEvPayload) return Promise.resolve(null);
    var evId =
      roundEvPayload.id ||
      're_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    var ev = sanitizeForFirebase(
      Object.assign({}, roundEvPayload, {
        id: evId,
        senderId: session.myPlayerId || 'local',
        ts: Number(roundEvPayload.ts) || Date.now()
      })
    );

    handleIncomingRoundEvent(ev);

    if (!session.roomCode || !session.roomData) {
      return Promise.resolve(ev);
    }

    session.roomData.lastRoundEvent = ev;
    if (session.mode === 'local') {
      writeLocalRoom(session.roomCode, session.roomData);
      if (channel) {
        try {
          channel.postMessage({ type: 'round_event', roomCode: session.roomCode, roundEvent: ev });
        } catch (e) {
          // Ignore postMessage failure
        }
      }
      return Promise.resolve(ev);
    }

    return ensureFirebase()
      .then(function (ctx) {
        return ctx.api
          .update(ctx.api.ref(ctx.db, 'rooms/' + session.roomCode), {
            lastRoundEvent: ev
          })
          .then(function () {
            return ev;
          });
      })
      .catch(function () {
        return ev;
      });
  }

  function broadcastLotteryResult(lotPayload) {
    if (!lotPayload) return Promise.resolve(null);
    var lotId =
      lotPayload.id ||
      'lot_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    var ev = sanitizeForFirebase(
      Object.assign({}, lotPayload, {
        id: lotId,
        senderId: session.myPlayerId || 'local',
        ts: Number(lotPayload.ts) || Date.now()
      })
    );

    handleIncomingLotteryResult(ev);

    if (!session.roomCode || !session.roomData) {
      return Promise.resolve(ev);
    }

    session.roomData.lastLotteryResult = ev;
    if (session.mode === 'local') {
      writeLocalRoom(session.roomCode, session.roomData);
      if (channel) {
        try {
          channel.postMessage({ type: 'lottery_result', roomCode: session.roomCode, lotteryResult: ev });
        } catch (e) {
          // Ignore postMessage failure
        }
      }
      return Promise.resolve(ev);
    }

    return ensureFirebase()
      .then(function (ctx) {
        return ctx.api
          .update(ctx.api.ref(ctx.db, 'rooms/' + session.roomCode), {
            lastLotteryResult: ev
          })
          .then(function () {
            return ev;
          });
      })
      .catch(function () {
        return ev;
      });
  }

  function pushActionFeed(entryPayload) {
    if (!entryPayload || !entryPayload.text) return Promise.resolve(null);
    var entry = sanitizeForFirebase({
      id:
        entryPayload.id ||
        'af_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      actorId: entryPayload.actorId || session.myPlayerId || 'local',
      actorName: entryPayload.actorName || 'ผู้เล่น',
      actorColor: entryPayload.actorColor || '#ef4444',
      icon: entryPayload.icon || 'megaphone',
      text: entryPayload.text,
      ts: Number(entryPayload.ts) || Date.now()
    });

    handleIncomingFeedEntry(entry);

    if (!session.roomCode || !session.roomData) {
      return Promise.resolve(entry);
    }

    var nextFeed = normalizeFeedList(session.roomData.actionFeed);
    session.roomData.actionFeed = nextFeed;

    if (session.mode === 'local') {
      writeLocalRoom(session.roomCode, session.roomData);
      if (channel) {
        try {
          channel.postMessage({ type: 'feed_event', roomCode: session.roomCode, feedEntry: entry });
        } catch (e) {
          // Ignore postMessage failure
        }
      }
      return Promise.resolve(entry);
    }

    return ensureFirebase()
      .then(function (ctx) {
        return ctx.api
          .update(ctx.api.ref(ctx.db, 'rooms/' + session.roomCode), {
            actionFeed: nextFeed
          })
          .then(function () {
            return entry;
          });
      })
      .catch(function () {
        return entry;
      });
  }

  function getActionFeed() {
    if (session.roomData && Array.isArray(session.roomData.actionFeed)) {
      return session.roomData.actionFeed;
    }
    return localFallbackFeed;
  }

  function syncRoomTime(clockOrGameState) {
    var clockSnap = buildClockPayload(clockOrGameState);
    if (!clockSnap) return Promise.resolve(null);

    handleIncomingTime(clockSnap);

    if (!session.roomCode || !session.roomData) {
      return Promise.resolve(clockSnap);
    }

    session.roomData.currentTime = clockSnap;
    if (session.mode === 'local') {
      writeLocalRoom(session.roomCode, session.roomData);
      if (channel) {
        try {
          channel.postMessage({ type: 'time_update', roomCode: session.roomCode, currentTime: clockSnap });
        } catch (e) {
          // Ignore postMessage failure
        }
      }
      return Promise.resolve(clockSnap);
    }

    return ensureFirebase()
      .then(function (ctx) {
        return ctx.api
          .update(ctx.api.ref(ctx.db, 'rooms/' + session.roomCode), {
            currentTime: clockSnap
          })
          .then(function () {
            return clockSnap;
          });
      })
      .catch(function () {
        return clockSnap;
      });
  }

  function getRoomTime() {
    if (session.roomData && session.roomData.currentTime) {
      return session.roomData.currentTime;
    }
    return localFallbackTime;
  }

  function syncGameState(gameState) {
    if (!session.roomCode || !session.roomData || !gameState) return Promise.resolve();
    var nextVer = (session.roomData.stateVersion || 1) + 1;
    gameState.stateVersion = nextVer;
    var cleanGs = sanitizeForFirebase(gameState);
    var nextStatus = gameState.gameOver ? 'finished' : 'playing';
    var clockSnap = buildClockPayload(gameState);

    session.roomData.stateVersion = nextVer;
    session.roomData.status = nextStatus;
    session.roomData.gameState = cleanGs;
    if (clockSnap) {
      session.roomData.currentTime = clockSnap;
    }

    if (session.mode === 'local') {
      writeLocalRoom(session.roomCode, session.roomData);
      return Promise.resolve(session.roomData);
    }

    return ensureFirebase().then(function (ctx) {
      return ctx.api
        .update(ctx.api.ref(ctx.db, 'rooms/' + session.roomCode), {
          stateVersion: nextVer,
          status: nextStatus,
          gameState: cleanGs,
          currentTime: clockSnap
        })
        .then(function () {
          return session.roomData;
        });
    });
  }

  function reconnectIfNeeded() {
    if (!session.roomCode) return Promise.resolve(false);
    if (session.mode === 'local') {
      ensureLocalChannel();
      var latest = readLocalRoom(session.roomCode);
      if (latest) {
        handleIncomingRoom(latest);
      }
      return Promise.resolve(true);
    }
    return ensureFirebase()
      .then(function (ctx) {
        if (ctx && ctx.api && typeof ctx.api.goOnline === 'function') {
          try {
            ctx.api.goOnline(ctx.db);
          } catch (e) {
            // Ignore goOnline failures
          }
        }
        return subscribeRoom(session.roomCode, 'firebase').then(function () {
          return true;
        });
      })
      .catch(function () {
        return false;
      });
  }

  function leaveRoom() {
    teardownSubscription();
    lastSeenMoveSeq = 0;
    lastSeenCardEventId = null;
    lastSeenRoundEventId = null;
    lastSeenLotteryResultId = null;
    seenFeedIds = {};
    localFallbackFeed = [];
    localFallbackTime = null;
    session = {
      roomCode: null,
      myPlayerId: null,
      isHost: false,
      mode: 'local',
      roomData: null
    };
  }

  function subscribe(onRoomUpdate, onRemoteMove, onCardEvent, onFeedUpdate, onTimeUpdate, onRoundEvent, onLotteryResult) {
    listeners.onRoomUpdate = onRoomUpdate || null;
    listeners.onRemoteMove = onRemoteMove || null;
    listeners.onCardEvent = onCardEvent || null;
    listeners.onFeedUpdate = onFeedUpdate || null;
    listeners.onTimeUpdate = onTimeUpdate || null;
    listeners.onRoundEvent = onRoundEvent || null;
    listeners.onLotteryResult = onLotteryResult || null;
  }

  function getSession() {
    return {
      roomCode: session.roomCode,
      myPlayerId: session.myPlayerId,
      isHost: session.isHost,
      mode: session.mode,
      roomData: session.roomData
    };
  }

  LifeGrind.Multiplayer = {
    firebaseConfig: firebaseConfig,
    FIREBASE_CONFIG: firebaseConfig,
    MAX_PLAYERS: MAX_PLAYERS,
    isFirebaseConfigured: isFirebaseConfigured,
    sanitizeForFirebase: sanitizeForFirebase,
    getSession: getSession,
    getMyPlayerId: function () {
      return session.myPlayerId;
    },
    isHost: function () {
      return session.isHost;
    },
    getRoom: function () {
      return session.roomData;
    },
    getRoomMode: function () {
      return session.mode;
    },
    createRoom: createRoom,
    joinRoom: joinRoom,
    addBotToRoom: addBotToRoom,
    addLocalPlayerToRoom: addLocalPlayerToRoom,
    removePlayerFromRoom: removePlayerFromRoom,
    updateRoomSettings: updateRoomSettings,
    startGame: startGame,
    broadcastMove: broadcastMove,
    broadcastCardEvent: broadcastCardEvent,
    broadcastRoundEvent: broadcastRoundEvent,
    broadcastLotteryResult: broadcastLotteryResult,
    pushActionFeed: pushActionFeed,
    getActionFeed: getActionFeed,
    syncRoomTime: syncRoomTime,
    getRoomTime: getRoomTime,
    syncGameState: syncGameState,
    reconnectIfNeeded: reconnectIfNeeded,
    leaveRoom: leaveRoom,
    subscribe: subscribe
  };
})(typeof window !== 'undefined' ? window : globalThis);
