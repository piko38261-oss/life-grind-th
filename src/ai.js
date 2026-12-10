(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});

  function chooseBestAffordableJob(ai) {
    var jobs = LifeGrind.DATA.JOBS;
    var best = null;
    for (var i = jobs.length - 1; i >= 0; i--) {
      if (LifeGrind.State.canApplyJob(ai, jobs[i]).ok) {
        best = jobs[i];
        break;
      }
    }
    return best;
  }

  function chooseNextCourse(ai) {
    var courses = LifeGrind.DATA.COURSES;
    for (var i = 0; i < courses.length; i++) {
      var check = LifeGrind.State.canStudyCourse(ai, courses[i]);
      if (check.ok) return courses[i];
    }
    return null;
  }

  function chooseDesiredItem(ai) {
    var priority = ['motorcycle', 'phone', 'suit', 'computer', 'aircon', 'soft_bed'];
    for (var i = 0; i < priority.length; i++) {
      var itemId = priority[i];
      if (!LifeGrind.State.hasItem(ai, itemId)) {
        return LifeGrind.DATA.ITEMS_MAP[itemId];
      }
    }
    return null;
  }

  function moveAndAct(ai, targetLoc, actionType, payload, logs, label, stateTracker) {
    var State = LifeGrind.State;
    if (ai.location !== targetLoc) {
      var moveRes = State.moveActor(ai, targetLoc);
      if (!moveRes.ok) return false;
      if (stateTracker.route && stateTracker.route[stateTracker.route.length - 1] !== targetLoc) {
        stateTracker.route.push(targetLoc);
      }
      if (moveRes.weeklyNotes && moveRes.weeklyNotes.length) {
        stateTracker.weeklyNotes = stateTracker.weeklyNotes.concat(moveRes.weeklyNotes);
      }
      if (moveRes.passedOut) {
        stateTracker.passedOut = true;
        logs.push('เดินทางจนวูบหลับกลางทาง! โดนหิ้วกลับหอพัก (-฿150)');
        return true;
      }
    }

    var actRes = State.performAction(ai, actionType, payload);
    if (!actRes.ok) return false;
    logs.push(label);
    if (actRes.weeklyNotes && actRes.weeklyNotes.length) {
      stateTracker.weeklyNotes = stateTracker.weeklyNotes.concat(actRes.weeklyNotes);
    }
    if (actRes.latePenalty) {
      logs.push('ไปทำงานสายหลัง 09:15 น.! โดนหักค่าจ้าง 20%');
    }
    if (actRes.leveledUp) {
      logs.push('เลื่อนระดับงานเป็น Lv.' + (1 + ai.jobPromoCount) + '! ค่าจ้างเพิ่มถาวร +15%');
    }
    if (actRes.questCompleted) {
      logs.push(
        'ทำเควสต์ "' +
          actRes.questCompleted.title +
          '" สำเร็จ (+฿' +
          (actRes.questCompleted.reward.cash || 0).toLocaleString('en-US') +
          ')'
      );
    }
    if (actRes.hospitalized) {
      logs.push('โหมงานหนักจนสุขภาพหมด เข้าโรงพยาบาล (-฿1,200)!');
    }
    if (actRes.passedOut) {
      stateTracker.passedOut = true;
      logs.push('ปั่นกิจกรรมจนพลังงานหมด วูบหลับกลับหอพัก (-฿150)!');
    }
    return true;
  }

  function runAIDayTurn(gameState, botActor) {
    var State = LifeGrind.State;
    var ai = botActor || State.getActivePlayer(gameState);
    if (!ai) {
      return { actorId: null, actorName: 'บอท', logs: [], route: ['dorm'], endReport: { notes: [] } };
    }
    var logs = [];
    var tracker = { passedOut: false, weeklyNotes: [], route: [ai.location] };

    var targetDay = ai.dayOfWeek || 1;
    var targetWeek = ai.week || 1;
    ai.dayOfWeek = targetDay;
    ai.week = targetWeek;
    ai.currentMinutes = ai.lateWakeNextDay
      ? State.CONSTANTS.PASS_OUT_WAKE_MINUTES
      : State.CONSTANTS.WAKE_UP_MINUTES;
    ai.energy = ai.lateWakeNextDay ? 80 : 100;
    ai.lateWakeNextDay = false;

    var aiStyle = (gameState.settings && gameState.settings.aiStyle) || 'workaholic';
    var weeksToRent =
      State.CONSTANTS.RENT_INTERVAL - ((targetWeek - 1) % State.CONSTANTS.RENT_INTERVAL);
    var reserveForRent = weeksToRent === 1 ? State.CONSTANTS.RENT_AMOUNT : 0;

    var maxSteps = 18;
    var steps = 0;

    if (ai.rainCursePending) {
      ai.rainCursePending = false;
      maxSteps = 5;
      ai.energy = State.clamp(ai.energy - 20, 15, 100);
      State.advanceActorClock(ai, 120, 0, { skipEnergyDrain: true, noPassOut: true });
      logs.push('โดนการ์ดเสกฝนตกรถติด! พายุเทหนักติดแหง็กกลางแยก เสียเวลาทำงานทั้งวัน!');
    }

    while (
      !tracker.passedOut &&
      ai.dayOfWeek === targetDay &&
      ai.currentMinutes < 1350 &&
      ai.energy >= 20 &&
      steps < maxSteps
    ) {
      steps++;
      var curMin = ai.currentMinutes;
      var curDay = ai.dayOfWeek;
      var travel = State.getTravelInfo(ai, curMin);
      var arrMin = (curMin + travel.minutes) % 1440;

      // 1. เช็กความหิววิกฤต (อุ่นข้าวในหอ หรือแวะตลาด)
      if (ai.food < 30) {
        if (ai.foodStock > 0 && ai.location === 'dorm') {
          if (moveAndAct(ai, 'dorm', 'eat_stock', null, logs, 'อุ่นข้าวกล่องกินที่หอพัก', tracker)) {
            continue;
          }
        }
        var mktStat = State.getLocationStatus('market', arrMin, curDay);
        if (mktStat.open && ai.cash >= 90) {
          if (
            moveAndAct(
              ai,
              'market',
              'buy_food',
              'food_eat_now',
              logs,
              'แวะตลาดกินข้าวแกง+ชาเย็นประทังหิว',
              tracker
            )
          ) {
            continue;
          }
        }
      }

      // 2. ตุนเสบียง 1 กล่องถ้ายังไม่มี
      if (ai.foodStock === 0 && ai.food < 70 && ai.cash >= 220) {
        var mktStockStat = State.getLocationStatus('market', arrMin, curDay);
        if (mktStockStat.open) {
          if (
            moveAndAct(
              ai,
              'market',
              'buy_food',
              'food_stock_1',
              logs,
              'แวะซื้อข้าวกล่องเซเว่นตุนใส่ตู้เย็น 1 ชุด',
              tracker
            )
          ) {
            continue;
          }
        }
      }

      // 3. สุขภาพต่ำกว่า 38% กลับหองีบฟื้นพลัง
      if (ai.health < 38) {
        if (
          moveAndAct(
            ai,
            'dorm',
            'dorm_rest',
            null,
            logs,
            'กลับหอพักงีบ 2 ชม. ฟื้นสุขภาพกันน็อก',
            tracker
          )
        ) {
          continue;
        }
      }

      // 4. สายเสี่ยงดวง: ลุ้นหวยทันทีเมื่อแผงหวยเปิด & สายเรียนเกียรตินิยม: เรียนก่อนทำงาน
      if (aiStyle === 'gambler' && !ai.lotteryUsedThisWeek && ai.cash >= 200 + reserveForRent * 0.25) {
        var bGamStat = State.getLocationStatus('bank', arrMin, curDay);
        if (bGamStat.counterOpen) {
          if (
            moveAndAct(
              ai,
              'bank',
              'buy_lottery',
              null,
              logs,
              'แวะแผงหวยหน้าธนาคารลุ้นเลขเด็ด (สายเสี่ยงดวง)',
              tracker
            )
          ) {
            continue;
          }
        }
      }

      if (aiStyle === 'scholar') {
        var schCourse = chooseNextCourse(ai);
        var schUni = State.getLocationStatus('university', arrMin, curDay);
        if (
          schCourse &&
          schUni.open &&
          ai.education < 100 &&
          ai.cash >= schCourse.costPerSession + reserveForRent * 0.3 &&
          ai.food >= 10 &&
          ai.energy >= 24
        ) {
          if (
            moveAndAct(
              ai,
              'university',
              'study',
              schCourse.id,
              logs,
              'มุ่งเข้าเรียน "' + schCourse.shortName + '" (สายเรียนเกียรตินิยม)',
              tracker
            )
          ) {
            continue;
          }
        }
      }

      // 4.5. สมัครงานหรือเลื่อนตำแหน่งเมื่อศูนย์จัดหางานเปิดตามประเภทงาน
      var bestJob = chooseBestAffordableJob(ai);
      var currentJob = ai.jobId ? LifeGrind.DATA.JOBS_MAP[ai.jobId] : null;
      if (bestJob && (!currentJob || bestJob.level > currentJob.level)) {
        var jobStatApply = State.getLocationStatus('jobcenter', arrMin, curDay);
        var canApplyNow =
          bestJob.jobType === 'fulltime' ? jobStatApply.fulltimeOpen : jobStatApply.parttimeOpen;
        if (canApplyNow) {
          if (
            moveAndAct(
              ai,
              'jobcenter',
              'apply_job',
              bestJob.id,
              logs,
              'ไปศูนย์จัดหางาน สมัครงานใหม่ "' + bestJob.title + '"',
              tracker
            )
          ) {
            continue;
          }
        }
      }

      // 5. ทำงานหลัก (รองรับทั้งศูนย์จัดหางาน และกะเสิร์ฟร้านหมูกระทะช่วงเย็น 17:00-24:00 น.)
      var workEnergyMin = aiStyle === 'workaholic' ? 32 : 45;
      if (ai.jobId) {
        var jobObj = LifeGrind.DATA.JOBS_MAP[ai.jobId];
        var jStat = State.getLocationStatus('jobcenter', arrMin, curDay);
        var mooJobStat = State.getLocationStatus('mookata', arrMin, curDay);
        var canMooServerShift =
          jobObj &&
          Array.isArray(jobObj.workLocations) &&
          jobObj.workLocations.indexOf('mookata') !== -1 &&
          mooJobStat.open;
        if (
          jobObj.jobType === 'fulltime' &&
          jStat.fulltimeOpen &&
          ai.food >= jobObj.foodCost &&
          ai.energy >= workEnergyMin
        ) {
          var shiftPayload = arrMin <= 660 && ai.energy >= 70 ? '8h' : '4h';
          var payEst = State.getWorkPay(ai, jobObj, shiftPayload === '8h' ? 480 : 240);
          if (
            moveAndAct(
              ai,
              'jobcenter',
              'work',
              shiftPayload,
              logs,
              'เข้ากะทำงาน "' +
                jobObj.title +
                '" (' +
                (shiftPayload === '8h' ? '8 ชม.' : '4 ชม.') +
                ') รับ ~฿' +
                payEst.toLocaleString('en-US'),
              tracker
            )
          ) {
            continue;
          }
        } else if (
          jobObj.jobType === 'parttime' &&
          (jStat.parttimeOpen || canMooServerShift) &&
          ai.food >= jobObj.foodCost &&
          ai.energy >= (aiStyle === 'workaholic' ? 32 : 40)
        ) {
          var ptWorkLoc = jStat.parttimeOpen ? 'jobcenter' : 'mookata';
          var ptPay = State.getWorkPay(ai, jobObj);
          if (
            moveAndAct(
              ai,
              ptWorkLoc,
              'work',
              null,
              logs,
              'วิ่งงาน "' + jobObj.title + '" 4 ชม. รับ +฿' + ptPay.toLocaleString('en-US'),
              tracker
            )
          ) {
            continue;
          }
        }
      }

      // 6. ซื้อไอเทมสำคัญเมื่อห้างเปิด (10:00-21:00 น.)
      var desiredItem = chooseDesiredItem(ai);
      var mallStat = State.getLocationStatus('mall', arrMin, curDay);
      if (
        desiredItem &&
        mallStat.open &&
        ai.cash >= desiredItem.price + reserveForRent + 350
      ) {
        if (
          moveAndAct(
            ai,
            'mall',
            'buy_item',
            desiredItem.id,
            logs,
            'แวะห้างถอย "' + desiredItem.name + '" (-฿' + desiredItem.price.toLocaleString('en-US') + ')',
            tracker
          )
        ) {
          continue;
        }
      }

      // 7. เข้าเรียนมหาวิทยาลัย (จ.-ส. 08:00-19:00 น.)
      var nextCourse = chooseNextCourse(ai);
      var uniStat = State.getLocationStatus('university', arrMin, curDay);
      if (
        nextCourse &&
        uniStat.open &&
        ai.education < 100 &&
        ai.cash >= nextCourse.costPerSession + reserveForRent + 250 &&
        ai.food >= 10 &&
        ai.energy >= 28
      ) {
        if (
          moveAndAct(
            ai,
            'university',
            'study',
            nextCourse.id,
            logs,
            'เข้าเรียน "' + nextCourse.shortName + '" 3 ชม. ที่มหาวิทยาลัย',
            tracker
          )
        ) {
          continue;
        }
      }

      // 8. เสาร-อาทิตย์ หรือหลังเลิกงานประจำ: วิ่งไรเดอร์เสริมได้!
      var ptJobStat = State.getLocationStatus('jobcenter', arrMin, curDay);
      if (ptJobStat.parttimeOpen && ai.food >= 15 && ai.energy >= 45 && curMin < 1140) {
        if (
          moveAndAct(
            ai,
            'jobcenter',
            'work_parttime',
            'rider',
            logs,
            'รับจ๊อบพาร์ทไทม์ไรเดอร์ส่งอาหาร 4 ชม.',
            tracker
          )
        ) {
          continue;
        }
      }

      // 9.5 ซื้อสลากกินแบ่ง 2 ตัวลุ้นงวด 3 รอบที่ตลาดโต้รุ่ง
      var aiTickets = Array.isArray(ai.lotteryTickets) ? ai.lotteryTickets : [];
      var mktLottoStat = State.getLocationStatus('market', arrMin, curDay);
      if (
        aiTickets.length < 1 &&
        mktLottoStat.open &&
        ai.cash >= 600 + reserveForRent &&
        ai.energy >= 25 &&
        Math.random() < (aiStyle === 'gambler' ? 0.65 : 0.35)
      ) {
        var aiPick = State.randomLotteryNumber ? State.randomLotteryNumber() : '28';
        if (
          moveAndAct(
            ai,
            'market',
            'buy_lottery_ticket',
            aiPick,
            logs,
            'แวะแผงตลาดโต้รุ่งเสี่ยงดวงซื้อหวยเลขเด็ด "' + aiPick + '" (-฿100)',
            tracker
          )
        ) {
          continue;
        }
      }

      // 9. เติมความสุขที่ร้านหมูกระทะ (16:30-23:30 น.)
      var goals = State.getGoals(ai, gameState);
      var happyFloor = aiStyle === 'gambler' ? 62 : 50;
      var needHappy =
        ai.happiness < happyFloor ||
        (goals.moneyPct >= 95 && goals.educationPct >= 100 && goals.careerPct >= 100 && ai.happiness < 100);
      var mooStat = State.getLocationStatus('mookata', arrMin, curDay);
      if (needHappy && mooStat.open && ai.cash >= 320 + reserveForRent * 0.5) {
        var mooId = ai.cash >= 1000 && ai.happiness < 75 ? 'mookata_vip' : 'mookata_regular';
        if (
          moveAndAct(
            ai,
            'mookata',
            'mookata',
            mooId,
            logs,
            'แวะซัดหมูกระทะฮีลใจ (+ความสุข & สุขภาพ)',
            tracker
          )
        ) {
          continue;
        }
      }

      // 10. ฝากเงินเกินติดตัวเข้าธนาคาร/ATM
      if (ai.cash > reserveForRent + 4000) {
        var bankStat = State.getLocationStatus('bank', arrMin, curDay);
        var depAction = bankStat.counterOpen ? 'bank_deposit' : 'atm_deposit';
        var depAmt = bankStat.counterOpen ? ai.cash - (reserveForRent + 2500) : 1000;
        if (
          moveAndAct(
            ai,
            'bank',
            depAction,
            depAmt,
            logs,
            (bankStat.counterOpen ? 'ฝากเคาน์เตอร์ธนาคาร ฿' : 'ฝากตู้ ATM ฿') +
              depAmt.toLocaleString('en-US'),
            tracker
          )
        ) {
          continue;
        }
      }

      // 11. ถ้ายังเช้าก่อนร้านเปิด (เช่น 07:00-08:30) รอเวลาเปิดร้าน +30 นาที
      if (curMin < 600) {
        var waitRes = State.advanceActorClock(ai, 30, 1);
        if (waitRes.weeklyNotes && waitRes.weeklyNotes.length) {
          tracker.weeklyNotes = tracker.weeklyNotes.concat(waitRes.weeklyNotes);
        }
        if (waitRes.passedOut || waitRes.hitCutoff) {
          tracker.passedOut = true;
          break;
        }
        continue;
      }

      break;
    }

    // กลับหอพักก่อนเข้านอน (ถ้ายังไม่วูบ)
    if (!tracker.passedOut && ai.location !== 'dorm') {
      var homeRes = State.moveActor(ai, 'dorm', gameState, { isEndDayWalk: true });
      if (tracker.route[tracker.route.length - 1] !== 'dorm') {
        tracker.route.push('dorm');
      }
      if (homeRes.weeklyNotes && homeRes.weeklyNotes.length) {
        tracker.weeklyNotes = tracker.weeklyNotes.concat(homeRes.weeklyNotes);
      }
      if (homeRes.passedOut || homeRes.hitCutoff) {
        tracker.passedOut = true;
      } else if (homeRes.dormLocked) {
        logs.push('กลับหอหลังเที่ยงคืน! ป้าสมรบ่นหน้าหอ (+30 น., ความสุข -5%)');
      }
    }

    var endReport = State.resolveActorDayEnd(
      ai,
      {
        isPassOut: tracker.passedOut,
        weeklyNotes: tracker.weeklyNotes
      },
      gameState
    );
    if (tracker.route[tracker.route.length - 1] !== ai.location) {
      tracker.route.push(ai.location);
    }

    if (logs.length === 0) {
      logs.push('วันนี้ ' + ai.name + ' นอนพักเอาแรงอยู่ที่หอพักป้าสมร');
    }

    return {
      actorId: ai.id,
      actorName: ai.name,
      logs: logs,
      route: tracker.route,
      endReport: endReport
    };
  }

  LifeGrind.AI = {
    runAIDayTurn: runAIDayTurn,
    runAITurn: runAIDayTurn
  };
})(typeof window !== 'undefined' ? window : globalThis);
