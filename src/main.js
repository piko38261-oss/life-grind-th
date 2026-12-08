(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});

  var gameState = null;
  var openModalTimer = null;
  var lobbyDraft = null;
  var botTurnTimer = null;

  var viewerState = {
    myPlayerId: null,
    lastHumanViewerId: null,
    awaitingHandoff: false,
    lastSeenStateVersion: 0,
    botRunning: false
  };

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
      !viewerState.awaitingHandoff
    ) {
      if (mode === 'firebase') {
        isMyTurn = Boolean(myId && active.id === myId);
      } else {
        isMyTurn = Boolean(active.isLocalControlled || (myId && active.id === myId));
      }
    }

    return {
      viewerPlayerId: viewerPlayerId,
      isMyTurn: isMyTurn,
      awaitingHandoff: viewerState.awaitingHandoff,
      roomCode: sess.roomCode || null,
      roomMode: mode
    };
  }

  function syncAndRender() {
    if (!gameState) return;
    LifeGrind.UI.renderAll(gameState, getViewerContext());
  }

  function pushGameStateToRoom() {
    if (!gameState || !LifeGrind.Multiplayer) return;
    var Mp = LifeGrind.Multiplayer;
    if (!Mp.getSession().roomCode) return;
    var p = Mp.syncGameState(gameState);
    if (gameState && gameState.stateVersion) {
      viewerState.lastSeenStateVersion = gameState.stateVersion;
    }
    p.catch(function () {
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
    if (LifeGrind.UI.cancelAnimations) LifeGrind.UI.cancelAnimations();
    if (LifeGrind.Multiplayer) LifeGrind.Multiplayer.leaveRoom();

    LifeGrind.UI.closeLocationModal();
    LifeGrind.UI.closeModal('modal-gameover');
    LifeGrind.UI.closeModal('modal-summary');
    LifeGrind.UI.closeModal('modal-event');
    LifeGrind.UI.closeModal('modal-help');
    LifeGrind.UI.closeModal('modal-goals');
    LifeGrind.UI.closeModal('modal-backpack');
    LifeGrind.UI.closeModal('modal-turn-handoff');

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
    if (LifeGrind.UI.isAnimatingMove && LifeGrind.UI.isAnimatingMove()) return false;
    var ctx = getViewerContext();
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

  function finishTurnAdvance(prevActorName, prevViewerId) {
    if (!gameState || gameState.gameOver) return;
    var State = LifeGrind.State;
    var Mp = LifeGrind.Multiplayer;
    var nextActor = State.advanceTurn(gameState);
    if (!nextActor) return;

    pushGameStateToRoom();

    var mode = Mp ? Mp.getRoomMode() : 'local';
    if (nextActor.isAI) {
      syncAndRender();
      LifeGrind.UI.showToast('ส่งไม้ต่อให้ ' + nextActor.name + ' กำลังเดิน...', 'normal', 'clock');
      if (!Mp || Mp.isHost() || !Mp.getSession().roomCode) {
        botTurnTimer = setTimeout(function () {
          executeBotTurn(nextActor);
        }, 280);
      }
      return;
    }

    if (mode === 'local' && nextActor.isLocalControlled && nextActor.id !== prevViewerId) {
      viewerState.awaitingHandoff = true;
      syncAndRender();
      LifeGrind.UI.renderTurnHandoffModal(prevActorName, nextActor);
      return;
    }

    if (nextActor.id === viewerState.myPlayerId || nextActor.isLocalControlled) {
      viewerState.lastHumanViewerId = nextActor.id;
      viewerState.awaitingHandoff = false;
      syncAndRender();
      LifeGrind.UI.showToast('ถึงเทิร์นของคุณ (' + nextActor.name + ') แล้ว!', 'success', 'sunrise');
      maybeDrawMorningEvent(nextActor);
    } else {
      syncAndRender();
      LifeGrind.UI.showToast('กำลังเป็นเทิร์นของ ' + nextActor.name + '...', 'normal', 'clock');
    }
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

  function handleEndDay(alreadyAtDorm, isPassOut, preWeeklyNotes, alreadyHospitalized) {
    if (!gameState || gameState.gameOver) return;
    if (LifeGrind.UI.isAnimatingMove && LifeGrind.UI.isAnimatingMove()) return;
    var ctx = getViewerContext();
    if (!ctx.isMyTurn && !alreadyAtDorm) {
      ensureMyTurn(false);
      return;
    }

    var active = LifeGrind.State.getActivePlayer(gameState);
    if (!active) return;
    var prevViewerId = ctx.viewerPlayerId;

    if (openModalTimer) clearTimeout(openModalTimer);
    LifeGrind.UI.closeLocationModal();

    function finishTurnSettlement() {
      var State = LifeGrind.State;
      var extraNotes = (preWeeklyNotes || []).slice();
      var passOutFlag = Boolean(isPassOut);

      if (!passOutFlag && !alreadyAtDorm && active.location !== 'dorm') {
        var homeRes = State.moveActor(active, 'dorm', gameState);
        if (homeRes.weeklyNotes && homeRes.weeklyNotes.length) {
          extraNotes = extraNotes.concat(homeRes.weeklyNotes);
        }
        if (homeRes.passedOut) passOutFlag = true;
      }

      var playerEnd = State.resolveActorDayEnd(
        active,
        { isPassOut: passOutFlag, weeklyNotes: extraNotes },
        gameState
      );

      if (passOutFlag || alreadyHospitalized) {
        LifeGrind.Audio.playAlert();
      } else {
        LifeGrind.Audio.playClick();
      }

      if (checkAndShowGameOver()) return;

      if (alreadyHospitalized) {
        LifeGrind.UI.renderHospitalBurnoutModal(gameState);
        return;
      }
      if (passOutFlag) {
        LifeGrind.UI.renderPassOutModal(gameState);
        return;
      }

      var msg =
        playerEnd && playerEnd.notes && playerEnd.notes.length
          ? active.name + ' จบเทิร์น: ' + playerEnd.notes[playerEnd.notes.length - 1]
          : active.name + ' เข้านอนจบเทิร์นแล้ว!';
      LifeGrind.UI.showToast(msg, 'success', 'moon');
      finishTurnAdvance(active.name, prevViewerId);
    }

    var needsWalkHome =
      !isPassOut &&
      !alreadyHospitalized &&
      !alreadyAtDorm &&
      active.location !== 'dorm';

    if (needsWalkHome) {
      var curLoc = active.location;
      LifeGrind.Audio.playWalk(LifeGrind.State.hasItem(active, 'motorcycle'));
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
          if (!gameState || gameState.gameOver) return;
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
    syncAndRender();
    pushGameStateToRoom();
    LifeGrind.UI.showToast(resultText, 'normal', ev.icon);

    checkAndShowGameOver();
  }

  function handleMoveLocation(locId) {
    if (!ensureMyTurn(false)) return;
    if (LifeGrind.UI.setHoveredLocation) LifeGrind.UI.setHoveredLocation(null);

    if (!LifeGrind.DATA.LOCATIONS_MAP[locId]) {
      LifeGrind.Audio.playError();
      LifeGrind.UI.showToast('ไม่พบสถานที่นี้', 'error');
      return;
    }

    var active = LifeGrind.State.getActivePlayer(gameState);
    if (!active) return;
    var prevLoc = active.location;
    if (openModalTimer) clearTimeout(openModalTimer);

    if (locId === prevLoc) {
      LifeGrind.Audio.playClick();
      LifeGrind.UI.openLocationModal(gameState, true);
      return;
    }

    var hasMotoNow = LifeGrind.State.hasItem(active, 'motorcycle');
    LifeGrind.Audio.playWalk(hasMotoNow);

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
        var res = LifeGrind.State.moveActor(active, locId, gameState);
        if (!res.ok) {
          LifeGrind.Audio.playError();
          LifeGrind.UI.showToast(res.error, 'error');
          syncAndRender();
          return;
        }

        syncAndRender();
        pushGameStateToRoom();

        if (LifeGrind.UI.spawnStatDiffPopups) {
          LifeGrind.UI.spawnStatDiffPopups(beforeSnap, captureActorSnapshot(active), [], 'player');
        }

        var toastIcon = LifeGrind.State.hasItem(active, 'motorcycle') ? 'motorcycle' : 'walk';
        LifeGrind.UI.showToast(res.message, 'normal', toastIcon);

        if (active.energy <= 20 && !res.passedOut) {
          LifeGrind.UI.showToast(
            'พลังงานเหลือ ' + active.energy + '%! รีบกลับหอเข้านอนจบเทิร์นก่อนวูบหลับ',
            'error',
            'energy'
          );
        }

        if (res.passedOut) {
          handleEndDay(true, true, res.weeklyNotes, false);
        } else {
          openModalTimer = setTimeout(function () {
            if (!gameState || gameState.gameOver) return;
            LifeGrind.UI.openLocationModal(gameState, true);
          }, 150);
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

    var beforeSnap = captureActorSnapshot(active);
    var res = LifeGrind.State.performAction(active, actionType, payload, gameState);
    var curLocId = active.location;

    if (!res.ok) {
      LifeGrind.Audio.playError();
      LifeGrind.UI.setNpcSpeech(curLocId, 'error', res.error);
      syncAndRender();
      LifeGrind.UI.showToast(res.error, 'error');
      return;
    }

    playOutcomeSound(res.sound);
    LifeGrind.UI.setNpcSpeech(curLocId, 'success', res.message);
    syncAndRender();
    pushGameStateToRoom();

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

    if (res.hospitalized || res.passedOut) {
      handleEndDay(true, Boolean(res.passedOut), res.weeklyNotes, Boolean(res.hospitalized));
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
        viewerState.lastSeenStateVersion = incomingVer;

        LifeGrind.UI.closeModal('modal-lobby');
        LifeGrind.UI.closeModal('modal-summary');
        LifeGrind.UI.closeModal('modal-turn-handoff');

        var active = LifeGrind.State.getActivePlayer(gameState);
        if (!viewerState.lastHumanViewerId) {
          viewerState.lastHumanViewerId = viewerState.myPlayerId || (active && active.id);
        }
        if (active && (active.id === viewerState.myPlayerId || (room.mode === 'local' && active.isLocalControlled))) {
          viewerState.lastHumanViewerId = active.id;
        }
        if (!getViewerContext().isMyTurn) {
          LifeGrind.UI.closeLocationModal();
        }

        syncAndRender();

        if (gameState.gameOver) {
          LifeGrind.UI.renderGameOverModal(gameState);
        } else if (active && active.isAI && LifeGrind.Multiplayer.isHost() && !viewerState.botRunning) {
          botTurnTimer = setTimeout(function () {
            executeBotTurn(active);
          }, 260);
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
    LifeGrind.Audio.playWalk(LifeGrind.State.hasItem(actor, 'motorcycle'));
    LifeGrind.UI.animateActorRoute(actor, mv.route || [mv.fromLoc, mv.toLoc], gameState, {
      onComplete: function () {
        syncAndRender();
      }
    });
  }

  function bindMultiplayer() {
    if (!LifeGrind.Multiplayer) return;
    LifeGrind.Multiplayer.subscribe(handleRoomUpdate, handleRemoteMove);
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
    viewerState.lastSeenStateVersion = 0;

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
        if (active) viewerState.lastHumanViewerId = active.id;
        LifeGrind.Audio.playSuccess();
        LifeGrind.UI.closeModal('modal-turn-handoff');
        syncAndRender();
        if (active) {
          LifeGrind.UI.showToast('เริ่มเทิร์นของ "' + active.name + '"!', 'success', 'sunrise');
          maybeDrawMorningEvent(active);
        }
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

    document.getElementById('btn-mute').addEventListener('click', function () {
      var isMuted = LifeGrind.Audio.toggleMute();
      syncAndRender();
      LifeGrind.UI.showToast(
        isMuted ? 'ปิดเสียงเอฟเฟกต์แล้ว' : 'เปิดเสียงเอฟเฟกต์แล้ว',
        'normal',
        isMuted ? 'sound_off' : 'sound_on'
      );
    });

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
        var activeBp = LifeGrind.State.getActivePlayer(gameState);
        var bpAction = bpActionBtn.getAttribute('data-backpack-action');
        var bpPayload = bpActionBtn.getAttribute('data-payload');
        var bpBefore = captureActorSnapshot(activeBp);
        var bpRes = LifeGrind.State.performAction(activeBp, bpAction, bpPayload, gameState);
        if (!bpRes.ok) {
          LifeGrind.Audio.playError();
          LifeGrind.UI.showToast(bpRes.error, 'error');
          return;
        }
        playOutcomeSound(bpRes.sound);
        syncAndRender();
        LifeGrind.UI.renderBackpackModal(gameState, activeBp);
        pushGameStateToRoom();
        LifeGrind.UI.showToast(bpRes.message, 'success');
        if (LifeGrind.UI.spawnStatDiffPopups) {
          LifeGrind.UI.spawnStatDiffPopups(bpBefore, captureActorSnapshot(activeBp), [], 'hud');
        }
        checkAndShowGameOver();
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
      if (eventBtn) {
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
        LifeGrind.UI.closeModal('modal-backpack');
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
  }

  function registerServiceWorker() {
    if (
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      global.location &&
      (global.location.protocol === 'https:' || global.location.protocol === 'http:')
    ) {
      navigator.serviceWorker.register('./sw.js').catch(function () {
        // Ignore registration errors in restricted or offline preview contexts
      });
    }
  }

  function init() {
    ensureLobbyDraft();
    gameState = LifeGrind.State.createInitialGameState(lobbyDraft);
    if (LifeGrind.Icons && LifeGrind.Icons.hydrate) {
      LifeGrind.Icons.hydrate(document);
    }
    bindMultiplayer();
    bindEvents();
    syncAndRender();
    openLobby();
    registerServiceWorker();
  }

  document.addEventListener('DOMContentLoaded', init);
})(typeof window !== 'undefined' ? window : globalThis);
