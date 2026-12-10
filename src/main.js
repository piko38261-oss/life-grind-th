(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});
  var APP_VERSION = 'v2.4';
  LifeGrind.APP_VERSION = APP_VERSION;

  var gameState = null;
  var openModalTimer = null;
  var lobbyDraft = null;
  var botTurnTimer = null;

  var viewerState = {
    myPlayerId: null,
    lastHumanViewerId: null,
    awaitingHandoff: false,
    turnTransitioning: false,
    lastSeenStateVersion: 0,
    botRunning: false,
    wasMyTurn: false
  };

  function getSound() {
    return LifeGrind.Sound || LifeGrind.Audio;
  }

  function ensureLobbyDraft() {
    if (!lobbyDraft) {
      lobbyDraft = {
        playerName: 'คุณ',
        appearance: LifeGrind.Avatar
          ? LifeGrind.Avatar.getDefaultAppearance()
          : {
              skinColor: 'mascot',
              hairStyle: 'bald',
              hairColor: 'black',
              faceStyle: 'goofy',
              outfitStyle: 'jacket',
              bgColor: 'blue'
            },
        backgroundId: 'dorm_kid',
        winMode: 'classic_4goals',
        goalTargets: { wealth: 80, career: 80, education: 80, happiness: 80 }
      };
    }
    return lobbyDraft;
  }

  function buildProfileFromDraft() {
    var d = ensureLobbyDraft();
    var cleanName =
      typeof d.playerName === 'string' && d.playerName.trim()
        ? d.playerName.trim().slice(0, 16)
        : 'คุณ';
    return {
      name: cleanName,
      backgroundId: d.backgroundId || 'dorm_kid',
      appearance: Object.assign({}, d.appearance || {})
    };
  }

  function getViewerContext() {
    var Mp = LifeGrind.Multiplayer;
    var State = LifeGrind.State;
    var sess = Mp ? Mp.getSession() : {};
    var mode = sess.mode || 'local';
    var myId = sess.myPlayerId || viewerState.myPlayerId || null;
    var active = gameState ? State.getActivePlayer(gameState) : null;

    var viewerPlayerId = myId;
    if (mode === 'local' && active) {
      if (!active.isAI && active.isLocalControlled && !viewerState.awaitingHandoff) {
        viewerPlayerId = active.id;
      } else {
        viewerPlayerId = viewerState.lastHumanViewerId || myId || active.id;
      }
    } else if (!viewerPlayerId && active) {
      viewerPlayerId = active.id;
    }

    var isMyTurn = false;
    if (
      gameState &&
      gameState.started &&
      !gameState.gameOver &&
      active &&
      !active.isAI &&
      !viewerState.botRunning &&
      !viewerState.awaitingHandoff &&
      !viewerState.turnTransitioning
    ) {
      if (mode === 'firebase') {
        isMyTurn = Boolean(myId && active.id === myId);
      } else {
        isMyTurn = Boolean(active.isLocalControlled || (myId && active.id === myId));
      }
    }

    var pendingTwist = Boolean(
      gameState &&
        gameState.started &&
        !gameState.gameOver &&
        active &&
        !active.isAI &&
        LifeGrind.State.hasPendingLifeTwistFor(gameState, active.id) &&
        (mode === 'firebase'
          ? Boolean(myId && active.id === myId)
          : Boolean(active.isLocalControlled || (myId && active.id === myId)))
    );

    return {
      viewerPlayerId: viewerPlayerId,
      isMyTurn: isMyTurn,
      awaitingHandoff: viewerState.awaitingHandoff,
      turnTransitioning: viewerState.turnTransitioning,
      pendingLifeTwist: pendingTwist,
      roomCode: sess.roomCode || null,
      roomMode: mode
    };
  }

  function syncAndRender() {
    if (!gameState) return;
    LifeGrind.UI.renderAll(gameState, getViewerContext());
  }

  function pushGameStateToRoom() {
    if (!gameState || !LifeGrind.Multiplayer) return Promise.resolve();
    var Mp = LifeGrind.Multiplayer;
    var active = LifeGrind.State.getActivePlayer(gameState);
    if (active) {
      var rawMins = active.currentMinutes != null ? Math.round(active.currentMinutes) : 480;
      var normMins = ((rawMins % 1440) + 1440) % 1440;
      gameState.currentMinutes = rawMins;
      gameState.dayOfWeek = active.dayOfWeek;
      gameState.week = active.week;
      gameState.syncedClock = {
        day: ((active.week || 1) - 1) * 7 + (active.dayOfWeek || 1),
        totalDays: gameState.totalDays || (((active.week || 1) - 1) * 7 + (active.dayOfWeek || 1)),
        week: active.week || 1,
        dayOfWeek: active.dayOfWeek || 1,
        hour: Math.floor(normMins / 60),
        minute: normMins % 60,
        timeMinutes: normMins,
        rawMinutes: rawMins,
        activePlayerId: active.id,
        activePlayerName: active.name
      };
    }
    if (!Mp.getSession().roomCode) return Promise.resolve();
    var p = Mp.syncGameState(gameState);
    if (gameState && gameState.stateVersion) {
      viewerState.lastSeenStateVersion = gameState.stateVersion;
    }
    return p.catch(function () {
      // Keep local play intact on transient sync error
    });
  }

  function captureActorSnapshot(actor) {
    if (!actor) return null;
    var dayZero = ((actor.week || 1) - 1) * 7 + ((actor.dayOfWeek || 1) - 1);
    return {
      cash: actor.cash || 0,
      bank: actor.bank || 0,
      happiness: actor.happiness || 0,
      health: actor.health || 0,
      energy: actor.energy || 0,
      food: actor.food || 0,
      totalMins: dayZero * 1440 + (actor.currentMinutes || 0),
      rentDebt: actor.rentDebt || 0,
      jobExp: actor.jobExp || 0
    };
  }

  function playOutcomeSound(soundName) {
    var Audio = LifeGrind.Audio;
    if (soundName === 'cash') Audio.playCash();
    else if (soundName === 'success') Audio.playSuccess();
    else if (soundName === 'alert') Audio.playAlert();
    else if (soundName === 'victory') Audio.playVictory();
    else Audio.playClick();
  }

  function openLobby() {
    var draft = ensureLobbyDraft();
    if (openModalTimer) clearTimeout(openModalTimer);
    if (botTurnTimer) clearTimeout(botTurnTimer);
    viewerState.botRunning = false;
    viewerState.awaitingHandoff = false;
    viewerState.turnTransitioning = false;
    if (LifeGrind.UI.cancelAnimations) LifeGrind.UI.cancelAnimations();
    if (LifeGrind.Multiplayer) LifeGrind.Multiplayer.leaveRoom();

    LifeGrind.UI.closeLocationModal();
    LifeGrind.UI.closeModal('modal-gameover');
    LifeGrind.UI.closeModal('modal-summary');
    LifeGrind.UI.closeModal('modal-event');
    LifeGrind.UI.closeModal('modal-help');
    LifeGrind.UI.closeModal('modal-goals');
    LifeGrind.UI.closeModal('modal-savings');
    LifeGrind.UI.closeModal('modal-status-info');
    LifeGrind.UI.closeModal('modal-backpack');
    LifeGrind.UI.closeModal('modal-cards');
    LifeGrind.UI.closeModal('modal-card-target');
    LifeGrind.UI.closeModal('modal-spy-peek');
    LifeGrind.UI.closeModal('modal-turn-handoff');
    LifeGrind.UI.closeModal('modal-life-twist');
    LifeGrind.UI.closeModal('modal-lottery-picker');
    if (LifeGrind.UI.resetLiveActionFeed) LifeGrind.UI.resetLiveActionFeed();

    var nameInput = document.getElementById('lobby-name-input');
    if (nameInput) nameInput.value = draft.playerName || 'คุณ';
    var codeInput = document.getElementById('lobby-room-code-input');
    if (codeInput) codeInput.value = '';
    LifeGrind.UI.renderLobby(draft);
    LifeGrind.UI.openModal('modal-lobby');
  }

  function checkAndShowGameOver() {
    if (!gameState) return false;
    var winnerId = LifeGrind.State.checkWinner(gameState);
    if (!winnerId) return false;
    gameState.gameOver = true;
    gameState.winner = winnerId;
    LifeGrind.UI.closeLocationModal();
    LifeGrind.UI.closeModal('modal-turn-handoff');
    LifeGrind.UI.closeModal('modal-life-twist');
    LifeGrind.UI.closeModal('modal-lottery-picker');
    LifeGrind.UI.closeModal('modal-summary');
    syncAndRender();
    pushGameStateToRoom();

    var ctx = getViewerContext();
    if (winnerId === ctx.viewerPlayerId) {
      LifeGrind.Audio.playVictory();
    } else {
      LifeGrind.Audio.playAlert();
    }
    LifeGrind.UI.renderGameOverModal(gameState);
    return true;
  }

  function ensureMyTurn(silent) {
    if (!gameState || !gameState.started || gameState.gameOver) return false;
    if (viewerState.turnTransitioning) return false;
    if (LifeGrind.UI.isAnimatingMove && LifeGrind.UI.isAnimatingMove()) return false;
    var ctx = getViewerContext();
    if (ctx.pendingLifeTwist) {
      if (!silent) {
        LifeGrind.Audio.playAlert();
        LifeGrind.UI.showToast(
          'กรุณากดเปิดการ์ดสุ่มชะตาชีวิตก่อนเริ่มเดินในเทิร์นนี้!',
          'error',
          'card'
        );
      }
      maybeOpenLifeTwistModal();
      return false;
    }
    if (!ctx.isMyTurn) {
      if (!silent) {
        var active = LifeGrind.State.getActivePlayer(gameState);
        LifeGrind.Audio.playError();
        LifeGrind.UI.showToast(
          'ยังไม่ถึงเทิร์นของคุณ! กำลังเป็นเทิร์นของ ' + (active ? active.name : 'เพื่อน'),
          'error',
          'clock'
        );
      }
      return false;
    }
    return true;
  }

  function maybeDrawMorningEvent(actor) {
    if (!gameState || gameState.gameOver || !actor || actor.isAI) return;
    if (gameState.totalDays <= 1 && actor.dayOfWeek <= 1) return;
    var shouldDraw =
      gameState.totalDays === 2 ||
      actor.dayOfWeek === 1 ||
      Math.random() < 0.3;
    if (!shouldDraw) return;

    var ev = LifeGrind.State.pickRandomEvent(gameState);
    if (ev) {
      gameState.pendingEvent = ev;
      LifeGrind.Audio.playAlert();
      LifeGrind.UI.renderEventModal(ev);
    }
  }

  function maybeOpenLifeTwistModal() {
    if (!gameState || !gameState.started || gameState.gameOver || viewerState.awaitingHandoff) {
      return false;
    }
    var active = LifeGrind.State.getActivePlayer(gameState);
    if (!active || active.isAI) return false;
    if (!LifeGrind.State.hasPendingLifeTwistFor(gameState, active.id)) return false;

    var Mp = LifeGrind.Multiplayer;
    var mode = Mp ? Mp.getRoomMode() : 'local';
    var myId = (Mp && Mp.getSession().myPlayerId) || viewerState.myPlayerId;
    var controlledByViewer =
      mode === 'firebase'
        ? Boolean(myId && active.id === myId)
        : Boolean(active.isLocalControlled || (myId && active.id === myId));
    if (!controlledByViewer) return false;

    LifeGrind.UI.renderLifeTwistModal(gameState, gameState.pendingLifeTwist);
    return true;
  }

  function emitStatusChangeFeeds(actor, changes) {
    if (!actor || !Array.isArray(changes) || !changes.length) return;
    changes.forEach(function (ch) {
      if (!ch || !ch.statusName) return;
      var msg =
        ch.type === 'added'
          ? actor.name + ' ติดสถานะ ' + ch.statusName + '!'
          : actor.name + ' หายจากสถานะ ' + ch.statusName + ' แล้ว!';
      emitActionFeed(actor, ch.icon || 'warn', msg);
      LifeGrind.UI.showToast(msg, ch.type === 'added' ? 'error' : 'success', ch.icon || 'warn');
    });
  }

  function finishTurnAdvance(prevActorName, prevViewerId) {
    if (!gameState || gameState.gameOver) {
      viewerState.turnTransitioning = false;
      return;
    }
    var State = LifeGrind.State;
    var Mp = LifeGrind.Multiplayer;
    var nextActor = State.advanceTurn(gameState);
    if (!nextActor) {
      viewerState.turnTransitioning = false;
      return;
    }

    var pendingRoundEv = gameState.pendingRoundEvent || null;
    gameState.pendingRoundEvent = null;
    var pendingLottery = gameState.pendingLotteryResult || null;
    gameState.pendingLotteryResult = null;

    var hasRoom = Boolean(Mp && Mp.getSession().roomCode);
    var syncPromise = pushGameStateToRoom();

    if (pendingRoundEv) {
      if (Mp && Mp.broadcastRoundEvent) {
        Mp.broadcastRoundEvent(pendingRoundEv);
      } else {
        handleIncomingRoundEvent(pendingRoundEv);
      }
      emitActionFeed(
        nextActor,
        pendingRoundEv.icon || 'lottery',
        pendingRoundEv.subtitle || pendingRoundEv.title
      );
    }

    if (pendingLottery) {
      if (Mp && Mp.broadcastLotteryResult) {
        Mp.broadcastLotteryResult(pendingLottery);
      } else {
        handleIncomingLotteryResult(pendingLottery);
      }
      emitActionFeed(
        nextActor,
        'lottery',
        'ประกาศผลสลากงวดรอบที่ ' +
          pendingLottery.roundCount +
          ': เลขท้าย 2 ตัวออก ' +
          pendingLottery.winningNumber +
          '!'
      );
    }

    var mode = Mp ? Mp.getRoomMode() : 'local';
    if (nextActor.isAI) {
      viewerState.turnTransitioning = false;
      syncAndRender();
      if (gameState.lastBotLifeTwist && gameState.lastBotLifeTwist.card) {
        emitActionFeed(
          nextActor,
          gameState.lastBotLifeTwist.card.icon,
          gameState.lastBotLifeTwist.feedText
        );
        gameState.lastBotLifeTwist = null;
      }
      LifeGrind.UI.showToast('ส่งไม้ต่อให้ ' + nextActor.name + ' กำลังเดิน...', 'normal', 'clock');
      if (!Mp || Mp.isHost() || !hasRoom) {
        botTurnTimer = setTimeout(function () {
          executeBotTurn(nextActor);
        }, 280);
      }
      return;
    }

    if (mode === 'local' && nextActor.isLocalControlled && nextActor.id !== prevViewerId) {
      viewerState.turnTransitioning = false;
      viewerState.awaitingHandoff = true;
      syncAndRender();
      LifeGrind.UI.renderTurnHandoffModal(prevActorName, nextActor);
      return;
    }

    var unlockSettled = false;
    var unlockAfterSync = function () {
      if (unlockSettled) return;
      unlockSettled = true;
      viewerState.turnTransitioning = false;
      syncAndRender();
    };

    if (hasRoom && mode === 'firebase' && syncPromise && typeof syncPromise.then === 'function') {
      syncPromise.then(unlockAfterSync, unlockAfterSync);
      setTimeout(unlockAfterSync, 1500);
    } else {
      viewerState.turnTransitioning = false;
    }

    if (nextActor.id === viewerState.myPlayerId || nextActor.isLocalControlled) {
      viewerState.lastHumanViewerId = nextActor.id;
      viewerState.awaitingHandoff = false;
      viewerState.wasMyTurn = true;
      syncAndRender();
      var sndTurn = getSound();
      if (sndTurn && sndTurn.playTurnAlert) sndTurn.playTurnAlert();
      LifeGrind.UI.showToast('ถึงเทิร์นของคุณ (' + nextActor.name + ') แล้ว!', 'success', 'sunrise');
      notifyTurnCardDraw(nextActor);
      var openedTwistTurn = maybeOpenLifeTwistModal();
      if (!openedTwistTurn) {
        maybeDrawMorningEvent(nextActor);
      }
    } else {
      viewerState.wasMyTurn = false;
      syncAndRender();
      LifeGrind.UI.showToast('กำลังเป็นเทิร์นของ ' + nextActor.name + '...', 'normal', 'clock');
    }
  }

  function notifyTurnCardDraw(actor) {
    if (!gameState || !actor || !gameState.lastTurnDrawResult) return;
    var dr = gameState.lastTurnDrawResult;
    if (dr.actorId !== actor.id) return;
    if (dr.ok && dr.cardName) {
      LifeGrind.UI.showToast('จั่วการ์ดเข้ามือ +1 ใบ: "' + dr.cardName + '"', 'success', 'card');
    } else if (dr.full) {
      LifeGrind.UI.showToast('การ์ดบนมือเต็มแล้ว (5/5 ใบ) ไม่ได้จั่วเพิ่ม', 'normal', 'warn');
    }
    gameState.lastTurnDrawResult = null;
  }

  function executeBotTurn(botActor) {
    if (!gameState || gameState.gameOver || !botActor) return;
    viewerState.botRunning = true;
    syncAndRender();

    var botTurn = LifeGrind.AI.runAIDayTurn(gameState, botActor);
    var route = botTurn.route && botTurn.route.length >= 2 ? botTurn.route : null;
    var previewRoute =
      route && route.length > 3 ? [route[0], route[1], route[route.length - 1]] : route;

    var completeBotTurn = function () {
      viewerState.botRunning = false;
      if (!gameState || gameState.gameOver) return;
      emitActionFeed(botActor, 'clock', botActor.name + ' จบเทิร์นแล้ว');
      if (checkAndShowGameOver()) return;
      finishTurnAdvance(botActor.name, viewerState.lastHumanViewerId);
    };

    if (previewRoute && previewRoute.length >= 2) {
      if (LifeGrind.Multiplayer && LifeGrind.Multiplayer.getSession().roomCode) {
        LifeGrind.Multiplayer.broadcastMove({
          playerId: botActor.id,
          fromLoc: previewRoute[0],
          toLoc: previewRoute[previewRoute.length - 1],
          route: previewRoute
        });
      }
      LifeGrind.UI.animateActorRoute(botActor, previewRoute, gameState, {
        speed: 42,
        onComplete: function () {
          setTimeout(completeBotTurn, 140);
        }
      });
    } else {
      setTimeout(completeBotTurn, 260);
    }
  }

  function handleEndDay(alreadyAtDorm, isPassOut, preWeeklyNotes, alreadyHospitalized, isCutoff) {
    if (!gameState || gameState.gameOver || viewerState.turnTransitioning) return;
    if (LifeGrind.UI.isAnimatingMove && LifeGrind.UI.isAnimatingMove()) return;
    var ctx = getViewerContext();
    var active = LifeGrind.State.getActivePlayer(gameState);
    if (!active) return;

    var autoCutoffOrZero =
      Boolean(isCutoff) ||
      Boolean(isPassOut) ||
      Boolean(alreadyHospitalized) ||
      (active.currentMinutes || 0) >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES ||
      (active.energy || 0) <= 0;

    if (!ctx.isMyTurn && !alreadyAtDorm && !autoCutoffOrZero) {
      ensureMyTurn(false);
      return;
    }

    var prevViewerId = ctx.viewerPlayerId;
    viewerState.turnTransitioning = true;

    if (openModalTimer) clearTimeout(openModalTimer);
    LifeGrind.UI.closeLocationModal();
    LifeGrind.UI.closeModal('modal-backpack');
    LifeGrind.UI.closeModal('modal-cards');
    LifeGrind.UI.closeModal('modal-card-target');
    LifeGrind.UI.closeModal('modal-lottery-picker');
    syncAndRender();

    function finishTurnSettlement() {
      var State = LifeGrind.State;
      var extraNotes = (preWeeklyNotes || []).slice();
      var cutoffFlag =
        Boolean(isCutoff) || (active.currentMinutes || 0) >= State.CONSTANTS.TURN_CUTOFF_MINUTES;
      var passOutFlag = Boolean(isPassOut || cutoffFlag || (active.energy || 0) <= 0);

      if (!passOutFlag && !alreadyAtDorm && active.location !== 'dorm') {
        var homeRes = State.moveActor(active, 'dorm', gameState, { isEndDayWalk: true });
        if (homeRes.weeklyNotes && homeRes.weeklyNotes.length) {
          extraNotes = extraNotes.concat(homeRes.weeklyNotes);
        }
        if (homeRes.hitCutoff) cutoffFlag = true;
        if (homeRes.passedOut || homeRes.hitCutoff) passOutFlag = true;
      }

      var playerEnd = State.resolveActorDayEnd(
        active,
        { isPassOut: passOutFlag, isCutoff: cutoffFlag, weeklyNotes: extraNotes },
        gameState
      );

      if (passOutFlag || cutoffFlag || alreadyHospitalized) {
        LifeGrind.Audio.playAlert();
      } else {
        LifeGrind.Audio.playClick();
      }

      if (checkAndShowGameOver()) {
        viewerState.turnTransitioning = false;
        syncAndRender();
        return;
      }

      if (cutoffFlag) {
        LifeGrind.UI.showToast('ตี 5 แล้ว! ฝืนไม่ไหว สลบกลับหอพักอัตโนมัติ', 'error', 'moon');
        emitActionFeed(active, 'moon', active.name + ' ฝืนจนตี 5! สลบกลับหอพักอัตโนมัติ');
      } else if (alreadyHospitalized) {
        LifeGrind.UI.showToast(
          active.name + ' น็อกเข้าโรงพยาบาล! ส่งเทิร์นให้เพื่อนคนถัดไปทันที',
          'error',
          'hospital'
        );
        emitActionFeed(active, 'hospital', active.name + ' โหมงานหนักเข้าโรงพยาบาล!');
      } else if (passOutFlag) {
        LifeGrind.UI.showToast(
          active.name + ' พลังงานหมด 0%! วูบหลับกลับหอพักอัตโนมัติ',
          'error',
          'energy'
        );
        emitActionFeed(active, 'energy', active.name + ' พลังงานหมด วูบหลับกลับหอพัก!');
      } else {
        var msg =
          playerEnd && playerEnd.notes && playerEnd.notes.length
            ? active.name + ' จบเทิร์น: ' + playerEnd.notes[playerEnd.notes.length - 1]
            : active.name + ' เข้านอนจบเทิร์นแล้ว!';
        LifeGrind.UI.showToast(msg, 'success', 'moon');
        emitActionFeed(active, 'moon', active.name + ' เข้านอนจบวัน/จบเทิร์น');
      }

      if (playerEnd && playerEnd.statusChanges) {
        emitStatusChangeFeeds(active, playerEnd.statusChanges);
      }
      finishTurnAdvance(active.name, prevViewerId);
    }

    var needsWalkHome =
      !isPassOut &&
      !isCutoff &&
      !alreadyHospitalized &&
      !alreadyAtDorm &&
      (active.currentMinutes || 0) < LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES &&
      (active.energy || 0) > 0 &&
      active.location !== 'dorm';

    if (needsWalkHome) {
      var curLoc = active.location;
      if (LifeGrind.Multiplayer && LifeGrind.Multiplayer.getSession().roomCode) {
        LifeGrind.Multiplayer.broadcastMove({
          playerId: active.id,
          fromLoc: curLoc,
          toLoc: 'dorm',
          route: [curLoc, 'dorm']
        });
      }
      LifeGrind.UI.animateActorAlongRoad(active, curLoc, 'dorm', gameState, {
        onComplete: function () {
          if (!gameState || gameState.gameOver) {
            viewerState.turnTransitioning = false;
            return;
          }
          finishTurnSettlement();
        }
      });
      return;
    }

    finishTurnSettlement();
  }

  function handleEventChoice(choiceIdx) {
    if (!ensureMyTurn(false)) return;
    var active = LifeGrind.State.getActivePlayer(gameState);
    var ev = gameState.pendingEvent;
    if (!ev || !active) return;
    var choice = ev.choices[choiceIdx];
    if (!choice) return;

    var resultText = choice.effect(active);
    gameState.pendingEvent = null;
    LifeGrind.UI.closeModal('modal-event');
    LifeGrind.Audio.playClick();
    LifeGrind.UI.showToast(resultText, 'normal', ev.icon);

    if (
      active.currentMinutes >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES ||
      active.energy <= 0
    ) {
      syncAndRender();
      handleEndDay(
        true,
        true,
        [],
        false,
        active.currentMinutes >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES
      );
      return;
    }

    syncAndRender();
    pushGameStateToRoom();
    checkAndShowGameOver();
  }

  function emitActionFeed(actor, iconKey, text) {
    if (!text || !LifeGrind.Multiplayer || !LifeGrind.Multiplayer.pushActionFeed) return;
    LifeGrind.Multiplayer.pushActionFeed({
      actorId: actor ? actor.id : viewerState.myPlayerId || 'local',
      actorName: actor ? actor.name : 'ผู้เล่น',
      actorColor: (actor && actor.color) || '#38bdf8',
      icon: iconKey || 'megaphone',
      text: text
    });
  }

  function buildActionFeedSpec(actor, actionType, payload, res) {
    var name = actor ? actor.name : 'ผู้เล่น';
    var DATA = LifeGrind.DATA;
    if (actionType === 'work' || actionType === 'work_parttime') {
      var jobObj =
        actionType === 'work_parttime'
          ? DATA.JOBS_MAP[payload || 'rider']
          : actor && actor.jobId && DATA.JOBS_MAP[actor.jobId];
      return {
        icon: 'briefcase',
        text: name + ' ทำงาน' + (jobObj ? ' ' + jobObj.title : '')
      };
    }
    if (actionType === 'apply_job') {
      var apJob = DATA.JOBS_MAP && DATA.JOBS_MAP[payload];
      return {
        icon: 'crown',
        text: name + ' สมัครงาน' + (apJob ? ' ' + apJob.title : 'ใหม่')
      };
    }
    if (actionType === 'study') {
      var crs = DATA.COURSES_MAP && DATA.COURSES_MAP[payload];
      return {
        icon: 'grad_cap',
        text: name + ' เข้าเรียน' + (crs ? ' ' + crs.shortName : '')
      };
    }
    if (actionType === 'buy_item') {
      var it = DATA.ITEMS_MAP && DATA.ITEMS_MAP[payload];
      return {
        icon: (it && it.icon) || 'mall',
        text: name + ' ซื้อ ' + (it ? it.name : 'ไอเทม')
      };
    }
    if (actionType === 'buy_clothes') {
      return {
        icon: 'suit',
        text: name + ' ซื้อเสื้อผ้าชุดใหม่'
      };
    }
    if (actionType === 'buy_sandals') {
      return {
        icon: 'status_sandals',
        text: name + ' ซื้อรองเท้าแตะคู่ใหม่'
      };
    }
    if (actionType === 'buy_food') {
      var fd = (DATA.FOOD_ACTIONS || []).find(function (f) { return f.id === payload; });
      return {
        icon: 'noodle',
        text: name + ' ซื้อ' + (fd ? fd.name : 'อาหารที่ตลาด')
      };
    }
    if (actionType === 'buy_consumable') {
      var cs = DATA.CONSUMABLES_MAP && DATA.CONSUMABLES_MAP[payload];
      return {
        icon: 'backpack',
        text: name + ' ซื้อ ' + (cs ? cs.name : 'ของใช้พกพา')
      };
    }
    if (actionType === 'buy_mystery_card') {
      return {
        icon: 'gift',
        text: name + ' เปิดซองสุ่มการ์ดปริศนา'
      };
    }
    if (actionType === 'buy_action_card') {
      var ac = DATA.ACTION_CARDS_MAP && DATA.ACTION_CARDS_MAP[payload];
      return {
        icon: 'card',
        text: name + ' ซื้อการ์ด' + (ac ? ' ' + ac.name : '')
      };
    }
    if (actionType === 'buy_pet') {
      var pt = DATA.PETS_MAP && DATA.PETS_MAP[payload];
      return {
        icon: (pt && pt.icon) || 'pet_cat',
        text: name + ' รับเลี้ยง ' + (pt ? pt.name : 'สัตว์เลี้ยง')
      };
    }
    if (actionType === 'buy_pet_food') {
      return { icon: 'pet_cat', text: name + ' ซื้ออาหารสัตว์เลี้ยง' };
    }
    if (actionType === 'mookata') {
      var mk = (DATA.MOOKATA_ACTIONS || []).find(function (m) { return m.id === payload; });
      return {
        icon: 'mookata',
        text: name + ' กิน' + (mk ? mk.name : 'หมูกระทะ')
      };
    }
    if (actionType === 'leisure') {
      var ls = (DATA.LEISURE_ACTIONS || []).find(function (l) { return l.id === payload; });
      return {
        icon: 'happy',
        text: name + ' ' + (ls ? ls.name : 'เดินเล่นคลายเครียด')
      };
    }
    if (actionType === 'bank_deposit' || actionType === 'atm_deposit') {
      return {
        icon: 'bank',
        text: name + ' ฝากเงินที่ธนาคาร'
      };
    }
    if (actionType === 'bank_withdraw') {
      return {
        icon: 'atm',
        text: name + ' ถอนเงินจากธนาคาร'
      };
    }
    if (actionType === 'buy_lottery') {
      return {
        icon: 'lottery',
        text: name + ' เสี่ยงโชคซื้อสลากหน้าธนาคาร'
      };
    }
    if (actionType === 'buy_lottery_ticket') {
      return {
        icon: 'lottery',
        text: name + ' ซื้อหวยเลขเด็ด 1 ใบ!'
      };
    }
    if (actionType === 'dorm_rest') {
      return { icon: 'bed', text: name + ' งีบพักผ่อนที่หอพัก' };
    }
    if (actionType === 'eat_stock' || actionType === 'eat_backpack_food') {
      return { icon: 'lunchbox', text: name + ' กินข้าวกล่องเสบียง' };
    }
    if (actionType === 'use_inhaler') {
      return { icon: 'inhaler', text: name + ' ใช้ยาดมสมุนไพร' };
    }
    if (actionType === 'use_coffee') {
      return { icon: 'coffee_can', text: name + ' ดื่มกาแฟกระป๋อง' };
    }
    if (actionType === 'pay_rent_debt') {
      return { icon: 'key', text: name + ' จ่ายหนี้ค่าเช่าหอพัก' };
    }
    if (actionType === 'use_action_card') {
      var uac = DATA.ACTION_CARDS_MAP && DATA.ACTION_CARDS_MAP[payload];
      return { icon: 'card', text: name + ' ใช้การ์ด ' + (uac ? uac.name : '') };
    }
    return { icon: 'megaphone', text: name + ' ทำกิจกรรมเรียบร้อย' };
  }

  function handleMoveLocation(locId) {
    if (!ensureMyTurn(false)) return;
    if (LifeGrind.UI.setHoveredLocation) LifeGrind.UI.setHoveredLocation(null);

    var locInfo = LifeGrind.DATA.LOCATIONS_MAP[locId];
    if (!locInfo) {
      LifeGrind.Audio.playError();
      LifeGrind.UI.showToast('ไม่พบสถานที่นี้', 'error');
      return;
    }

    var active = LifeGrind.State.getActivePlayer(gameState);
    if (!active) return;
    var prevLoc = active.location;
    if (openModalTimer) clearTimeout(openModalTimer);

    if (locId === prevLoc) {
      var sameStat = LifeGrind.State.getLocationStatus(locId, active.currentMinutes, active.dayOfWeek);
      if (!sameStat.open) {
        LifeGrind.Audio.playError();
        LifeGrind.UI.showToast(locInfo.name + ' ปิดทำการ (เปิด ' + (sameStat.hoursText || '') + ' น.)', 'error', 'lock');
        return;
      }
      LifeGrind.Audio.playClick();
      LifeGrind.UI.openLocationModal(gameState, true);
      return;
    }

    var roadRoute =
      LifeGrind.UI && LifeGrind.UI.findRoadPath
        ? LifeGrind.UI.findRoadPath(prevLoc, locId)
        : [prevLoc, locId];

    if (LifeGrind.Multiplayer && LifeGrind.Multiplayer.getSession().roomCode) {
      LifeGrind.Multiplayer.broadcastMove({
        playerId: active.id,
        fromLoc: prevLoc,
        toLoc: locId,
        route: [prevLoc, locId]
      });
    }

    LifeGrind.UI.animateActorAlongRoad(active, prevLoc, locId, gameState, {
      onComplete: function () {
        if (!gameState || gameState.gameOver) return;
        var beforeSnap = captureActorSnapshot(active);
        var res = LifeGrind.State.moveActor(active, locId, gameState, { route: roadRoute });
        if (!res.ok) {
          LifeGrind.Audio.playError();
          LifeGrind.UI.showToast(res.error, 'error');
          syncAndRender();
          if (res.hitCutoff || res.passedOut || active.currentMinutes >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES || active.energy <= 0) {
            handleEndDay(true, Boolean(res.passedOut || res.hitCutoff || active.energy <= 0), [], false, Boolean(res.hitCutoff || active.currentMinutes >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES));
          }
          return;
        }

        var moveHitCutoff = Boolean(
          res.hitCutoff || active.currentMinutes >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES
        );
        var movePassedOut = Boolean(res.passedOut || moveHitCutoff || active.energy <= 0);

        syncAndRender();
        if (!movePassedOut) {
          pushGameStateToRoom();
        }

        if (LifeGrind.UI.spawnStatDiffPopups) {
          LifeGrind.UI.spawnStatDiffPopups(beforeSnap, captureActorSnapshot(active), [], 'player');
        }

        var toastIcon = LifeGrind.State.hasItem(active, 'motorcycle') ? 'motorcycle' : 'walk';
        LifeGrind.UI.showToast(res.message, 'normal', toastIcon);
        emitActionFeed(active, toastIcon, active.name + ' เดินไปที่ ' + locInfo.name);

        if (active.energy <= 20 && !movePassedOut) {
          LifeGrind.UI.showToast(
            'พลังงานเหลือ ' + active.energy + '%! รีบกลับหอเข้านอนจบเทิร์นก่อนวูบหลับ',
            'error',
            'energy'
          );
        }

        if (movePassedOut) {
          handleEndDay(true, true, res.weeklyNotes, false, moveHitCutoff);
        } else {
          var arrStat = LifeGrind.State.getLocationStatus(locId, active.currentMinutes, active.dayOfWeek);
          if (!arrStat.open) {
            LifeGrind.Audio.playError();
            LifeGrind.UI.showToast(
              locInfo.name + ' ปิดทำการ (เปิด ' + (arrStat.hoursText || '') + ' น.) กดเข้าทำกิจกรรมไม่ได้',
              'error',
              'lock'
            );
          } else {
            openModalTimer = setTimeout(function () {
              if (!gameState || gameState.gameOver) return;
              LifeGrind.UI.openLocationModal(gameState, true);
            }, 150);
          }
        }
      }
    });
  }

  function handleActionClick(actionType, payload) {
    if (!ensureMyTurn(false)) return;
    var active = LifeGrind.State.getActivePlayer(gameState);
    if (!active) return;

    if (actionType === 'dorm_sleep') {
      handleEndDay(true, false, [], false);
      return;
    }

    if (actionType === 'open_lottery_picker') {
      LifeGrind.Audio.playClick();
      LifeGrind.UI.renderLotteryPickerModal(gameState, active);
      return;
    }

    var beforeSnap = captureActorSnapshot(active);
    var res = LifeGrind.State.performAction(active, actionType, payload, gameState);
    var curLocId = active.location;

    if (!res.ok) {
      LifeGrind.Audio.playError();
      LifeGrind.UI.setNpcSpeech(curLocId, 'error', res.error);
      syncAndRender();
      LifeGrind.UI.showToast(res.error, 'error');
      if (res.hitCutoff || res.passedOut || active.currentMinutes >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES || active.energy <= 0) {
        handleEndDay(
          true,
          Boolean(res.passedOut || res.hitCutoff || active.energy <= 0),
          [],
          false,
          Boolean(res.hitCutoff || active.currentMinutes >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES)
        );
      }
      return;
    }

    var snd = getSound();
    if (res.hospitalized || res.passedOut) {
      if (snd) snd.playError();
    } else if (res.leveledUp || res.questCompleted || actionType === 'apply_job') {
      if (snd) snd.playSuccess();
    } else if (
      actionType === 'work' ||
      actionType === 'work_parttime' ||
      actionType === 'buy_item' ||
      actionType === 'buy_clothes' ||
      actionType === 'buy_sandals' ||
      actionType === 'buy_food' ||
      actionType === 'buy_consumable' ||
      actionType === 'buy_action_card' ||
      actionType === 'buy_mystery_card' ||
      actionType === 'buy_pet' ||
      actionType === 'buy_pet_food' ||
      actionType === 'mookata' ||
      actionType === 'leisure' ||
      actionType === 'bank_deposit' ||
      actionType === 'atm_deposit' ||
      actionType === 'bank_withdraw' ||
      actionType === 'pay_rent_debt' ||
      actionType === 'buy_lottery_ticket'
    ) {
      if (snd) snd.playCash();
    } else {
      playOutcomeSound(res.sound);
    }
    var actHitCutoff = Boolean(
      res.hitCutoff || active.currentMinutes >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES
    );
    var actPassedOut = Boolean(res.passedOut || actHitCutoff || active.energy <= 0);

    LifeGrind.UI.setNpcSpeech(curLocId, 'success', res.message);
    syncAndRender();
    if (!res.hospitalized && !actPassedOut) {
      pushGameStateToRoom();
    }
    var actFeedSpec = buildActionFeedSpec(active, actionType, payload, res);
    emitActionFeed(active, actFeedSpec.icon, actFeedSpec.text);
    if (res.statusChanges) emitStatusChangeFeeds(active, res.statusChanges);

    var extraPopups = [];
    if (res.garnished > 0) {
      extraPopups.push({
        text: '-฿' + res.garnished.toLocaleString('en-US') + ' หักค่าเช่าค้าง',
        tone: 'debt',
        anchor: 'modal'
      });
    }
    if (res.expGain > 0) {
      extraPopups.push({
        text: '+' + res.expGain + '% EXP งาน',
        tone: 'xp',
        anchor: 'modal'
      });
    }
    if (LifeGrind.UI.spawnStatDiffPopups) {
      LifeGrind.UI.spawnStatDiffPopups(beforeSnap, captureActorSnapshot(active), extraPopups, 'modal');
    }
    LifeGrind.UI.showToast(
      res.message,
      res.hospitalized || res.latePenalty ? 'error' : 'success',
      res.hospitalized ? 'hospital' : res.latePenalty ? 'warn' : undefined
    );

    if (res.leveledUp && !res.hospitalized) {
      LifeGrind.UI.showToast(
        'LEVEL UP! ก้าวหน้า Lv.' + (1 + active.jobPromoCount) + ' ค่าจ้างเพิ่มถาวร +15%!',
        'success',
        'star_xp'
      );
    }

    if (res.questCompleted) {
      LifeGrind.UI.flashQuestComplete();
      var q = res.questCompleted;
      var qRew = q.reward || {};
      var qBonusParts = [];
      if (qRew.cash) qBonusParts.push('+฿' + qRew.cash.toLocaleString('en-US'));
      if (qRew.happiness) qBonusParts.push('สุข +' + qRew.happiness + '%');
      if (qRew.health) qBonusParts.push('สุขภาพ +' + qRew.health + '%');
      if (qRew.career) qBonusParts.push('งาน +' + qRew.career + '%');
      LifeGrind.UI.showToast(
        'เควสต์สำเร็จ: "' + q.title + '" (' + (qBonusParts.join(' ') || 'รับรางวัลแล้ว') + ')',
        'success',
        q.icon || 'quest'
      );
    }

    if (res.hospitalized || actPassedOut) {
      handleEndDay(
        true,
        Boolean(actPassedOut),
        res.weeklyNotes,
        Boolean(res.hospitalized),
        actHitCutoff
      );
      return;
    }

    if (checkAndShowGameOver()) return;

    if (active.energy <= 20) {
      LifeGrind.UI.showToast(
        'เริ่มง่วงจัดแล้ว (พลังงาน ' + active.energy + '%)! รีบกลับหอเข้านอนจบเทิร์นนะ',
        'error',
        'energy'
      );
    }
  }

  function findGridItemByKey(key) {
    var active = LifeGrind.State.getActivePlayer(gameState);
    if (!active) return null;
    var tabs = LifeGrind.UI.getLocationTabsAndItems(gameState, active.location);
    for (var i = 0; i < tabs.length; i++) {
      for (var j = 0; j < tabs[i].items.length; j++) {
        if (tabs[i].items[j].key === key) return tabs[i].items[j];
      }
    }
    return null;
  }

  function handleRoomUpdate(room) {
    if (!room || !LifeGrind.Multiplayer) return;
    viewerState.myPlayerId = LifeGrind.Multiplayer.getMyPlayerId();

    if (room.status === 'waiting') {
      LifeGrind.UI.openModal('modal-lobby');
      LifeGrind.UI.renderWaitingRoom(room, viewerState.myPlayerId);
      return;
    }

    if ((room.status === 'playing' || room.status === 'finished') && room.gameState) {
      var incomingVer = room.gameState.stateVersion || room.stateVersion || 1;
      if (!gameState || !gameState.started || incomingVer > viewerState.lastSeenStateVersion) {
        var cloned = JSON.parse(JSON.stringify(room.gameState));
        gameState = LifeGrind.State.hydrateGameState(cloned);
        gameState.started = true;
        if (room.currentTime) {
          gameState.syncedClock = room.currentTime;
        }
        viewerState.lastSeenStateVersion = incomingVer;
        viewerState.turnTransitioning = false;

        LifeGrind.UI.closeModal('modal-lobby');
        LifeGrind.UI.closeModal('modal-summary');
        LifeGrind.UI.closeModal('modal-turn-handoff');
        if (LifeGrind.MapCamera && typeof LifeGrind.MapCamera.relayout === 'function') {
          LifeGrind.MapCamera.relayout();
        }

        var active = LifeGrind.State.getActivePlayer(gameState);
        if (!viewerState.lastHumanViewerId) {
          viewerState.lastHumanViewerId = viewerState.myPlayerId || (active && active.id);
        }
        if (active && (active.id === viewerState.myPlayerId || (room.mode === 'local' && active.isLocalControlled))) {
          viewerState.lastHumanViewerId = active.id;
        }
        var prevMyTurn = viewerState.wasMyTurn;
        var ctxNow = getViewerContext();
        var nowMyTurn = ctxNow.isMyTurn;
        viewerState.wasMyTurn = nowMyTurn;

        if (!nowMyTurn) {
          LifeGrind.UI.closeLocationModal();
        }
        if (!ctxNow.pendingLifeTwist) {
          LifeGrind.UI.closeModal('modal-life-twist');
        }

        syncAndRender();

        if (!prevMyTurn && nowMyTurn && !gameState.gameOver) {
          var sndRemoteTurn = getSound();
          if (sndRemoteTurn && sndRemoteTurn.playTurnAlert) sndRemoteTurn.playTurnAlert();
          if (active) notifyTurnCardDraw(active);
        }

        if (gameState.gameOver) {
          LifeGrind.UI.renderGameOverModal(gameState);
        } else if (active && active.isAI && LifeGrind.Multiplayer.isHost() && !viewerState.botRunning) {
          botTurnTimer = setTimeout(function () {
            executeBotTurn(active);
          }, 260);
        } else {
          maybeOpenLifeTwistModal();
        }
      }
    }
  }

  function handleRemoteMove(mv) {
    if (!gameState || !gameState.started || gameState.gameOver || !mv) return;
    var actor =
      LifeGrind.State.getPlayerById(gameState, mv.playerId) ||
      LifeGrind.State.getActivePlayer(gameState);
    if (!actor) return;
    LifeGrind.UI.animateActorRoute(actor, mv.route || [mv.fromLoc, mv.toLoc], gameState, {
      onComplete: function () {
        syncAndRender();
      }
    });
  }

  function handleIncomingCardEvent(ev) {
    if (!ev) return;
    if (LifeGrind.UI && LifeGrind.UI.showCardSplash) {
      LifeGrind.UI.showCardSplash(ev);
    }
    var snd = getSound();
    if (snd && ev.senderId && ev.senderId !== viewerState.myPlayerId) {
      if (ev.outcome === 'blocked' || ev.outcome === 'buff') {
        if (snd.playSuccess) snd.playSuccess();
      } else if (ev.outcome === 'reflected' || ev.outcome === 'hit') {
        if (snd.playError) snd.playError();
      } else if (ev.category === 'global') {
        if (snd.playAlert) snd.playAlert();
      }
    }
  }

  function executePlayCard(cardIdx, targetPlayerId) {
    if (!ensureMyTurn(false)) return;
    var active = LifeGrind.State.getActivePlayer(gameState);
    if (!active) return;
    var beforeSnap = captureActorSnapshot(active);
    var res = LifeGrind.State.playMultiplayerCard(gameState, active, cardIdx, targetPlayerId);
    if (!res || !res.ok) {
      LifeGrind.Audio.playError();
      LifeGrind.UI.showToast((res && res.error) || 'ใช้การ์ดไม่สำเร็จ', 'error');
      return;
    }

    playOutcomeSound(res.sound === 'cash' ? 'cash' : res.sound === 'error' ? 'error' : 'success');
    LifeGrind.UI.closeModal('modal-card-target');
    LifeGrind.UI.closeModal('modal-cards');
    syncAndRender();
    pushGameStateToRoom();

    if (LifeGrind.Multiplayer && LifeGrind.Multiplayer.broadcastCardEvent && res.cardEvent) {
      LifeGrind.Multiplayer.broadcastCardEvent(res.cardEvent);
    } else if (res.cardEvent) {
      LifeGrind.UI.showCardSplash(res.cardEvent);
    }

    if (res.cardEvent && res.cardEvent.title) {
      emitActionFeed(active, res.cardEvent.icon || 'card', res.cardEvent.title);
    }
    if (res.statusChanges && res.statusChanges.length) {
      emitStatusChangeFeeds(active, res.statusChanges);
    }

    if (LifeGrind.UI.spawnStatDiffPopups) {
      LifeGrind.UI.spawnStatDiffPopups(beforeSnap, captureActorSnapshot(active), [], 'hud');
    }

    if (res.spyTargetId) {
      var spyTarget = LifeGrind.State.getPlayerById(gameState, res.spyTargetId);
      if (spyTarget && LifeGrind.UI.showSpyPeekModal) {
        LifeGrind.UI.showSpyPeekModal(gameState, spyTarget);
      }
    }

    checkAndShowGameOver();
  }

  function handleFeedUpdate(feedList) {
    if (LifeGrind.UI && LifeGrind.UI.renderLiveActionFeed) {
      LifeGrind.UI.renderLiveActionFeed(feedList);
    }
  }

  function handleTimeUpdate(clockData) {
    if (!gameState || !gameState.started || !clockData) return;
    gameState.syncedClock = clockData;
    var effectiveMins =
      typeof clockData.rawMinutes === 'number'
        ? clockData.rawMinutes
        : clockData.timeMinutes;
    if (typeof effectiveMins === 'number') {
      gameState.currentMinutes = effectiveMins;
    }
    if (typeof clockData.dayOfWeek === 'number') {
      gameState.dayOfWeek = clockData.dayOfWeek;
    }
    if (typeof clockData.week === 'number') {
      gameState.week = clockData.week;
    }
    if (clockData.activePlayerId) {
      var actPl = LifeGrind.State.getPlayerById(gameState, clockData.activePlayerId);
      if (actPl) {
        if (typeof effectiveMins === 'number') actPl.currentMinutes = effectiveMins;
        if (typeof clockData.dayOfWeek === 'number') actPl.dayOfWeek = clockData.dayOfWeek;
        if (typeof clockData.week === 'number') actPl.week = clockData.week;
      }
    }
    syncAndRender();
  }

  function handleIncomingRoundEvent(ev) {
    if (!ev) return;
    var snd = getSound();
    if (snd) {
      if (ev.sound === 'alert' && snd.playAlert) snd.playAlert();
      else if (snd.playVictory) snd.playVictory();
    }
    if (LifeGrind.UI && LifeGrind.UI.showRoundEventModal) {
      LifeGrind.UI.showRoundEventModal(ev);
    }
  }

  function handleIncomingLotteryResult(lotRes) {
    if (!lotRes) return;
    var snd = getSound();
    var ctx = getViewerContext();
    var myId = ctx.viewerPlayerId;
    var myRow =
      Array.isArray(lotRes.results) && myId
        ? lotRes.results.find(function (r) {
            return r && r.playerId === myId;
          })
        : null;
    if (snd) {
      if (myRow && (myRow.status === 'exact' || myRow.status === 'reverse')) {
        if (snd.playVictory) snd.playVictory();
      } else if (myRow && myRow.status === 'miss') {
        if (snd.playError) snd.playError();
      } else if (lotRes.hasAnyWinner) {
        if (snd.playSuccess) snd.playSuccess();
      } else if (snd.playAlert) {
        snd.playAlert();
      }
    }
    if (LifeGrind.UI && LifeGrind.UI.showLotteryResultModal) {
      LifeGrind.UI.showLotteryResultModal(lotRes);
    }
  }

  function bindMultiplayer() {
    if (!LifeGrind.Multiplayer) return;
    LifeGrind.Multiplayer.subscribe(
      handleRoomUpdate,
      handleRemoteMove,
      handleIncomingCardEvent,
      handleFeedUpdate,
      handleTimeUpdate,
      handleIncomingRoundEvent,
      handleIncomingLotteryResult
    );
  }

  function handleCreateRoomClick(forceLocal) {
    if (!LifeGrind.Multiplayer) return;
    LifeGrind.Audio.playSuccess();
    var draft = ensureLobbyDraft();
    LifeGrind.Multiplayer.createRoom(buildProfileFromDraft(), {
      forceLocal: Boolean(forceLocal),
      settings: {
        winMode: draft.winMode || 'classic_4goals',
        goalTargets: draft.goalTargets
      }
    })
      .then(function (res) {
        if (!res || !res.ok) {
          LifeGrind.Audio.playError();
          LifeGrind.UI.showToast((res && res.error) || 'สร้างห้องไม่สำเร็จ', 'error');
          return;
        }
        viewerState.myPlayerId = res.session.myPlayerId;
        viewerState.lastHumanViewerId = res.session.myPlayerId;
        viewerState.lastSeenStateVersion = 0;
        LifeGrind.UI.showToast('สร้างห้อง #' + res.room.code + ' สำเร็จ!', 'success', 'npc');
      })
      .catch(function (err) {
        LifeGrind.Audio.playError();
        LifeGrind.UI.showToast('เชื่อมต่อห้องล้มเหลว: ' + (err && err.message ? err.message : 'ไม่ทราบสาเหตุ'), 'error');
      });
  }

  function handleJoinRoomClick() {
    if (!LifeGrind.Multiplayer) return;
    var inputEl = document.getElementById('lobby-room-code-input');
    var code = inputEl ? inputEl.value : '';
    LifeGrind.Audio.playClick();
    LifeGrind.Multiplayer.joinRoom(code, buildProfileFromDraft())
      .then(function (res) {
        if (!res || !res.ok) {
          LifeGrind.Audio.playError();
          LifeGrind.UI.showToast((res && res.error) || 'เข้าห้องไม่สำเร็จ', 'error');
          return;
        }
        LifeGrind.Audio.playSuccess();
        viewerState.myPlayerId = res.session.myPlayerId;
        viewerState.lastHumanViewerId = res.session.myPlayerId;
        viewerState.lastSeenStateVersion = 0;
        LifeGrind.UI.showToast('เข้าร่วมห้อง #' + res.room.code + ' แล้ว!', 'success', 'npc');
      })
      .catch(function (err) {
        LifeGrind.Audio.playError();
        LifeGrind.UI.showToast('เข้าห้องล้มเหลว: ' + (err && err.message ? err.message : ''), 'error');
      });
  }

  function handleStartMatchClick() {
    var Mp = LifeGrind.Multiplayer;
    if (!Mp) return;
    var room = Mp.getRoom();
    if (!room || !Mp.isHost()) return;
    if (!room.lobbyPlayers || room.lobbyPlayers.length < 2) {
      LifeGrind.Audio.playError();
      LifeGrind.UI.showToast('ต้องมีผู้เล่นอย่างน้อย 2 คนในห้อง!', 'error');
      return;
    }

    if (openModalTimer) clearTimeout(openModalTimer);
    if (botTurnTimer) clearTimeout(botTurnTimer);
    if (LifeGrind.UI.cancelAnimations) LifeGrind.UI.cancelAnimations();

    viewerState.botRunning = false;
    viewerState.awaitingHandoff = false;
    viewerState.turnTransitioning = false;
    viewerState.lastSeenStateVersion = 0;
    if (LifeGrind.UI.resetLiveActionFeed) LifeGrind.UI.resetLiveActionFeed();

    var gs = LifeGrind.State.createInitialGameState({
      players: room.lobbyPlayers,
      winMode: (room.settings && room.settings.winMode) || 'classic_4goals',
      goalTargets: (room.settings && room.settings.goalTargets) || ensureLobbyDraft().goalTargets
    });
    gs.started = true;
    LifeGrind.Audio.playSuccess();
    Mp.startGame(gs).then(function (res) {
      if (!res || !res.ok) {
        LifeGrind.Audio.playError();
        LifeGrind.UI.showToast((res && res.error) || 'เริ่มเกมไม่สำเร็จ', 'error');
        return;
      }
      var firstPlayer = LifeGrind.State.getActivePlayer(gs);
      LifeGrind.UI.showToast(
        'เริ่มเกม ' + gs.players.length + ' คน! เทิร์นแรก: "' + (firstPlayer ? firstPlayer.name : '') + '"',
        'success',
        'sunrise'
      );
    });
  }

  function bindEvents() {
    var nameInput = document.getElementById('lobby-name-input');
    if (nameInput) {
      nameInput.addEventListener('input', function () {
        ensureLobbyDraft().playerName = this.value;
        LifeGrind.UI.renderLobby(lobbyDraft);
      });
    }

    var randomBtn = document.getElementById('btn-lobby-random');
    if (randomBtn) {
      randomBtn.addEventListener('click', function () {
        LifeGrind.Audio.playClick();
        if (LifeGrind.Avatar) {
          ensureLobbyDraft().appearance = LifeGrind.Avatar.randomizeAppearance();
          LifeGrind.UI.renderLobby(lobbyDraft);
        }
      });
    }

    var createRoomBtn = document.getElementById('btn-create-room');
    if (createRoomBtn) {
      createRoomBtn.addEventListener('click', function () {
        handleCreateRoomClick(false);
      });
    }

    var createLocalBtn = document.getElementById('btn-create-local-room');
    if (createLocalBtn) {
      createLocalBtn.addEventListener('click', function () {
        handleCreateRoomClick(true);
      });
    }

    var joinRoomBtn = document.getElementById('btn-join-room');
    if (joinRoomBtn) {
      joinRoomBtn.addEventListener('click', handleJoinRoomClick);
    }

    var roomCodeInput = document.getElementById('lobby-room-code-input');
    if (roomCodeInput) {
      roomCodeInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') handleJoinRoomClick();
      });
    }

    var copyCodeBtn = document.getElementById('btn-copy-room-code');
    if (copyCodeBtn) {
      copyCodeBtn.addEventListener('click', function () {
        var room = LifeGrind.Multiplayer && LifeGrind.Multiplayer.getRoom();
        var code = room ? room.code : '';
        if (!code) return;
        LifeGrind.Audio.playClick();
        if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(function () {});
        }
        LifeGrind.UI.showToast('คัดลอกรหัสห้อง #' + code + ' แล้ว!', 'success', 'sparkle');
      });
    }

    var leaveRoomBtn = document.getElementById('btn-leave-room');
    if (leaveRoomBtn) {
      leaveRoomBtn.addEventListener('click', function () {
        LifeGrind.Audio.playClick();
        openLobby();
      });
    }

    var addBotBtn = document.getElementById('btn-add-bot');
    if (addBotBtn) {
      addBotBtn.addEventListener('click', function () {
        if (!LifeGrind.Multiplayer) return;
        LifeGrind.Audio.playClick();
        LifeGrind.Multiplayer.addBotToRoom().then(function (res) {
          if (!res || !res.ok) {
            LifeGrind.Audio.playError();
            LifeGrind.UI.showToast((res && res.error) || 'เพิ่มบอทไม่ได้', 'error');
          } else {
            LifeGrind.UI.showToast('เพิ่ม "' + res.added.name + '" เข้าห้องแล้ว!', 'success');
          }
        });
      });
    }

    var addLocalPlayerBtn = document.getElementById('btn-add-local-player');
    if (addLocalPlayerBtn) {
      addLocalPlayerBtn.addEventListener('click', function () {
        if (!LifeGrind.Multiplayer) return;
        LifeGrind.Audio.playClick();
        LifeGrind.Multiplayer.addLocalPlayerToRoom().then(function (res) {
          if (!res || !res.ok) {
            LifeGrind.Audio.playError();
            LifeGrind.UI.showToast((res && res.error) || 'เพิ่มผู้เล่นไม่ได้', 'error');
          } else {
            LifeGrind.UI.showToast('เพิ่ม "' + res.added.name + '" เข้าห้องแล้ว!', 'success');
          }
        });
      });
    }

    var startMatchBtn = document.getElementById('btn-start-match');
    if (startMatchBtn) {
      startMatchBtn.addEventListener('click', handleStartMatchClick);
    }

    var playAgainBtn = document.getElementById('btn-play-again');
    if (playAgainBtn) {
      playAgainBtn.addEventListener('click', function () {
        var room = LifeGrind.Multiplayer && LifeGrind.Multiplayer.getRoom();
        if (room && LifeGrind.Multiplayer.isHost()) {
          LifeGrind.UI.closeModal('modal-gameover');
          handleStartMatchClick();
        } else {
          openLobby();
        }
      });
    }

    var backLobbyBtn = document.getElementById('btn-back-lobby');
    if (backLobbyBtn) {
      backLobbyBtn.addEventListener('click', function () {
        LifeGrind.Audio.playClick();
        openLobby();
      });
    }

    document.getElementById('btn-reset-game').addEventListener('click', function () {
      LifeGrind.Audio.playClick();
      openLobby();
    });

    document.getElementById('btn-open-current-loc').addEventListener('click', function () {
      if (!ensureMyTurn(false)) return;
      var activeCur = LifeGrind.State.getActivePlayer(gameState);
      if (!activeCur) return;
      var curLocInfo = LifeGrind.DATA.LOCATIONS_MAP[activeCur.location];
      var curStat = LifeGrind.State.getLocationStatus(
        activeCur.location,
        activeCur.currentMinutes,
        activeCur.dayOfWeek
      );
      if (!curStat.open) {
        LifeGrind.Audio.playError();
        LifeGrind.UI.showToast(
          (curLocInfo ? curLocInfo.name : 'สถานที่นี้') + ' ปิดทำการ (เปิด ' + (curStat.hoursText || '') + ' น.)',
          'error',
          'lock'
        );
        return;
      }
      LifeGrind.Audio.playClick();
      LifeGrind.UI.openLocationModal(gameState, true);
    });

    document.getElementById('btn-close-location').addEventListener('click', function () {
      LifeGrind.Audio.playClick();
      LifeGrind.UI.closeLocationModal();
    });

    var handoffReadyBtn = document.getElementById('btn-handoff-ready');
    if (handoffReadyBtn) {
      handoffReadyBtn.addEventListener('click', function () {
        var active = LifeGrind.State.getActivePlayer(gameState);
        viewerState.awaitingHandoff = false;
        viewerState.wasMyTurn = true;
        if (active) viewerState.lastHumanViewerId = active.id;
        var sndHandoff = getSound();
        if (sndHandoff && sndHandoff.playTurnAlert) sndHandoff.playTurnAlert();
        LifeGrind.UI.closeModal('modal-turn-handoff');
        if (LifeGrind.Multiplayer && LifeGrind.Multiplayer.syncRoomTime) {
          LifeGrind.Multiplayer.syncRoomTime(gameState);
        }
        syncAndRender();
        if (active) {
          LifeGrind.UI.showToast('เริ่มเทิร์นของ "' + active.name + '"!', 'success', 'sunrise');
          notifyTurnCardDraw(active);
          var openedTwistHandoff = maybeOpenLifeTwistModal();
          if (!openedTwistHandoff) {
            maybeDrawMorningEvent(active);
          }
        }
      });
    }

    var flipTwistBtn = document.getElementById('btn-flip-life-twist');
    if (flipTwistBtn) {
      flipTwistBtn.addEventListener('click', function () {
        if (!gameState || !gameState.started || gameState.gameOver || flipTwistBtn.disabled) return;
        var active = LifeGrind.State.getActivePlayer(gameState);
        if (!active || !LifeGrind.State.hasPendingLifeTwistFor(gameState, active.id)) return;

        flipTwistBtn.disabled = true;
        var beforeSnap = captureActorSnapshot(active);
        var res = LifeGrind.State.applyLifeTwistCard(gameState, active);
        if (!res || !res.ok) {
          flipTwistBtn.disabled = false;
          return;
        }

        var sndTwist = getSound();
        if (sndTwist) {
          if (res.isLucky) sndTwist.playSuccess();
          else sndTwist.playError();
        }

        LifeGrind.UI.revealLifeTwistModal(res);
        emitActionFeed(active, res.card.icon, res.feedText);
        if (res.statusChanges) emitStatusChangeFeeds(active, res.statusChanges);
        LifeGrind.UI.showToast(res.feedText, res.isLucky ? 'success' : 'error', res.card.icon);

        syncAndRender();
        pushGameStateToRoom();

        if (LifeGrind.UI.spawnStatDiffPopups) {
          LifeGrind.UI.spawnStatDiffPopups(beforeSnap, captureActorSnapshot(active), [], 'hud');
        }
        checkAndShowGameOver();
      });
    }

    var acceptTwistBtn = document.getElementById('btn-accept-life-twist');
    if (acceptTwistBtn) {
      acceptTwistBtn.addEventListener('click', function () {
        LifeGrind.Audio.playClick();
        LifeGrind.UI.closeModal('modal-life-twist');
        syncAndRender();
      });
    }

    var lottoRandBtn = document.getElementById('btn-lottery-random');
    if (lottoRandBtn) {
      lottoRandBtn.addEventListener('click', function () {
        LifeGrind.Audio.playClick();
        var inputEl = document.getElementById('lottery-number-input');
        if (inputEl && LifeGrind.State.randomLotteryNumber) {
          inputEl.value = LifeGrind.State.randomLotteryNumber();
        }
      });
    }

    var lottoBuyBtn = document.getElementById('btn-lottery-buy-confirm');
    if (lottoBuyBtn) {
      lottoBuyBtn.addEventListener('click', function () {
        if (lottoBuyBtn.disabled || !ensureMyTurn(false)) return;
        var activeLotto = LifeGrind.State.getActivePlayer(gameState);
        if (!activeLotto) return;
        lottoBuyBtn.disabled = true;
        var inputEl = document.getElementById('lottery-number-input');
        var pickedRaw = inputEl ? inputEl.value : '';
        var beforeLotto = captureActorSnapshot(activeLotto);
        var lottoRes = LifeGrind.State.performAction(
          activeLotto,
          'buy_lottery_ticket',
          pickedRaw,
          gameState
        );
        if (!lottoRes.ok) {
          lottoBuyBtn.disabled = false;
          LifeGrind.Audio.playError();
          LifeGrind.UI.showToast(lottoRes.error, 'error');
          if (
            lottoRes.hitCutoff ||
            lottoRes.passedOut ||
            activeLotto.currentMinutes >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES ||
            activeLotto.energy <= 0
          ) {
            LifeGrind.UI.closeModal('modal-lottery-picker');
            handleEndDay(
              true,
              Boolean(lottoRes.passedOut || lottoRes.hitCutoff || activeLotto.energy <= 0),
              [],
              false,
              Boolean(
                lottoRes.hitCutoff ||
                  activeLotto.currentMinutes >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES
              )
            );
          }
          return;
        }

        LifeGrind.Audio.playCash();
        LifeGrind.UI.showToast(lottoRes.message, 'success', 'lottery');
        emitActionFeed(activeLotto, 'lottery', activeLotto.name + ' ซื้อหวยเลขเด็ด 1 ใบ!');
        if (LifeGrind.UI.spawnStatDiffPopups) {
          LifeGrind.UI.spawnStatDiffPopups(beforeLotto, captureActorSnapshot(activeLotto), [], 'modal');
        }
        var hitCut = Boolean(
          lottoRes.hitCutoff ||
            activeLotto.currentMinutes >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES
        );
        var lottoPassedOut = Boolean(hitCut || lottoRes.passedOut || activeLotto.energy <= 0);
        syncAndRender();
        if (!lottoPassedOut) {
          pushGameStateToRoom();
        }

        if (lottoPassedOut) {
          lottoBuyBtn.disabled = false;
          LifeGrind.UI.closeModal('modal-lottery-picker');
          handleEndDay(true, Boolean(lottoRes.passedOut || hitCut), lottoRes.weeklyNotes, false, hitCut);
          return;
        }

        if (
          (activeLotto.lotteryTickets || []).length >=
          (LifeGrind.State.CONSTANTS.LOTTERY_MAX_TICKETS_PER_DRAW || 3)
        ) {
          lottoBuyBtn.disabled = false;
          LifeGrind.UI.closeModal('modal-lottery-picker');
        } else {
          if (inputEl && LifeGrind.State.randomLotteryNumber) {
            inputEl.value = LifeGrind.State.randomLotteryNumber();
          }
          LifeGrind.UI.renderLotteryPickerModal(gameState, activeLotto);
          lottoBuyBtn.disabled = false;
        }
        checkAndShowGameOver();
      });
    }

    var endDayBtn = document.getElementById('btn-end-day');
    if (endDayBtn) {
      endDayBtn.addEventListener('click', function () {
        handleEndDay(false, false, [], false);
      });
    }

    var nextWeekBtn = document.getElementById('btn-next-week');
    if (nextWeekBtn) {
      nextWeekBtn.addEventListener('click', function () {
        LifeGrind.Audio.playClick();
        LifeGrind.UI.closeModal('modal-summary');
      });
    }

    document.getElementById('btn-goals').addEventListener('click', function () {
      LifeGrind.Audio.playClick();
      var ctx = getViewerContext();
      var vp = LifeGrind.State.getPlayerById(gameState, ctx.viewerPlayerId);
      LifeGrind.UI.renderGoalsModal(gameState, vp);
    });

    var toggleNbBtn = document.getElementById('btn-toggle-notebook');
    if (toggleNbBtn) {
      toggleNbBtn.addEventListener('click', function () {
        if (!gameState) return;
        LifeGrind.Audio.playClick();
        LifeGrind.UI.toggleNotebookView(gameState, getViewerContext());
        syncAndRender();
      });
    }

    document.getElementById('btn-help').addEventListener('click', function () {
      LifeGrind.Audio.playClick();
      LifeGrind.UI.openModal('modal-help');
    });

    var backpackBtn = document.getElementById('btn-backpack');
    if (backpackBtn) {
      backpackBtn.addEventListener('click', function () {
        if (!ensureMyTurn(false)) return;
        LifeGrind.Audio.playClick();
        var vp = LifeGrind.State.getPlayerById(gameState, getViewerContext().viewerPlayerId);
        LifeGrind.UI.renderBackpackModal(gameState, vp);
      });
    }

    var cardsBtn = document.getElementById('btn-cards');
    if (cardsBtn) {
      cardsBtn.addEventListener('click', function () {
        if (!gameState || !gameState.started || gameState.gameOver || viewerState.awaitingHandoff || viewerState.turnTransitioning) return;
        var ctx = getViewerContext();
        if (ctx.pendingLifeTwist) {
          ensureMyTurn(false);
          return;
        }
        LifeGrind.Audio.playClick();
        var vp = LifeGrind.State.getPlayerById(gameState, ctx.viewerPlayerId);
        LifeGrind.UI.renderCardsModal(
          gameState,
          vp,
          ctx.isMyTurn && !viewerState.awaitingHandoff && !viewerState.turnTransitioning && !ctx.pendingLifeTwist
        );
      });
    }

    var savingsBtn = document.getElementById('btn-savings');
    if (savingsBtn) {
      savingsBtn.addEventListener('click', function () {
        if (!gameState || !gameState.started) return;
        var ctx = getViewerContext();
        var vp = LifeGrind.State.getPlayerById(gameState, ctx.viewerPlayerId);
        if (
          vp &&
          ((vp.cardEffects && vp.cardEffects.blockSavingsSpyThisTurn) ||
            LifeGrind.State.hasStatus(vp, 'no_internet'))
        ) {
          LifeGrind.Audio.playError();
          LifeGrind.UI.showToast(
            'เน็ตลดสปีด / เน็ตหมด! กดส่องเงินเก็บเพื่อนไม่ได้ในเทิร์นนี้',
            'error',
            'status_phone'
          );
          return;
        }
        LifeGrind.Audio.playClick();
        LifeGrind.UI.renderSavingsModal(gameState, ctx.viewerPlayerId, true);
      });
    }

    var toggleFeedBtn = document.getElementById('btn-toggle-feed');
    if (toggleFeedBtn) {
      toggleFeedBtn.addEventListener('click', function () {
        LifeGrind.Audio.playClick();
        LifeGrind.UI.toggleLiveActionFeed();
      });
    }

    var goalSliders = document.querySelectorAll('[data-goal-slider]');
    for (var gsIdx = 0; gsIdx < goalSliders.length; gsIdx++) {
      goalSliders[gsIdx].addEventListener('input', function () {
        var key = this.getAttribute('data-goal-slider');
        var val = Number(this.value) || 80;
        var d = ensureLobbyDraft();
        d.goalTargets = d.goalTargets || { wealth: 80, career: 80, education: 80, happiness: 80 };
        d.goalTargets[key] = val;
        if (LifeGrind.Multiplayer && LifeGrind.Multiplayer.isHost() && LifeGrind.Multiplayer.getRoom()) {
          var nextTargets = Object.assign({}, (LifeGrind.Multiplayer.getRoom().settings && LifeGrind.Multiplayer.getRoom().settings.goalTargets) || d.goalTargets);
          nextTargets[key] = val;
          LifeGrind.Multiplayer.updateRoomSettings({ goalTargets: nextTargets });
        }
      });
    }

    var mapNodesEl = document.getElementById('map-nodes');
    if (mapNodesEl) {
      mapNodesEl.addEventListener('mouseleave', function () {
        if (LifeGrind.UI.setHoveredLocation) LifeGrind.UI.setHoveredLocation(null);
      });
    }

    var gridEl = document.getElementById('location-grid');
    gridEl.addEventListener('mouseover', function (e) {
      var tile = e.target.closest('[data-grid-key]');
      if (!tile || !gameState) return;
      var key = tile.getAttribute('data-grid-key');
      if (LifeGrind.UI.getUIState().selectedItemKey !== key) {
        LifeGrind.UI.selectLocationItem(key, gameState);
      }
    });

    gridEl.addEventListener('dblclick', function (e) {
      var tile = e.target.closest('[data-grid-key]');
      if (!tile || !ensureMyTurn(false)) return;
      var active = LifeGrind.State.getActivePlayer(gameState);
      var key = tile.getAttribute('data-grid-key');
      LifeGrind.UI.selectLocationItem(key, gameState);
      var item = findGridItemByKey(key);
      if (item && item.actionType && !item.disabled) {
        handleActionClick(item.actionType, item.payload);
      } else if (item && item.disabled && active) {
        LifeGrind.Audio.playError();
        LifeGrind.UI.setNpcSpeech(active.location, 'error', item.ctaLabel);
        syncAndRender();
      }
    });

    document.addEventListener('click', function (e) {
      var soundToggleBtn = e.target.closest('[data-sound-toggle]');
      if (soundToggleBtn) {
        var sndApi = getSound();
        var isMuted = sndApi ? sndApi.toggleMute() : false;
        if (LifeGrind.UI.syncSoundToggleButtons) {
          LifeGrind.UI.syncSoundToggleButtons();
        }
        syncAndRender();
        LifeGrind.UI.showToast(
          isMuted ? 'ปิดเสียงทั้งหมดแล้ว' : 'เปิดเสียงประกอบแล้ว',
          'normal',
          isMuted ? 'sound_off' : 'sound_on'
        );
        return;
      }

      var prevAttr = e.target.closest('[data-avatar-prev]');
      if (prevAttr && LifeGrind.Avatar) {
        LifeGrind.Audio.playClick();
        var kPrev = prevAttr.getAttribute('data-avatar-prev');
        var dPrev = ensureLobbyDraft();
        dPrev.appearance[kPrev] = LifeGrind.Avatar.cycleOption(kPrev, dPrev.appearance[kPrev], -1);
        LifeGrind.UI.renderLobby(dPrev);
        return;
      }

      var nextAttr = e.target.closest('[data-avatar-next]');
      if (nextAttr && LifeGrind.Avatar) {
        LifeGrind.Audio.playClick();
        var kNext = nextAttr.getAttribute('data-avatar-next');
        var dNext = ensureLobbyDraft();
        dNext.appearance[kNext] = LifeGrind.Avatar.cycleOption(kNext, dNext.appearance[kNext], 1);
        LifeGrind.UI.renderLobby(dNext);
        return;
      }

      var bgCard = e.target.closest('[data-bg-id]');
      if (bgCard) {
        LifeGrind.Audio.playClick();
        var dBg = ensureLobbyDraft();
        dBg.backgroundId = bgCard.getAttribute('data-bg-id');
        LifeGrind.UI.renderLobby(dBg);
        return;
      }

      var removePlayerBtn = e.target.closest('[data-remove-room-player]');
      if (removePlayerBtn && LifeGrind.Multiplayer) {
        LifeGrind.Audio.playClick();
        LifeGrind.Multiplayer.removePlayerFromRoom(
          removePlayerBtn.getAttribute('data-remove-room-player')
        );
        return;
      }

      var modePill = e.target.closest('[data-win-mode]');
      if (modePill && !modePill.disabled) {
        LifeGrind.Audio.playClick();
        var winModeVal = modePill.getAttribute('data-win-mode');
        ensureLobbyDraft().winMode = winModeVal;
        if (LifeGrind.Multiplayer && LifeGrind.Multiplayer.isHost() && LifeGrind.Multiplayer.getRoom()) {
          LifeGrind.Multiplayer.updateRoomSettings({ winMode: winModeVal });
        }
        return;
      }

      var closeTarget = e.target.closest('[data-close-modal]');
      if (closeTarget) {
        LifeGrind.Audio.playClick();
        LifeGrind.UI.closeModal(closeTarget.getAttribute('data-close-modal'));
        return;
      }

      var tabBtn = e.target.closest('[data-loc-tab]');
      if (tabBtn && gameState) {
        LifeGrind.Audio.playClick();
        LifeGrind.UI.setActiveCategoryTab(tabBtn.getAttribute('data-loc-tab'), gameState);
        return;
      }

      var tileBtn = e.target.closest('[data-grid-key]');
      if (tileBtn && gameState) {
        var key = tileBtn.getAttribute('data-grid-key');
        if (LifeGrind.UI.getUIState().selectedItemKey !== key) {
          LifeGrind.Audio.playClick();
          LifeGrind.UI.selectLocationItem(key, gameState);
        }
        return;
      }

      var bpActionBtn = e.target.closest('[data-backpack-action]');
      if (bpActionBtn && !bpActionBtn.disabled && ensureMyTurn(false)) {
        bpActionBtn.disabled = true;
        var activeBp = LifeGrind.State.getActivePlayer(gameState);
        var bpAction = bpActionBtn.getAttribute('data-backpack-action');
        var bpPayload = bpActionBtn.getAttribute('data-payload');
        var bpBefore = captureActorSnapshot(activeBp);
        var bpRes = LifeGrind.State.performAction(activeBp, bpAction, bpPayload, gameState);
        if (!bpRes.ok) {
          bpActionBtn.disabled = false;
          LifeGrind.Audio.playError();
          LifeGrind.UI.showToast(bpRes.error, 'error');
          if (
            bpRes.hitCutoff ||
            bpRes.passedOut ||
            activeBp.currentMinutes >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES ||
            activeBp.energy <= 0
          ) {
            handleEndDay(
              true,
              Boolean(bpRes.passedOut || bpRes.hitCutoff || activeBp.energy <= 0),
              [],
              false,
              Boolean(bpRes.hitCutoff || activeBp.currentMinutes >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES)
            );
          }
          return;
        }
        var bpHitCutoff = Boolean(
          bpRes.hitCutoff || activeBp.currentMinutes >= LifeGrind.State.CONSTANTS.TURN_CUTOFF_MINUTES
        );
        var bpPassedOut = Boolean(bpHitCutoff || bpRes.passedOut || activeBp.energy <= 0);
        playOutcomeSound(bpRes.sound);
        syncAndRender();
        if (!bpPassedOut) {
          LifeGrind.UI.renderBackpackModal(gameState, activeBp);
          pushGameStateToRoom();
        }
        var bpFeedSpec = buildActionFeedSpec(activeBp, bpAction, bpPayload, bpRes);
        emitActionFeed(activeBp, bpFeedSpec.icon, bpFeedSpec.text);
        if (bpRes.statusChanges) emitStatusChangeFeeds(activeBp, bpRes.statusChanges);
        LifeGrind.UI.showToast(bpRes.message, 'success');
        if (LifeGrind.UI.spawnStatDiffPopups) {
          LifeGrind.UI.spawnStatDiffPopups(bpBefore, captureActorSnapshot(activeBp), [], 'hud');
        }
        if (bpPassedOut) {
          handleEndDay(true, Boolean(bpRes.passedOut || bpHitCutoff), bpRes.weeklyNotes, false, bpHitCutoff);
          return;
        }
        checkAndShowGameOver();
        return;
      }

      var statusBadgeBtn = e.target.closest('[data-status-info-id]');
      if (statusBadgeBtn) {
        LifeGrind.Audio.playClick();
        LifeGrind.UI.renderStatusInfoModal(statusBadgeBtn.getAttribute('data-status-info-id'));
        return;
      }

      var playCardBtn = e.target.closest('[data-play-card-idx]');
      if (playCardBtn && !playCardBtn.disabled) {
        if (!ensureMyTurn(false)) return;
        var cardIdx = parseInt(playCardBtn.getAttribute('data-play-card-idx'), 10);
        var activeCardPlayer = LifeGrind.State.getActivePlayer(gameState);
        var cardId = activeCardPlayer && activeCardPlayer.cards ? activeCardPlayer.cards[cardIdx] : null;
        var cardObj = cardId && LifeGrind.Cards ? LifeGrind.Cards.getCardById(cardId) : null;
        if (!cardObj) return;
        if (cardObj.requiresTarget) {
          LifeGrind.Audio.playClick();
          LifeGrind.UI.renderTargetPickerModal(gameState, cardIdx, cardObj);
        } else {
          playCardBtn.disabled = true;
          executePlayCard(cardIdx, null);
        }
        return;
      }

      var pickTargetBtn = e.target.closest('[data-pick-target-id]');
      if (pickTargetBtn && !pickTargetBtn.disabled) {
        if (!ensureMyTurn(false)) return;
        pickTargetBtn.disabled = true;
        var tgtIdx = parseInt(pickTargetBtn.getAttribute('data-target-card-idx'), 10);
        var tgtPlayerId = pickTargetBtn.getAttribute('data-pick-target-id');
        executePlayCard(tgtIdx, tgtPlayerId);
        return;
      }

      var moveNode = e.target.closest('[data-move-loc]');
      if (moveNode) {
        handleMoveLocation(moveNode.getAttribute('data-move-loc'));
        return;
      }

      var actionBtn = e.target.closest('[data-action]');
      if (actionBtn && !actionBtn.disabled) {
        handleActionClick(
          actionBtn.getAttribute('data-action'),
          actionBtn.getAttribute('data-payload')
        );
        return;
      }

      var eventBtn = e.target.closest('[data-event-choice]');
      if (eventBtn && !eventBtn.disabled) {
        eventBtn.disabled = true;
        var idx = Number(eventBtn.getAttribute('data-event-choice'));
        handleEventChoice(idx);
        return;
      }

      var dismissBurnout = e.target.closest('[data-dismiss-burnout], [data-dismiss-passout]');
      if (dismissBurnout) {
        LifeGrind.Audio.playClick();
        LifeGrind.UI.closeModal('modal-event');
        var curActive = LifeGrind.State.getActivePlayer(gameState);
        var ctxNow = getViewerContext();
        if (!checkAndShowGameOver() && curActive) {
          finishTurnAdvance(curActive.name, ctxNow.viewerPlayerId);
        }
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (LifeGrind.UI.isLocationModalOpen()) {
          LifeGrind.Audio.playClick();
          LifeGrind.UI.closeLocationModal();
        }
        LifeGrind.UI.closeModal('modal-goals');
        LifeGrind.UI.closeModal('modal-savings');
        LifeGrind.UI.closeModal('modal-status-info');
        LifeGrind.UI.closeModal('modal-backpack');
        LifeGrind.UI.closeModal('modal-cards');
        LifeGrind.UI.closeModal('modal-card-target');
        LifeGrind.UI.closeModal('modal-spy-peek');
        LifeGrind.UI.closeModal('modal-lottery-picker');
        LifeGrind.UI.closeModal('modal-help');
        return;
      }

      if (
        LifeGrind.UI.isLocationModalOpen() &&
        ensureMyTurn(true) &&
        (e.key === 'Enter' || e.key === ' ' || e.code === 'Space')
      ) {
        var tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.target && e.target.closest && e.target.closest('[data-loc-tab], #btn-close-location')) return;

        var selectedKey = LifeGrind.UI.getUIState().selectedItemKey;
        if (!selectedKey) return;
        e.preventDefault();
        var item = findGridItemByKey(selectedKey);
        var active = LifeGrind.State.getActivePlayer(gameState);
        if (item && item.actionType && !item.disabled) {
          handleActionClick(item.actionType, item.payload);
        } else if (item && item.disabled && active) {
          LifeGrind.Audio.playError();
          LifeGrind.UI.setNpcSpeech(active.location, 'error', item.ctaLabel);
          syncAndRender();
        }
      }
    });

    var resizeTimer = null;
    var scheduleMapProjection = function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        resizeTimer = null;
        if (gameState) syncAndRender();
      }, 90);
    };
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('resize', scheduleMapProjection);
      global.addEventListener('orientationchange', scheduleMapProjection);
    }
  }

  function registerServiceWorker() {
    try {
      if (
        typeof navigator !== 'undefined' &&
        'serviceWorker' in navigator &&
        global.location &&
        (global.location.protocol === 'https:' || global.location.protocol === 'http:')
      ) {
        var swContainer = navigator.serviceWorker;
        var hadController = Boolean(swContainer.controller);
        var refreshing = false;

        if (typeof swContainer.addEventListener === 'function') {
          swContainer.addEventListener('controllerchange', function () {
            if (!hadController) {
              hadController = true;
              return;
            }
            if (refreshing) return;
            refreshing = true;
            if (global.location && typeof global.location.reload === 'function') {
              global.location.reload();
            }
          });
        }

        swContainer
          .register('./sw.js', { scope: './', updateViaCache: 'none' })
          .then(function (reg) {
            if (reg && typeof reg.update === 'function') {
              reg.update().catch(function () {
                // Ignore background update check errors when offline
              });
            }
          })
          .catch(function () {
            // Ignore registration errors in restricted or offline preview contexts
          });
      }
    } catch (e) {
      // Never block app boot if SW API is restricted
    }
  }

  function recoverOnAppResume() {
    try {
      if (LifeGrind.MapCamera && typeof LifeGrind.MapCamera.relayout === 'function') {
        LifeGrind.MapCamera.relayout();
      }
    } catch (e) {
      // Ignore layout errors
    }
    try {
      if (LifeGrind.Multiplayer && typeof LifeGrind.Multiplayer.reconnectIfNeeded === 'function') {
        LifeGrind.Multiplayer.reconnectIfNeeded();
      }
    } catch (e) {
      // Ignore reconnect errors
    }
    try {
      if (gameState) syncAndRender();
    } catch (e) {
      // Ignore render errors
    }
  }

  function markBootSucceeded() {
    global.__lifeGrindBooted = true;
    try {
      var rec = document.getElementById('boot-recovery-overlay');
      if (rec) rec.style.display = 'none';
    } catch (e) {
      // Ignore DOM cleanup errors
    }
  }

  function init() {
    try {
      var versionEl = document.getElementById('lobby-app-version');
      if (versionEl) versionEl.textContent = APP_VERSION;
      ensureLobbyDraft();
      gameState = LifeGrind.State.createInitialGameState(lobbyDraft);
      if (LifeGrind.Icons && LifeGrind.Icons.hydrate) {
        LifeGrind.Icons.hydrate(document);
      }
      bindMultiplayer();
      bindEvents();
      syncAndRender();
      openLobby();
    } catch (bootErr) {
      if (global.console && global.console.error) {
        global.console.error('Boot init error:', bootErr);
      }
    }
    markBootSucceeded();
    registerServiceWorker();

    if (typeof global.addEventListener === 'function') {
      global.addEventListener('pageshow', function (ev) {
        if (ev && ev.persisted) {
          recoverOnAppResume();
        }
      });
    }
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') {
          recoverOnAppResume();
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(typeof window !== 'undefined' ? window : globalThis);
