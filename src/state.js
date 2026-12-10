(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});

  var CONSTANTS = {
    OPEN_24H_TEST_MODE: false,
    MINUTES_PER_DAY: 1440,
    WAKE_UP_MINUTES: 480, // 08:00 น.
    TURN_CUTOFF_MINUTES: 1740, // 05:00 น. ของวันถัดไป (29:00 ภายในระบบ)
    PASS_OUT_WAKE_MINUTES: 660, // 11:00 น.
    LATE_NIGHT_END_MINUTES: 300, // 00:00 - 04:59 น. (พลังงานลด 2 เท่า)
    NORMAL_TRAVEL_MIN: 30,
    RUSH_TRAVEL_MIN: 75, // 1 ชม. 15 นาที
    MOTO_TRAVEL_MIN: 30, // มุดรถติดตลอดทาง (ขั้นต่ำ 30 นาที)
    DORM_LOCK_EXTRA_MIN: 30,
    DORM_LOCK_HAPPY_PENALTY: 5,
    PASS_OUT_TAXI_FEE: 150,
    PASS_OUT_HEALTH_PENALTY: 15,
    PASS_OUT_RESET_ENERGY: 80,
    LATE_WORK_CUTOFF_MIN: 555, // หลัง 09:15 น. มาสาย
    LATE_PAY_PENALTY_RATE: 0.20,
    DAILY_FOOD_DRAIN: 15,
    GOAL_MONEY: 50000,
    RENT_INTERVAL: 4,
    RENT_AMOUNT: 3000,
    BANK_INTEREST_RATE: 0.02,
    RENT_DEBT_HAPPY_PENALTY: 20,
    RENT_GARNISH_RATE: 0.30,
    LOTTERY_TICKET_PRICE: 200,
    LOTTERY_TWO_DIGIT_PRICE: 100,
    LOTTERY_MAX_TICKETS_PER_DRAW: 3,
    LOTTERY_EXACT_PRIZE: 3000,
    LOTTERY_EXACT_HAPPY: 25,
    LOTTERY_REVERSE_PRIZE: 500,
    LOTTERY_REVERSE_HAPPY: 10,
    LOTTERY_MISS_HAPPY_PENALTY: 5,
    JOB_EXP_PER_SHIFT: 25,
    JOB_PROMO_PAY_BONUS: 0.15,
    HOSPITAL_BILL: 1200,
    HOSPITAL_RESET_HEALTH: 50,
    DAY_NAMES_TH: [
      '',
      'วันจันทร์',
      'วันอังคาร',
      'วันพุธ',
      'วันพฤหัสบดี',
      'วันศุกร์',
      'วันเสาร์',
      'วันอาทิตย์'
    ],
    DAY_SHORT_TH: ['', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.']
  };

  var DEFAULT_GOAL_TARGETS = {
    wealth: 80,
    career: 80,
    education: 80,
    happiness: 80
  };

  var PLAYER_BG_COLORS = ['blue', 'pink', 'gold', 'mint', 'purple', 'orange'];

  var LIFE_BACKGROUNDS = [
    {
      id: 'dorm_kid',
      title: 'เด็กหอสู้ชีวิต',
      icon: 'key',
      tagline: 'เริ่มต้นสมดุล พร้อมข้าวกล่องติดตู้เย็น',
      perkSummary: '฿2,500 • เสบียง 1 ชุด • พลังงานมาตรฐาน',
      cash: 2500,
      foodStock: 1,
      happiness: 55,
      education: 0,
      luck: 0,
      energyDrainMult: 1.0,
      studyBonus: 0,
      herbalInhalers: 0
    },
    {
      id: 'fallen_rich',
      title: 'ลูกคุณหนูตกอับ',
      icon: 'crown',
      tagline: 'ทุนหนาและใจฟู แต่เหนื่อยไวกว่าชาวบ้าน',
      perkSummary: '฿5,500 • สุข 75% • พลังลดไว +15%',
      cash: 5500,
      foodStock: 0,
      happiness: 75,
      education: 0,
      luck: 0,
      energyDrainMult: 1.15,
      studyBonus: 0,
      herbalInhalers: 0
    },
    {
      id: 'nerd_scholar',
      title: 'เด็กทุนสายเนิร์ด',
      icon: 'grad_cap',
      tagline: 'ทุนน้อยแต่หัวไว เข้าเรียนมหาลัยคุ้มสุด',
      perkSummary: '฿1,200 • เรียนเริ่ม 20% • EXP เรียน +4%/ครั้ง',
      cash: 1200,
      foodStock: 1,
      happiness: 50,
      education: 20,
      luck: 0,
      energyDrainMult: 1.0,
      studyBonus: 4,
      herbalInhalers: 0
    },
    {
      id: 'lucky_mu',
      title: 'สายมูตัวตึง',
      icon: 'lottery',
      tagline: 'พกดวงมาเต็มกระเป๋า พร้อมยาดมคู่ใจ',
      perkSummary: '฿2,000 • ดวง +40% • ยาดมสมุนไพร 1 ชิ้น',
      cash: 2000,
      foodStock: 1,
      happiness: 60,
      education: 0,
      luck: 40,
      energyDrainMult: 1.0,
      studyBonus: 0,
      herbalInhalers: 1
    }
  ];

  var LIFE_BACKGROUNDS_MAP = {};
  LIFE_BACKGROUNDS.forEach(function (bg) {
    LIFE_BACKGROUNDS_MAP[bg.id] = bg;
  });

  var AI_STYLES = [
    { id: 'workaholic', title: 'สายบ้างาน', desc: 'เข้ากะปั่นเงินรัว ๆ ไม่มีวันหยุด' },
    { id: 'scholar', title: 'สายเรียนเกียรตินิยม', desc: 'มุ่งจบ ป.โท ก่อนไต่อาชีพตัวท็อป' },
    { id: 'gambler', title: 'สายเสี่ยงดวง', desc: 'แวะแผงหวย & ใช้เงินเติมความสุขเก่ง' }
  ];

  var WIN_MODES = [
    { id: 'classic_4goals', title: 'ครบ 4 ด้าน 100%', maxDays: null },
    { id: 'sprint_14days', title: 'แข่ง 14 วัน คะแนนสูงสุด', maxDays: 14 }
  ];

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function formatTime(minutes) {
    var m = ((Math.round(minutes) % 1440) + 1440) % 1440;
    var hh = Math.floor(m / 60);
    var mm = m % 60;
    return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm + ' น.';
  }

  function formatDuration(minutes) {
    var m = Math.max(0, Math.round(minutes));
    var h = Math.floor(m / 60);
    var rem = m % 60;
    if (h > 0 && rem > 0) return h + ' ชม. ' + rem + ' น.';
    if (h > 0) return h + ' ชม.';
    return rem + ' นาที';
  }

  function getDayName(dayOfWeek) {
    return CONSTANTS.DAY_NAMES_TH[dayOfWeek] || 'วันจันทร์';
  }

  function getDayShort(dayOfWeek) {
    return CONSTANTS.DAY_SHORT_TH[dayOfWeek] || 'จ.';
  }

  function getTimePeriod(minutes) {
    var m = ((Math.round(minutes) % 1440) + 1440) % 1440;
    if (m >= 300 && m < 480) {
      return { id: 'morning', label: 'เช้าตรู่', icon: 'sunrise' };
    }
    if (m >= 480 && m < 1020) {
      return { id: 'day', label: 'กลางวัน', icon: 'sun' };
    }
    if (m >= 1020 && m < 1140) {
      return { id: 'evening', label: 'เย็น', icon: 'sunset' };
    }
    return { id: 'night', label: 'กลางคืน', icon: 'moon' };
  }

  function isRushHour(minutes) {
    if (CONSTANTS.OPEN_24H_TEST_MODE) return false;
    var m = ((Math.round(minutes) % 1440) + 1440) % 1440;
    // 07:30 - 09:00 น. (450-540) และ 17:00 - 19:00 น. (1020-1140)
    return (m >= 450 && m <= 540) || (m >= 1020 && m <= 1140);
  }

  function createActor(id, name, isAI) {
    return {
      id: id,
      name: name,
      isAI: Boolean(isAI),
      location: 'dorm',
      cash: 2500,
      bank: 0,
      food: 75,
      foodStock: 1,
      happiness: 55,
      health: 100,
      energy: 100,
      currentMinutes: CONSTANTS.WAKE_UP_MINUTES,
      dayOfWeek: 1,
      week: 1,
      lastSettledWeek: 0,
      consecutiveWorkShifts: 0,
      lateWakeNextDay: false,
      passedOutCount: 0,
      jobId: null,
      jobExp: 0,
      jobPromoCount: 0,
      career: 0,
      education: 0,
      courseProgress: {},
      completedCourses: [],
      items: [],
      appearance: null,
      backgroundId: 'dorm_kid',
      luck: 0,
      energyDrainMult: 1.0,
      studyBonus: 0,
      herbalInhalers: 0,
      cannedCoffee: 0,
      actionCards: [],
      pets: [],
      rentDebt: 0,
      doublePayActive: false,
      rainCursePending: false,
      cards: [],
      statuses: [],
      ateFoodToday: false,
      workedToday: false,
      turnsTaken: 0,
      cardEffects: {
        freeTravelThisTurn: false,
        doubleNextWorkOrStudy: false,
        doubleTravelEnergyNextTurn: false,
        doubleTravelEnergyActive: false,
        nextTurnEnergyPenalty: 0,
        brokenSandalsThisTurn: false,
        blockSavingsSpyThisTurn: false,
        extraActivityEnergyThisTurn: 0
      },
      activeQuest: null,
      completedQuestIds: [],
      questsDoneCount: 0,
      lotteryUsedThisWeek: false,
      lotteryTickets: [],
      totalEarned: 0
    };
  }

  function assignNewQuest(actor) {
    var quests = LifeGrind.DATA.QUESTS;
    if (!quests || quests.length === 0) return null;

    var allItemsOwned =
      actor.items.length >= (LifeGrind.DATA.ITEMS ? LifeGrind.DATA.ITEMS.length : 6);
    var pool = quests.filter(function (q) {
      if (q.trigger === 'study' && actor.education >= 100) return false;
      if (q.trigger === 'buy_item' && allItemsOwned) return false;
      if (q.trigger === 'apply_job' && actor.jobId === 'founder') return false;
      return actor.completedQuestIds.indexOf(q.id) === -1;
    });

    if (pool.length === 0) {
      actor.completedQuestIds = [];
      pool = quests.filter(function (q) {
        if (q.trigger === 'study' && actor.education >= 100) return false;
        if (q.trigger === 'buy_item' && allItemsOwned) return false;
        return true;
      });
    }
    if (pool.length === 0) pool = quests.slice();

    var picked = pool[Math.floor(Math.random() * pool.length)];
    actor.activeQuest = {
      id: picked.id,
      title: picked.title,
      desc: picked.desc,
      icon: picked.icon,
      trigger: picked.trigger,
      target: picked.target,
      progress: 0,
      reward: picked.reward
    };
    return actor.activeQuest;
  }

  function advanceQuest(actor, triggers) {
    if (!actor.activeQuest) {
      assignNewQuest(actor);
    }
    var aq = actor.activeQuest;
    if (!aq) return null;

    var list = Array.isArray(triggers) ? triggers : [triggers];
    if (list.indexOf(aq.trigger) === -1) return null;

    aq.progress += 1;
    if (aq.progress < aq.target) return null;

    var rew = aq.reward || {};
    var completed = {
      id: aq.id,
      title: aq.title,
      icon: aq.icon,
      reward: rew
    };

    if (rew.cash) {
      actor.cash += rew.cash;
      actor.totalEarned += rew.cash;
    }
    if (rew.happiness) {
      actor.happiness = clamp(actor.happiness + rew.happiness, 0, 100);
    }
    if (rew.health) {
      actor.health = clamp(actor.health + rew.health, 0, 100);
    }
    if (rew.career) {
      actor.career = clamp(actor.career + rew.career, 0, 100);
    }

    actor.questsDoneCount += 1;
    actor.completedQuestIds.push(aq.id);
    assignNewQuest(actor);
    return completed;
  }

  function createActorFromProfile(profile, index) {
    var prof = profile || {};
    var bg = LIFE_BACKGROUNDS_MAP[prof.backgroundId || 'dorm_kid'] || LIFE_BACKGROUNDS[0];
    var fallbackName = prof.isAI ? 'บอท #' + (index + 1) : 'ผู้เล่น ' + (index + 1);
    var cleanName =
      typeof prof.name === 'string' && prof.name.trim()
        ? prof.name.trim().slice(0, 16)
        : fallbackName;
    var defaultAppearance =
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
    var fallbackColor = PLAYER_BG_COLORS[(index || 0) % PLAYER_BG_COLORS.length];
    var ap = prof.appearance
      ? Object.assign({}, defaultAppearance, prof.appearance)
      : Object.assign({}, defaultAppearance, { bgColor: fallbackColor });
    if (!ap.bgColor) ap.bgColor = fallbackColor;

    var actorId = prof.id || 'p_' + (index + 1);
    var actor = createActor(actorId, cleanName, Boolean(prof.isAI));
    actor.isHost = Boolean(prof.isHost);
    actor.isLocalControlled = Boolean(prof.isLocalControlled);
    actor.backgroundId = bg.id;
    actor.cash = bg.cash;
    actor.foodStock = bg.foodStock;
    actor.happiness = bg.happiness;
    actor.education = bg.education;
    actor.luck = bg.luck;
    actor.energyDrainMult = bg.energyDrainMult;
    actor.studyBonus = bg.studyBonus;
    actor.herbalInhalers = bg.herbalInhalers;
    actor.cannedCoffee = 1;
    actor.actionCards = ['card_double_pay'];
    actor.cards =
      LifeGrind.Cards && LifeGrind.Cards.drawStartingHand
        ? LifeGrind.Cards.drawStartingHand(2)
        : [];
    actor.statuses = [];
    actor.ateFoodToday = false;
    actor.workedToday = false;
    actor.turnsTaken = 0;
    actor.cardEffects = {
      freeTravelThisTurn: false,
      doubleNextWorkOrStudy: false,
      doubleTravelEnergyNextTurn: false,
      doubleTravelEnergyActive: false,
      nextTurnEnergyPenalty: 0
    };
    actor.appearance = ap;
    assignNewQuest(actor);
    return actor;
  }

  function createInitialGameState(config) {
    var cfg = config || {};
    var aiStyle = cfg.aiStyle || 'workaholic';
    var winMode = cfg.winMode === 'sprint_14days' ? 'sprint_14days' : 'classic_4goals';

    var rawPlayers = Array.isArray(cfg.players) && cfg.players.length >= 2 ? cfg.players.slice(0, 6) : null;
    if (!rawPlayers) {
      rawPlayers = [
        {
          id: 'player_1',
          name: cfg.playerName || 'คุณ',
          isHost: true,
          isAI: false,
          isLocalControlled: true,
          backgroundId: cfg.backgroundId || 'dorm_kid',
          appearance: cfg.appearance || null
        },
        {
          id: 'bot_1',
          name: 'บอทปอนด์',
          isHost: false,
          isAI: true,
          isLocalControlled: false,
          backgroundId: 'dorm_kid',
          appearance:
            LifeGrind.Avatar && LifeGrind.Avatar.getPondAppearance
              ? LifeGrind.Avatar.getPondAppearance()
              : { skinColor: 'mascot', hairStyle: 'cap_back', hairColor: 'black', faceStyle: 'goofy', outfitStyle: 'hoodie', bgColor: 'pink' }
        }
      ];
    }

    var players = rawPlayers.map(function (prof, idx) {
      return createActorFromProfile(prof, idx);
    });

    var rawTargets = cfg.goalTargets || {};
    var goalTargets = {
      wealth: clamp(Number(rawTargets.wealth) || DEFAULT_GOAL_TARGETS.wealth, 50, 100),
      career: clamp(Number(rawTargets.career) || DEFAULT_GOAL_TARGETS.career, 50, 100),
      education: clamp(Number(rawTargets.education) || DEFAULT_GOAL_TARGETS.education, 50, 100),
      happiness: clamp(Number(rawTargets.happiness) || DEFAULT_GOAL_TARGETS.happiness, 50, 100)
    };

    return {
      week: 1,
      dayOfWeek: 1,
      currentMinutes: CONSTANTS.WAKE_UP_MINUTES,
      totalDays: 1,
      roundNumber: 1,
      roundCount: 0,
      started: false,
      gameOver: false,
      winner: null,
      stateVersion: 1,
      settings: {
        aiStyle: aiStyle,
        winMode: winMode,
        maxDays: winMode === 'sprint_14days' ? 14 : null,
        goalTargets: goalTargets
      },
      players: players,
      currentPlayerIndex: 0,
      marketSaleOwnerId: null,
      marketSaleDiscount: 0,
      foodFestivalDiscount: 0,
      lastRoundEvent: null,
      pendingRoundEvent: null,
      lastLotteryResult: null,
      pendingLotteryResult: null,
      pendingLifeTwist: null,
      lastBotLifeTwist: null,
      lastTurnDrawResult: null,
      pendingEvent: null,
      lastDayReport: null,
      usedEventIds: []
    };
  }

  function ensureCardEffects(actor) {
    if (!actor) return null;
    var base = {
      freeTravelThisTurn: false,
      doubleNextWorkOrStudy: false,
      doubleTravelEnergyNextTurn: false,
      doubleTravelEnergyActive: false,
      nextTurnEnergyPenalty: 0,
      brokenSandalsThisTurn: false,
      blockSavingsSpyThisTurn: false,
      extraActivityEnergyThisTurn: 0
    };
    actor.cardEffects = Object.assign(base, actor.cardEffects || {});
    if (!Array.isArray(actor.cards)) {
      actor.cards = actor.cards ? Object.values(actor.cards) : [];
    }
    return actor.cardEffects;
  }

  function drawCardForActor(actor, cardIdOverride) {
    if (!actor || !LifeGrind.Cards) {
      return { ok: false, full: false, cardId: null, cardName: null };
    }
    ensureCardEffects(actor);
    var maxHand = LifeGrind.Cards.MAX_HAND_SIZE || 5;
    if (actor.cards.length >= maxHand) {
      return { ok: false, full: true, cardId: null, cardName: null };
    }
    var cid = cardIdOverride || LifeGrind.Cards.drawRandomCardId();
    var cObj = LifeGrind.Cards.getCardById(cid);
    if (!cObj) {
      return { ok: false, full: false, cardId: null, cardName: null };
    }
    actor.cards.push(cid);
    return { ok: true, full: false, cardId: cid, cardName: cObj.name, card: cObj };
  }

  var STATUS_EFFECTS = [
    {
      id: 'starving',
      name: 'หิวจนจะตายแล้ว',
      shortName: 'หิวจัด',
      icon: 'status_starving',
      tone: 'danger',
      effectText: 'วันถัดไปพลังงานเริ่มต้นลดลง 25% และทำงานได้เงินลดลง 20%',
      cureText: 'กินอาหารที่ตลาดโต้รุ่ง, อุ่นข้าวกล่องเสบียง หรือกินหมูกระทะ'
    },
    {
      id: 'torn_clothes',
      name: 'เสื้อผ้าขาด',
      shortName: 'เสื้อขาด',
      icon: 'status_torn',
      tone: 'danger',
      effectText: 'สมัครงานใหม่ไม่ได้ และเสียความสุข -6% เมื่อเดินผ่านหรือเข้าห้าง',
      cureText: 'ซื้อเสื้อผ้าชุดใหม่หรือไอเทม/ของใช้ที่ห้างสรรพสินค้าหรือตลาดโต้รุ่ง'
    },
    {
      id: 'dark_circles',
      name: 'ขอบตาดำ (อดนอน)',
      shortName: 'อดนอน',
      icon: 'status_tired',
      tone: 'warn',
      effectText: 'เข้าเรียนที่มหาวิทยาลัยได้ความรู้ (EXP/การศึกษา) ลดลง 40%',
      cureText: 'เข้านอนพักที่หอพักก่อนเวลา 23:00 น. ในวันถัดไป'
    },
    {
      id: 'back_pain',
      name: 'ปวดหลังวัยรุ่น',
      shortName: 'ปวดหลัง',
      icon: 'status_backpain',
      tone: 'warn',
      effectText: 'เดินทางเสียพลังงานเพิ่มขึ้น (+50%) จนกว่าจะได้รับการพักผ่อน',
      cureText: 'งีบพักที่หอพักป้าสมร หรือใช้ยาดมสมุนไพร'
    },
    {
      id: 'daydreaming',
      name: 'เหม่อลอย',
      shortName: 'เหม่อลอย',
      icon: 'status_daydream',
      tone: 'danger',
      effectText: 'ต้องการคนเยียวยาใจ! ทำงานและเรียนประสิทธิภาพลดลง 10%',
      cureText: 'กินหมูกระทะ, ช้อปปิ้งที่ห้าง หรือใช้ยาดมสมุนไพร/การ์ดยาดม'
    },
    {
      id: 'broken_sandals',
      name: 'รองเท้าแตะขาด',
      shortName: 'รองเท้าขาด',
      icon: 'status_sandals',
      tone: 'warn',
      effectText: 'เทิร์นนี้เดินทางเสียเวลาเพิ่ม 2 เท่า!',
      cureText: 'ซื้อรองเท้าแตะคู่ใหม่ที่ตลาดโต้รุ่งหรือห้างสรรพสินค้า (฿150)'
    },
    {
      id: 'no_internet',
      name: 'เน็ตลดสปีด / เน็ตหมด',
      shortName: 'เน็ตลดสปีด',
      icon: 'status_phone',
      tone: 'danger',
      effectText: 'ไม่สามารถกดส่องเงินเก็บเพื่อนในเทิร์นนี้ได้',
      cureText: 'ซ่อมเสร็จอัตโนมัติเมื่อจบเทิร์นนี้'
    },
    {
      id: 'diarrhea',
      name: 'ท้องเสีย',
      shortName: 'ท้องเสีย',
      icon: 'status_diarrhea',
      tone: 'danger',
      effectText: 'ความหิวลดเร็วขึ้น +50% และทำกิจกรรม/ทำงานเสียพลังงานเพิ่ม',
      cureText: 'งีบพักที่หอพักป้าสมร, อุ่นข้าวกล่องเสบียง หรือใช้ยาดมสมุนไพร'
    },
    {
      id: 'boba_withdrawal',
      name: 'ลงแดงชานม',
      shortName: 'ลงแดงชานม',
      icon: 'status_boba',
      tone: 'warn',
      effectText: 'ขาดน้ำตาลใจจะขาด! ทำงานหรือเรียนเสียความสุขเพิ่ม -6% ต่อครั้ง',
      cureText: 'ซื้ออาหาร/เครื่องดื่มที่ตลาดโต้รุ่ง, กินหมูกระทะ หรือเที่ยวห้างสรรพสินค้า'
    }
  ];

  var STATUS_EFFECTS_MAP = {};
  STATUS_EFFECTS.forEach(function (st) {
    STATUS_EFFECTS_MAP[st.id] = st;
  });

  var LIFE_TWIST_CARDS = [
    {
      id: 'twist_hungry',
      name: 'หิวมากๆ',
      isLucky: false,
      icon: 'status_starving',
      subtitle:
        'ท้องร้องสนั่นหอ! ติดสถานะหิวจนจะตายแล้ว (พลังงานลด -25%, ทำงานได้เงินลดลง 20% จนกว่าจะกินข้าว/หมูกระทะ)'
    },
    {
      id: 'twist_torn_clothes',
      name: 'เสื้อขาด',
      isLucky: false,
      icon: 'status_torn',
      subtitle:
        'เสื้อเกี่ยวประตูหอขาดวิ่น! ติดสถานะเสื้อผ้าขาด (ความสุข -10%, สมัครงานใหม่ไม่ได้ จนกว่าจะซื้อเสื้อที่ห้างหรือตลาดโต้รุ่ง)'
    },
    {
      id: 'twist_heartbroken',
      name: 'ต้องการคนมาเยียวยาใจ',
      isLucky: false,
      icon: 'status_daydream',
      subtitle:
        'ความสุขลดทันที -25% และติดสถานะเหม่อลอย (แก้ได้ด้วยการกินหมูกระทะ, ช้อปปิ้ง หรือใช้ยาดม/การ์ดยาดม)'
    },
    {
      id: 'twist_broken_sandals',
      name: 'รองเท้าแตะขาด',
      isLucky: false,
      icon: 'status_sandals',
      subtitle:
        'หูคีบขาดกลางซอย! เทิร์นนี้เดินทางเสียเวลาเพิ่ม 2 เท่า (แก้ได้โดยซื้อรองเท้าใหม่ที่ตลาดโต้รุ่งหรือห้าง)'
    },
    {
      id: 'twist_broken_phone',
      name: 'มือถือพัง/เน็ตหมด',
      isLucky: false,
      icon: 'status_phone',
      subtitle: 'หน้าจอดับสนิท! เสียเงินค่าซ่อม ฿300 และกดส่องเงินเก็บเพื่อนไม่ได้ในเทิร์นนี้'
    },
    {
      id: 'twist_youth_back_pain',
      name: 'ปวดหลังวัยรุ่น',
      isLucky: false,
      icon: 'status_backpain',
      subtitle: 'ออฟฟิศซินโดรมถามหา! ทุกกิจกรรมในเทิร์นนี้เสียพลังงานเพิ่ม +10%'
    },
    {
      id: 'twist_found_cash',
      name: 'เก็บเงินได้ข้างทาง',
      isLucky: true,
      icon: 'cash',
      subtitle: 'การ์ดโชคดี! เจอแบงก์พันหล่นข้างทาง รับเงินสดทันที +฿1,000 และความสุข +15%'
    },
    {
      id: 'twist_super_fit',
      name: 'ตื่นมาฟิตเปรี๊ยะ',
      isLucky: true,
      icon: 'energy',
      subtitle: 'การ์ดโชคดี! เติมพลังงานเต็ม 100% และเทิร์นนี้เดินทางฟรีไม่เสียพลังงาน'
    },
    {
      id: 'twist_diarrhea',
      name: 'ท้องเสียเฉียบพลัน',
      isLucky: false,
      icon: 'status_diarrhea',
      subtitle: 'ส้มตำปูปลาร้าพ่นพิษ! ติดสถานะ "ท้องเสีย" ความหิวลดเร็ว & เสียพลังงานเพิ่ม (งีบหอพักหรือใช้ยาดมช่วยได้)'
    },
    {
      id: 'twist_boba_withdrawal',
      name: 'ลงแดงชานม',
      isLucky: false,
      icon: 'status_boba',
      subtitle: 'ไถฟีดเจอรีวิวชาไข่มุกจนใจสั่น! ทำงาน/เรียนความสุขลดเพิ่ม -6% (แวะซื้อของกินตลาด/ห้าง/หมูกระทะแก้หาย)'
    }
  ];

  var LIFE_TWIST_CARDS_MAP = {};
  LIFE_TWIST_CARDS.forEach(function (lc) {
    LIFE_TWIST_CARDS_MAP[lc.id] = lc;
  });

  function isLifeTwistTurn(turnNumber) {
    var n = Number(turnNumber) || 0;
    return n >= 4 && (n - 4) % 3 === 0;
  }

  function hasPendingLifeTwistFor(gameState, actorId) {
    return Boolean(
      gameState &&
        gameState.pendingLifeTwist &&
        !gameState.pendingLifeTwist.resolved &&
        gameState.pendingLifeTwist.actorId === actorId
    );
  }

  function applyLifeTwistCard(gameState, actor, cardIdOverride, turnNumOverride) {
    if (!actor) return { ok: false, error: 'ไม่พบผู้เล่น' };
    var card =
      (cardIdOverride && LIFE_TWIST_CARDS_MAP[cardIdOverride]) ||
      LIFE_TWIST_CARDS[Math.floor(Math.random() * LIFE_TWIST_CARDS.length)];
    var ce = ensureCardEffects(actor);
    var changes = [];
    var turnNum =
      Number(turnNumOverride) ||
      (gameState && gameState.pendingLifeTwist && Number(gameState.pendingLifeTwist.turnNumber)) ||
      (actor.turnsTaken || 0) + 1;

    if (card.id === 'twist_hungry') {
      addStatus(actor, 'starving', changes);
      actor.energy = clamp((actor.energy || 100) - 25, 10, 100);
    } else if (card.id === 'twist_torn_clothes') {
      addStatus(actor, 'torn_clothes', changes);
      actor.happiness = clamp((actor.happiness || 55) - 10, 0, 100);
    } else if (card.id === 'twist_heartbroken') {
      actor.happiness = clamp((actor.happiness || 55) - 25, 0, 100);
      addStatus(actor, 'daydreaming', changes);
    } else if (card.id === 'twist_broken_sandals') {
      addStatus(actor, 'broken_sandals', changes);
      ce.brokenSandalsThisTurn = true;
    } else if (card.id === 'twist_broken_phone') {
      actor.cash = Math.max(0, (actor.cash || 0) - 300);
      addStatus(actor, 'no_internet', changes);
      ce.blockSavingsSpyThisTurn = true;
    } else if (card.id === 'twist_youth_back_pain') {
      addStatus(actor, 'back_pain', changes);
      ce.extraActivityEnergyThisTurn = (ce.extraActivityEnergyThisTurn || 0) + 10;
    } else if (card.id === 'twist_found_cash') {
      actor.cash = (actor.cash || 0) + 1000;
      actor.totalEarned = (actor.totalEarned || 0) + 1000;
      actor.happiness = clamp((actor.happiness || 55) + 15, 0, 100);
    } else if (card.id === 'twist_super_fit') {
      actor.energy = 100;
      ce.freeTravelThisTurn = true;
    } else if (card.id === 'twist_diarrhea') {
      addStatus(actor, 'diarrhea', changes);
      actor.food = clamp((actor.food || 60) - 15, 0, 100);
      actor.energy = clamp((actor.energy || 100) - 10, 5, 100);
    } else if (card.id === 'twist_boba_withdrawal') {
      addStatus(actor, 'boba_withdrawal', changes);
      actor.happiness = clamp((actor.happiness || 55) - 8, 0, 100);
    }

    if (
      gameState &&
      gameState.pendingLifeTwist &&
      gameState.pendingLifeTwist.actorId === actor.id
    ) {
      gameState.pendingLifeTwist = null;
    }
    if (gameState) {
      syncGameClockFromActivePlayer(gameState, actor);
    }

    return {
      ok: true,
      card: card,
      isLucky: Boolean(card.isLucky),
      sound: card.isLucky ? 'success' : 'error',
      turnNumber: turnNum,
      actorId: actor.id,
      actorName: actor.name,
      statusChanges: changes,
      feedText: actor.name + ' เปิดการ์ดรอบ ' + turnNum + " ได้ '" + card.name + "'!",
      detailText: card.subtitle
    };
  }

  function ensureStatuses(actor) {
    if (!actor) return [];
    if (!Array.isArray(actor.statuses)) {
      actor.statuses = actor.statuses ? Object.values(actor.statuses) : [];
    }
    return actor.statuses;
  }

  function hasStatus(actor, statusId) {
    return ensureStatuses(actor).indexOf(statusId) !== -1;
  }

  function addStatus(actor, statusId, logArr) {
    if (!actor || !STATUS_EFFECTS_MAP[statusId]) return false;
    var list = ensureStatuses(actor);
    if (list.indexOf(statusId) !== -1) return false;
    list.push(statusId);
    if (Array.isArray(logArr)) {
      var st = STATUS_EFFECTS_MAP[statusId];
      logArr.push({ type: 'added', statusId: statusId, statusName: st.name, icon: st.icon });
    }
    return true;
  }

  function removeStatus(actor, statusId, logArr) {
    if (!actor) return false;
    var list = ensureStatuses(actor);
    var idx = list.indexOf(statusId);
    if (idx === -1) return false;
    list.splice(idx, 1);
    if (Array.isArray(logArr)) {
      var st = STATUS_EFFECTS_MAP[statusId];
      logArr.push({
        type: 'cured',
        statusId: statusId,
        statusName: st ? st.name : statusId,
        icon: st ? st.icon : 'sparkle'
      });
    }
    return true;
  }

  function getEffectivePrice(basePrice, gameState, options) {
    var marketDisc =
      gameState && gameState.marketSaleOwnerId
        ? Number(gameState.marketSaleDiscount) || 0
        : 0;
    var foodDisc =
      options && options.isFood && gameState
        ? Number(gameState.foodFestivalDiscount) || 0
        : 0;
    var disc = Math.max(marketDisc, foodDisc);
    return Math.max(1, Math.round(Number(basePrice || 0) * (1 - disc)));
  }

  function getActivePlayer(gameState) {
    if (!gameState || !Array.isArray(gameState.players) || gameState.players.length === 0) {
      return null;
    }
    var idx = Number(gameState.currentPlayerIndex) || 0;
    if (idx < 0 || idx >= gameState.players.length) idx = 0;
    return gameState.players[idx];
  }

  function getPlayerById(gameState, playerId) {
    if (!gameState || !Array.isArray(gameState.players) || !playerId) return null;
    for (var i = 0; i < gameState.players.length; i++) {
      if (gameState.players[i].id === playerId) return gameState.players[i];
    }
    return null;
  }

  function syncGameClockFromActivePlayer(gameState, actor) {
    if (!gameState || !actor) return;
    var active = getActivePlayer(gameState);
    if (!active || actor.id !== active.id) return;
    gameState.currentMinutes = actor.currentMinutes;
    gameState.dayOfWeek = actor.dayOfWeek;
    gameState.week = actor.week;
  }

  function syncGameClockFromPlayer(gameState, actor) {
    syncGameClockFromActivePlayer(gameState, actor);
  }

  function normalizeLotteryNumber(raw) {
    if (raw === null || raw === undefined) return null;
    var s = String(raw).trim();
    if (!/^\d{1,2}$/.test(s)) return null;
    var num = parseInt(s, 10);
    if (isNaN(num) || num < 0 || num > 99) return null;
    return (num < 10 ? '0' : '') + num;
  }

  function randomLotteryNumber() {
    var n = Math.floor(Math.random() * 100);
    return (n < 10 ? '0' : '') + n;
  }

  function drawCityLottery(gameState, winningNumberOverride) {
    if (!gameState || !Array.isArray(gameState.players) || gameState.players.length === 0) {
      return null;
    }
    var roundNum = gameState.roundCount || 3;
    var winningNum =
      winningNumberOverride !== undefined && winningNumberOverride !== null
        ? normalizeLotteryNumber(winningNumberOverride)
        : null;

    var pool = [];
    var anyLuckyMu = false;
    gameState.players.forEach(function (pl) {
      if (!pl) return;
      var tList = Array.isArray(pl.lotteryTickets) ? pl.lotteryTickets : [];
      if (tList.length > 0 && pl.backgroundId === 'lucky_mu') anyLuckyMu = true;
      var w = 1 + (Number(pl.luck) || 0) * 0.03 + (pl.backgroundId === 'lucky_mu' ? 1.0 : 0);
      tList.forEach(function (num) {
        var norm = normalizeLotteryNumber(num);
        if (norm) pool.push({ num: norm, weight: w });
      });
    });

    if (!winningNum) {
      if (pool.length > 0) {
        var totalW = pool.reduce(function (acc, it) {
          return acc + it.weight;
        }, 0);
        var pickWeightedTicket = function () {
          var r = Math.random() * totalW;
          var acc = 0;
          for (var k = 0; k < pool.length; k++) {
            acc += pool[k].weight;
            if (r <= acc) return pool[k].num;
          }
          return pool[0].num;
        };
        var exactBoost = Math.min(0.35, 0.22 + (anyLuckyMu ? 0.08 : 0));
        var roll = Math.random();
        if (roll < exactBoost) {
          winningNum = pickWeightedTicket();
        } else if (roll < exactBoost + 0.12) {
          var chosenT = pickWeightedTicket();
          winningNum = chosenT[1] + chosenT[0];
        } else {
          winningNum = randomLotteryNumber();
        }
      } else {
        winningNum = randomLotteryNumber();
      }
    }

    var reversedNum = winningNum[1] + winningNum[0];
    var hasPalindrome = winningNum[0] === winningNum[1];
    var hasAnyWinner = false;
    var hasAnyBuyer = false;

    var playerResults = gameState.players.map(function (pl) {
      var rawTickets = Array.isArray(pl.lotteryTickets)
        ? pl.lotteryTickets.slice()
        : pl.lotteryTickets
        ? Object.values(pl.lotteryTickets)
        : [];
      var tickets = rawTickets
        .map(function (t) {
          return normalizeLotteryNumber(t);
        })
        .filter(Boolean);

      if (tickets.length === 0) {
        pl.lotteryTickets = [];
        return {
          playerId: pl.id,
          playerName: pl.name,
          playerColor: pl.appearance && pl.appearance.bgColor ? pl.appearance.bgColor : 'blue',
          tickets: [],
          status: 'none',
          prize: 0,
          happyDelta: 0,
          label: 'ไม่ได้ซื้อหวยงวดนี้'
        };
      }

      hasAnyBuyer = true;
      var exactCount = 0;
      var reverseCount = 0;
      tickets.forEach(function (t) {
        if (t === winningNum) exactCount++;
        else if (!hasPalindrome && t === reversedNum) reverseCount++;
      });

      var prize = 0;
      var happyDelta = 0;
      var status = 'miss';
      var label = 'กินแห้วไปตามระเบียบ! (ความสุข -' + CONSTANTS.LOTTERY_MISS_HAPPY_PENALTY + '%)';

      if (exactCount > 0 || reverseCount > 0) {
        hasAnyWinner = true;
        prize =
          exactCount * CONSTANTS.LOTTERY_EXACT_PRIZE +
          reverseCount * CONSTANTS.LOTTERY_REVERSE_PRIZE;
        happyDelta =
          exactCount * CONSTANTS.LOTTERY_EXACT_HAPPY +
          reverseCount * CONSTANTS.LOTTERY_REVERSE_HAPPY;
        pl.cash = (pl.cash || 0) + prize;
        pl.totalEarned = (pl.totalEarned || 0) + prize;
        pl.happiness = clamp((pl.happiness || 55) + happyDelta, 0, 100);
        status = exactCount > 0 ? 'exact' : 'reverse';
        label =
          exactCount > 0
            ? 'ถูกรางวัลตรงเลข! +฿' + prize.toLocaleString('en-US') + ' (สุข +' + happyDelta + '%)'
            : 'ถูกเลขกลับ! รับปลอบใจ +฿' + prize.toLocaleString('en-US') + ' (สุข +' + happyDelta + '%)';
      } else {
        happyDelta = -CONSTANTS.LOTTERY_MISS_HAPPY_PENALTY;
        pl.happiness = clamp((pl.happiness || 55) - CONSTANTS.LOTTERY_MISS_HAPPY_PENALTY, 0, 100);
      }

      // ล้างสลากของงวดเก่าทิ้งทุกคนเพื่อเริ่มงวดใหม่
      pl.lotteryTickets = [];

      return {
        playerId: pl.id,
        playerName: pl.name,
        playerColor: pl.appearance && pl.appearance.bgColor ? pl.appearance.bgColor : 'blue',
        tickets: tickets,
        status: status,
        prize: prize,
        happyDelta: happyDelta,
        label: label
      };
    });

    return {
      id: 'lot_' + roundNum + '_' + winningNum + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      roundCount: roundNum,
      winningNumber: winningNum,
      reversedNumber: reversedNum,
      hasAnyWinner: hasAnyWinner,
      hasAnyBuyer: hasAnyBuyer,
      sound: hasAnyWinner ? 'victory' : 'alert',
      results: playerResults,
      ts: Date.now()
    };
  }

  function triggerRoundCityEvent(gameState, eventIdOverride) {
    if (!gameState || !Array.isArray(gameState.players) || gameState.players.length === 0) {
      return null;
    }
    var roundNum = gameState.roundCount || 1;
    var chosenType = eventIdOverride;
    if (!chosenType) {
      var r = Math.random();
      if (r < 0.34) chosenType = 'city_relief';
      else if (r < 0.67) chosenType = 'city_food_fest';
      else chosenType = 'city_utility_hike';
    }

    var evId = 're_' + roundNum + '_' + chosenType + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);

    if (chosenType === 'city_relief') {
      gameState.players.forEach(function (pl) {
        if (!pl) return;
        pl.cash = (pl.cash || 0) + 500;
        pl.totalEarned = (pl.totalEarned || 0) + 500;
      });
      return {
        id: evId,
        type: 'city_relief',
        roundCount: roundNum,
        icon: 'cash',
        tone: 'green',
        sound: 'victory',
        title: 'โครงการเยียวยาชาวเมือง (รอบที่ ' + roundNum + ')!',
        subtitle: 'ผู้ว่าฯ แจกเงินช่วยเหลือผู้เล่นทุกคนในห้องทันที คนละ +฿500!'
      };
    }

    if (chosenType === 'city_food_fest') {
      gameState.foodFestivalDiscount = 0.50;
      return {
        id: evId,
        type: 'city_food_fest',
        roundCount: roundNum,
        icon: 'sale_tag',
        tone: 'purple',
        sound: 'victory',
        title: 'เทศกาลอาหารลดราคา 50% (รอบที่ ' + roundNum + ')!',
        subtitle: 'อาหารตลาดโต้รุ่งและร้านหมูกระทะลดครึ่งราคา 50% ตลอดรอบนี้!'
      };
    }

    gameState.players.forEach(function (pl) {
      if (!pl) return;
      pl.cash = Math.max(0, (pl.cash || 0) - 300);
    });
    return {
      id: evId,
      type: 'city_utility_hike',
      roundCount: roundNum,
      icon: 'warn',
      tone: 'danger',
      sound: 'alert',
      title: 'ประกาศฉุกเฉิน: ค่าน้ำค่าไฟขึ้นราคา (รอบที่ ' + roundNum + ')!',
      subtitle: 'ค่าครองชีพพุ่ง! ผู้เล่นทุกคนในห้องจ่ายค่าน้ำค่าไฟเพิ่มคนละ ฿300'
    };
  }

  function advanceTurn(gameState) {
    if (!gameState || !Array.isArray(gameState.players) || gameState.players.length === 0) return null;
    var nextIdx = ((Number(gameState.currentPlayerIndex) || 0) + 1) % gameState.players.length;
    gameState.currentPlayerIndex = nextIdx;
    gameState.pendingRoundEvent = null;
    gameState.pendingLotteryResult = null;
    if (nextIdx === 0) {
      gameState.roundNumber = (gameState.roundNumber || 1) + 1;
      gameState.roundCount = (gameState.roundCount || 0) + 1;
      gameState.totalDays = (gameState.totalDays || 1) + 1;
      gameState.foodFestivalDiscount = 0;

      if (gameState.roundCount > 0 && gameState.roundCount % 3 === 0) {
        var lottoRes = drawCityLottery(gameState);
        if (lottoRes) {
          gameState.lastLotteryResult = lottoRes;
          gameState.pendingLotteryResult = lottoRes;
        }
      } else if (gameState.roundCount === 1) {
        var roundEv = triggerRoundCityEvent(gameState);
        if (roundEv) {
          gameState.lastRoundEvent = roundEv;
          gameState.pendingRoundEvent = roundEv;
        }
      }
    }
    var nextActor = gameState.players[nextIdx];
    var ce = ensureCardEffects(nextActor);

    if (gameState.marketSaleOwnerId && nextActor.id === gameState.marketSaleOwnerId) {
      gameState.marketSaleOwnerId = null;
      gameState.marketSaleDiscount = 0;
    }

    if (ce.doubleTravelEnergyNextTurn) {
      ce.doubleTravelEnergyActive = true;
      ce.doubleTravelEnergyNextTurn = false;
    }
    if ((ce.nextTurnEnergyPenalty || 0) > 0) {
      nextActor.energy = clamp((nextActor.energy || 100) - ce.nextTurnEnergyPenalty, 15, 100);
      ce.nextTurnEnergyPenalty = 0;
    }

    gameState.lastTurnDrawResult = null;
    gameState.pendingLifeTwist = null;
    gameState.lastBotLifeTwist = null;
    if ((nextActor.turnsTaken || 0) >= 1) {
      var drawRes = drawCardForActor(nextActor);
      gameState.lastTurnDrawResult = {
        actorId: nextActor.id,
        ok: drawRes.ok,
        full: drawRes.full,
        cardId: drawRes.cardId,
        cardName: drawRes.cardName
      };
    }

    var nextTurnNumber = (nextActor.turnsTaken || 0) + 1;
    if (isLifeTwistTurn(nextTurnNumber)) {
      if (nextActor.isAI) {
        gameState.lastBotLifeTwist = applyLifeTwistCard(gameState, nextActor, null, nextTurnNumber);
      } else {
        gameState.pendingLifeTwist = {
          actorId: nextActor.id,
          actorName: nextActor.name,
          turnNumber: nextTurnNumber,
          resolved: false
        };
      }
    }

    syncGameClockFromActivePlayer(gameState, nextActor);
    return nextActor;
  }

  function numOr(v, fallback) {
    var n = Number(v);
    return isNaN(n) || !isFinite(n) ? fallback : n;
  }

  function sanitizeNumericActorFields(actor) {
    if (!actor || typeof actor !== 'object') return actor;
    actor.cash = Math.max(0, Math.round(numOr(actor.cash, 0)));
    actor.bank = Math.max(0, Math.round(numOr(actor.bank, 0)));
    actor.rentDebt = Math.max(0, Math.round(numOr(actor.rentDebt, 0)));
    actor.totalEarned = Math.max(0, Math.round(numOr(actor.totalEarned, 0)));
    actor.food = clamp(Math.round(numOr(actor.food, 75)), 0, 100);
    actor.foodStock = Math.max(0, Math.round(numOr(actor.foodStock, 0)));
    actor.happiness = clamp(Math.round(numOr(actor.happiness, 55)), 0, 100);
    actor.health = clamp(Math.round(numOr(actor.health, 100)), 0, 100);
    actor.energy = clamp(Math.round(numOr(actor.energy, 100)), 0, 100);
    actor.career = clamp(Math.round(numOr(actor.career, 0)), 0, 100);
    actor.education = clamp(Math.round(numOr(actor.education, 0)), 0, 100);
    actor.jobExp = clamp(Math.round(numOr(actor.jobExp, 0)), 0, 100);
    actor.jobPromoCount = Math.max(0, Math.round(numOr(actor.jobPromoCount, 0)));
    actor.luck = clamp(Math.round(numOr(actor.luck, 0)), 0, 100);
    actor.herbalInhalers = Math.max(0, Math.round(numOr(actor.herbalInhalers, 0)));
    actor.cannedCoffee = Math.max(0, Math.round(numOr(actor.cannedCoffee, 0)));
    actor.consecutiveWorkShifts = Math.max(0, Math.round(numOr(actor.consecutiveWorkShifts, 0)));
    actor.passedOutCount = Math.max(0, Math.round(numOr(actor.passedOutCount, 0)));
    actor.turnsTaken = Math.max(0, Math.round(numOr(actor.turnsTaken, 0)));
    actor.dayOfWeek = clamp(Math.round(numOr(actor.dayOfWeek, 1)), 1, 7);
    actor.week = Math.max(1, Math.round(numOr(actor.week, 1)));
    actor.lastSettledWeek = Math.max(0, Math.round(numOr(actor.lastSettledWeek, 0)));
    actor.currentMinutes = Math.max(0, Math.round(numOr(actor.currentMinutes, CONSTANTS.WAKE_UP_MINUTES)));
    actor.energyDrainMult = Math.max(0.5, numOr(actor.energyDrainMult, 1.0));
    actor.studyBonus = Math.max(0, Math.round(numOr(actor.studyBonus, 0)));
    return actor;
  }

  function hydrateGameState(gs) {
    if (!gs) return null;
    if (!Array.isArray(gs.usedEventIds)) gs.usedEventIds = [];
    if (gs.marketSaleOwnerId === undefined) gs.marketSaleOwnerId = null;
    if (typeof gs.marketSaleDiscount !== 'number' || isNaN(gs.marketSaleDiscount)) gs.marketSaleDiscount = 0;
    gs.roundCount = Math.max(0, Math.round(numOr(gs.roundCount, 0)));
    gs.roundNumber = Math.max(1, Math.round(numOr(gs.roundNumber, 1)));
    gs.totalDays = Math.max(1, Math.round(numOr(gs.totalDays, 1)));
    gs.week = Math.max(1, Math.round(numOr(gs.week, 1)));
    gs.dayOfWeek = clamp(Math.round(numOr(gs.dayOfWeek, 1)), 1, 7);
    gs.currentMinutes = Math.max(0, Math.round(numOr(gs.currentMinutes, CONSTANTS.WAKE_UP_MINUTES)));
    if (typeof gs.foodFestivalDiscount !== 'number' || isNaN(gs.foodFestivalDiscount)) gs.foodFestivalDiscount = 0;
    if (gs.lastRoundEvent === undefined) gs.lastRoundEvent = null;
    if (gs.pendingRoundEvent === undefined) gs.pendingRoundEvent = null;
    if (gs.lastLotteryResult === undefined) gs.lastLotteryResult = null;
    if (gs.pendingLotteryResult === undefined) gs.pendingLotteryResult = null;
    if (gs.pendingLifeTwist === undefined) gs.pendingLifeTwist = null;
    if (gs.lastBotLifeTwist === undefined) gs.lastBotLifeTwist = null;
    if (!Array.isArray(gs.players)) {
      gs.players = gs.players ? Object.values(gs.players) : [];
    }
    gs.players.forEach(function (actor) {
      if (!actor) return;
      if (!Array.isArray(actor.items)) actor.items = actor.items ? Object.values(actor.items) : [];
      if (!Array.isArray(actor.completedCourses)) actor.completedCourses = actor.completedCourses ? Object.values(actor.completedCourses) : [];
      if (!Array.isArray(actor.actionCards)) actor.actionCards = actor.actionCards ? Object.values(actor.actionCards) : [];
      if (!Array.isArray(actor.cards)) actor.cards = actor.cards ? Object.values(actor.cards) : [];
      if (!Array.isArray(actor.statuses)) actor.statuses = actor.statuses ? Object.values(actor.statuses) : [];
      if (!Array.isArray(actor.lotteryTickets)) actor.lotteryTickets = actor.lotteryTickets ? Object.values(actor.lotteryTickets) : [];
      if (actor.ateFoodToday === undefined) actor.ateFoodToday = false;
      if (actor.workedToday === undefined) actor.workedToday = false;
      if (!Array.isArray(actor.pets)) actor.pets = actor.pets ? Object.values(actor.pets) : [];
      if (!Array.isArray(actor.completedQuestIds)) actor.completedQuestIds = actor.completedQuestIds ? Object.values(actor.completedQuestIds) : [];
      if (!actor.courseProgress || typeof actor.courseProgress !== 'object') actor.courseProgress = {};
      ensureCardEffects(actor);
      sanitizeNumericActorFields(actor);
      if (!actor.activeQuest) assignNewQuest(actor);
    });
    if (typeof gs.currentPlayerIndex !== 'number' || isNaN(gs.currentPlayerIndex) || gs.currentPlayerIndex < 0 || gs.currentPlayerIndex >= gs.players.length) {
      gs.currentPlayerIndex = 0;
    }
    return gs;
  }

  function hasItem(actor, itemId) {
    return actor.items.indexOf(itemId) !== -1;
  }

  function hasCourse(actor, courseId) {
    return actor.completedCourses.indexOf(courseId) !== -1;
  }

  function getTravelInfo(actor, minutesOverride) {
    var m = minutesOverride != null ? minutesOverride : actor.currentMinutes;
    var hasMoto = hasItem(actor, 'motorcycle');
    var rush = isRushHour(m);
    var mins = hasMoto
      ? CONSTANTS.MOTO_TRAVEL_MIN
      : rush
      ? CONSTANTS.RUSH_TRAVEL_MIN
      : CONSTANTS.NORMAL_TRAVEL_MIN;
    var brokenSandals =
      hasStatus(actor, 'broken_sandals') ||
      Boolean(actor.cardEffects && actor.cardEffects.brokenSandalsThisTurn);
    if (brokenSandals) {
      mins = mins * 2;
    }

    return {
      minutes: mins,
      isRushHour: rush,
      hasMoto: hasMoto,
      bypassedRushHour: rush && hasMoto,
      brokenSandals: brokenSandals,
      label: formatDuration(mins)
    };
  }

  function getTravelCost(actor) {
    return getTravelInfo(actor, actor.currentMinutes).minutes;
  }

  function getLocationStatus(locId, minutes, dayOfWeek) {
    if (CONSTANTS.OPEN_24H_TEST_MODE) {
      return {
        open: true,
        hoursText: '00:00 - 24:00',
        shortHours: '24 ชม.',
        shortBadge: '24 ชม.',
        counterOpen: true,
        atmOpen: true,
        fulltimeOpen: true,
        parttimeOpen: true,
        isLateForFulltime: false,
        nightMarketOpen: true,
        morningFoodOpen: true,
        isGateLocked: false,
        mode: 'open',
        badge: '24 ชม.',
        detail: 'เปิดให้บริการ 24 ชั่วโมงทุกวัน'
      };
    }

    var m = ((Math.round(minutes) % 1440) + 1440) % 1440;

    if (locId === 'mookata') {
      var mooOpen = m >= 1020 && m < 1440; // 17:00 - 24:00 น.
      return {
        open: mooOpen,
        hoursText: '17:00 - 24:00',
        shortHours: '17:00-24:00',
        shortBadge: mooOpen ? 'เปิด' : 'ปิด 17:00-24:00',
        mode: mooOpen ? 'open' : 'closed',
        badge: mooOpen ? 'เปิด' : 'ปิด 17:00-24:00',
        detail: mooOpen ? 'เปิดให้บริการ 17:00 - 24:00 น.' : 'ปิดทำการ (เปิด 17:00 - 24:00 น.)'
      };
    }

    if (locId === 'market') {
      return {
        open: true,
        hoursText: '00:00 - 24:00',
        shortHours: '24 ชม.',
        shortBadge: '24 ชม.',
        nightMarketOpen: true,
        morningFoodOpen: true,
        mode: 'open',
        badge: '24 ชม.',
        detail: 'เปิดให้บริการตลอด 24 ชม. (00:00 - 24:00 น.)'
      };
    }

    if (locId === 'bank') {
      var bankOpen = m >= 510 && m < 930; // 08:30 - 15:30 น.
      return {
        open: bankOpen,
        hoursText: '08:30 - 15:30',
        shortHours: '08:30-15:30',
        shortBadge: bankOpen ? 'เปิด' : 'ปิด 08:30-15:30',
        counterOpen: bankOpen,
        atmOpen: bankOpen,
        mode: bankOpen ? 'open' : 'closed',
        badge: bankOpen ? 'เปิด' : 'ปิด 08:30-15:30',
        detail: bankOpen ? 'เปิดให้บริการ 08:30 - 15:30 น.' : 'ปิดทำการ (เปิด 08:30 - 15:30 น.)'
      };
    }

    if (locId === 'university') {
      var uniOpen = m >= 480 && m < 1020; // 08:00 - 17:00 น.
      return {
        open: uniOpen,
        hoursText: '08:00 - 17:00',
        shortHours: '08:00-17:00',
        shortBadge: uniOpen ? 'เปิด' : 'ปิด 08:00-17:00',
        mode: uniOpen ? 'open' : 'closed',
        badge: uniOpen ? 'เปิด' : 'ปิด 08:00-17:00',
        detail: uniOpen ? 'เปิดสอน 08:00 - 17:00 น.' : 'ปิดทำการ (เปิด 08:00 - 17:00 น.)'
      };
    }

    if (locId === 'jobcenter') {
      var jobOpen = m >= 480 && m < 1020; // 08:00 - 17:00 น.
      return {
        open: jobOpen,
        hoursText: '08:00 - 17:00',
        shortHours: '08:00-17:00',
        shortBadge: jobOpen ? 'เปิด' : 'ปิด 08:00-17:00',
        fulltimeOpen: jobOpen,
        parttimeOpen: jobOpen,
        isLateForFulltime: false,
        mode: jobOpen ? 'open' : 'closed',
        badge: jobOpen ? 'เปิด' : 'ปิด 08:00-17:00',
        detail: jobOpen ? 'เปิดให้บริการ 08:00 - 17:00 น.' : 'ปิดทำการ (เปิด 08:00 - 17:00 น.)'
      };
    }

    if (locId === 'mall') {
      var mallOpen = m >= 600 && m < 1320; // 10:00 - 22:00 น.
      return {
        open: mallOpen,
        hoursText: '10:00 - 22:00',
        shortHours: '10:00-22:00',
        shortBadge: mallOpen ? 'เปิด' : 'ปิด 10:00-22:00',
        mode: mallOpen ? 'open' : 'closed',
        badge: mallOpen ? 'เปิด' : 'ปิด 10:00-22:00',
        detail: mallOpen ? 'เปิดให้บริการ 10:00 - 22:00 น.' : 'ปิดทำการ (เปิด 10:00 - 22:00 น.)'
      };
    }

    if (locId === 'dorm') {
      return {
        open: true,
        hoursText: '00:00 - 24:00',
        shortHours: '24 ชม.',
        shortBadge: '24 ชม.',
        isGateLocked: false,
        mode: 'open',
        badge: '24 ชม.',
        detail: 'หอพักเปิดให้บริการตลอด 24 ชม.'
      };
    }

    return {
      open: true,
      hoursText: '00:00 - 24:00',
      shortHours: '24 ชม.',
      shortBadge: '24 ชม.',
      mode: 'open',
      badge: '24 ชม.',
      detail: 'เปิดให้บริการตลอด 24 ชม.'
    };
  }

  function getNetWorth(actor) {
    return actor.cash + actor.bank - (actor.rentDebt || 0);
  }

  function getPetBonuses(actor) {
    var dailyHappy = 0;
    var dailyHealth = 0;
    var payBonusPct = 0;
    var PETS_MAP = LifeGrind.DATA.PETS_MAP || {};
    (actor.pets || []).forEach(function (petId) {
      var pet = PETS_MAP[petId];
      if (pet) {
        dailyHappy += pet.dailyHappy || 0;
        dailyHealth += pet.dailyHealth || 0;
        payBonusPct += pet.payBonusPct || 0;
      }
    });
    return {
      dailyHappy: dailyHappy,
      dailyHealth: dailyHealth,
      payBonusPct: payBonusPct
    };
  }

  function getMoodState(actor) {
    var happy = actor.happiness != null ? actor.happiness : 55;
    var health = actor.health != null ? actor.health : 100;
    var energy = actor.energy != null ? actor.energy : 100;
    var score = clamp(Math.round(happy * 0.7 + health * 0.15 + energy * 0.15), 0, 100);
    if (score >= 70) {
      return {
        score: score,
        tier: 'great',
        label: 'อารมณ์ดีมาก',
        expMult: 1.25,
        expNote: 'EXP งาน +25%',
        color: '#22c55e'
      };
    }
    if (score >= 40) {
      return {
        score: score,
        tier: 'normal',
        label: 'อารมณ์ปกติ',
        expMult: 1.0,
        expNote: 'EXP งานปกติ',
        color: '#f59e0b'
      };
    }
    return {
      score: score,
      tier: 'low',
      label: 'เครียด / อ่อนล้า',
      expMult: 0.8,
      expNote: 'EXP งาน -20%',
      color: '#ef4444'
    };
  }

  function getBackpackCount(actor) {
    if (!actor) return 0;
    return (
      (actor.foodStock || 0) +
      (actor.herbalInhalers || 0) +
      (actor.cannedCoffee || 0) +
      (actor.actionCards ? actor.actionCards.length : 0)
    );
  }

  function getStarScore(actor) {
    var netWorth = getNetWorth(actor);
    var wealthPts = Math.max(0, Math.round(netWorth / 250));
    var careerPts = Math.round((actor.career || 0) * 1.5) + (actor.jobPromoCount || 0) * 18;
    var eduPts = Math.round((actor.education || 0) * 1.5);
    var happyPts = Math.round((actor.happiness || 0) * 0.8);
    var gearPts =
      (actor.items ? actor.items.length * 14 : 0) +
      (actor.pets ? actor.pets.length * 22 : 0) +
      (actor.questsDoneCount || 0) * 15;
    var debtPenalty = Math.round((actor.rentDebt || 0) / 100);
    return Math.max(0, wealthPts + careerPts + eduPts + happyPts + gearPts - debtPenalty);
  }

  function getGoals(actor, gameState) {
    var rawTargets =
      (gameState && gameState.settings && gameState.settings.goalTargets) ||
      DEFAULT_GOAL_TARGETS;
    var targets = {
      wealth: clamp(Number(rawTargets.wealth) || DEFAULT_GOAL_TARGETS.wealth, 50, 100),
      career: clamp(Number(rawTargets.career) || DEFAULT_GOAL_TARGETS.career, 50, 100),
      education: clamp(Number(rawTargets.education) || DEFAULT_GOAL_TARGETS.education, 50, 100),
      happiness: clamp(Number(rawTargets.happiness) || DEFAULT_GOAL_TARGETS.happiness, 50, 100)
    };
    var targetMoney = Math.round(CONSTANTS.GOAL_MONEY * (targets.wealth / 100));

    var netWorth = getNetWorth(actor);
    var moneyTotal = Math.max(0, netWorth);
    var rawHappiness = clamp(Math.round(actor.happiness), 0, 100);
    var rawEducation = clamp(Math.round(actor.education), 0, 100);
    var rawCareer = clamp(Math.round(actor.career), 0, 100);

    var moneyPct = clamp(Math.round((moneyTotal / Math.max(1, targetMoney)) * 100), 0, 100);
    var happinessPct = clamp(Math.round((rawHappiness / Math.max(1, targets.happiness)) * 100), 0, 100);
    var educationPct = clamp(Math.round((rawEducation / Math.max(1, targets.education)) * 100), 0, 100);
    var careerPct = clamp(Math.round((rawCareer / Math.max(1, targets.career)) * 100), 0, 100);
    var avgPct = Math.round((moneyPct + happinessPct + educationPct + careerPct) / 4);
    var allComplete =
      moneyTotal >= targetMoney &&
      rawHappiness >= targets.happiness &&
      rawEducation >= targets.education &&
      rawCareer >= targets.career;

    return {
      netWorth: netWorth,
      moneyTotal: moneyTotal,
      targetMoney: targetMoney,
      targets: targets,
      rawHappiness: rawHappiness,
      rawEducation: rawEducation,
      rawCareer: rawCareer,
      moneyPct: moneyPct,
      happinessPct: happinessPct,
      educationPct: educationPct,
      careerPct: careerPct,
      avgPct: avgPct,
      starScore: getStarScore(actor),
      allComplete: allComplete
    };
  }

  function canApplyJob(actor, job) {
    var missing = [];
    if (job.reqCourseId && !hasCourse(actor, job.reqCourseId)) {
      var course = LifeGrind.DATA.COURSES_MAP[job.reqCourseId];
      missing.push('วุฒิ ' + (course ? course.shortName : job.reqCourseId));
    }
    (job.reqItems || []).forEach(function (itemId) {
      if (!hasItem(actor, itemId)) {
        var item = LifeGrind.DATA.ITEMS_MAP[itemId];
        missing.push(item ? item.name : itemId);
      }
    });
    return {
      ok: missing.length === 0,
      missing: missing
    };
  }

  function canStudyCourse(actor, course) {
    if (hasCourse(actor, course.id)) {
      return { ok: false, reason: 'เรียนจบแล้ว' };
    }
    if (course.reqCourseId && !hasCourse(actor, course.reqCourseId)) {
      var req = LifeGrind.DATA.COURSES_MAP[course.reqCourseId];
      return { ok: false, reason: 'ต้องจบ ' + (req ? req.shortName : course.reqCourseId) + ' ก่อน' };
    }
    return { ok: true, reason: '' };
  }

  function getRelaxBonuses(actor) {
    var happy = 0;
    var health = 0;
    var ITEMS_MAP = LifeGrind.DATA.ITEMS_MAP || {};
    (actor.items || []).forEach(function (id) {
      var item = ITEMS_MAP[id];
      if (item) {
        happy += item.relaxHappyBonus || 0;
        health += item.relaxHealthBonus || 0;
      }
    });
    return { happy: happy, health: health };
  }

  function getWorkPay(actor, job, durationMinutesOverride) {
    var compBonus = job.computerBonus && hasItem(actor, 'computer') ? job.computerBonus : 0;
    var motoBonus = job.motoBonus && hasItem(actor, 'motorcycle') ? job.motoBonus : 0;
    var baseFull = job.pay + compBonus + motoBonus;
    var durRatio = durationMinutesOverride
      ? durationMinutesOverride / (job.durationMinutes || 480)
      : 1;
    var promoMult = 1 + (actor.jobPromoCount || 0) * CONSTANTS.JOB_PROMO_PAY_BONUS;
    var petMult = 1 + getPetBonuses(actor).payBonusPct;
    var doubleMult = actor.doublePayActive ? 2 : 1;
    return Math.round(baseFull * durRatio * promoMult * petMult * doubleMult);
  }

  function triggerHospitalBurnout(actor) {
    actor.cash = Math.max(0, (actor.cash || 0) - CONSTANTS.HOSPITAL_BILL);
    actor.health = CONSTANTS.HOSPITAL_RESET_HEALTH;
    actor.lateWakeNextDay = true;
    actor.consecutiveWorkShifts = 0;
    actor.happiness = clamp(actor.happiness - 10, 0, 100);
  }

  function settleWeeklyEvents(actor, endedWeekNumber) {
    if (actor.lastSettledWeek >= endedWeekNumber) return [];
    actor.lastSettledWeek = endedWeekNumber;
    actor.lotteryUsedThisWeek = false;
    var notes = [];

    if (actor.bank > 0) {
      var interest = Math.round(actor.bank * CONSTANTS.BANK_INTEREST_RATE);
      actor.bank += interest;
      if (interest > 0) {
        notes.push('ดอกเบี้ยธนาคารสิ้นสัปดาห์ที่ ' + endedWeekNumber + ' +฿' + interest.toLocaleString('en-US'));
      }
    }

    var passiveHappy = 0;
    if (hasItem(actor, 'phone')) passiveHappy += 3;
    if (hasItem(actor, 'aircon')) passiveHappy += 7;
    if (hasItem(actor, 'soft_bed')) passiveHappy += 4;
    if (passiveHappy > 0) {
      actor.happiness = clamp(actor.happiness + passiveHappy, 0, 100);
      notes.push('โบนัสของใช้ประจำสัปดาห์ ความสุข +' + passiveHappy + '%');
    }

    if (endedWeekNumber % CONSTANTS.RENT_INTERVAL === 0) {
      var remainingRent = CONSTANTS.RENT_AMOUNT;
      var paidCash = Math.min(Math.max(0, actor.cash), remainingRent);
      actor.cash -= paidCash;
      remainingRent -= paidCash;

      var paidBank = Math.min(Math.max(0, actor.bank), remainingRent);
      actor.bank -= paidBank;
      remainingRent -= paidBank;

      if (remainingRent > 0) {
        actor.rentDebt = (actor.rentDebt || 0) + remainingRent;
        actor.happiness = clamp(actor.happiness - CONSTANTS.RENT_DEBT_HAPPY_PENALTY, 0, 100);
        notes.push(
          'ค้างค่าเช่าป้าสมร ฿' +
            remainingRent.toLocaleString('en-US') +
            ' (สัปดาห์ที่ ' +
            endedWeekNumber +
            ')! ยอดหนี้สะสม ฿' +
            actor.rentDebt.toLocaleString('en-US') +
            ' — หักค่าแรง 30% ทุกกะงาน ความสุข -' +
            CONSTANTS.RENT_DEBT_HAPPY_PENALTY +
            '%'
        );
      } else {
        notes.push('จ่ายค่าเช่าหอพักป้าสมรครบ ฿3,000 (สัปดาห์ที่ ' + endedWeekNumber + ')');
      }
    }

    return notes;
  }

  function advanceActorClock(actor, durationMinutes, energyPerHour, options) {
    var opts = options || {};
    var mins = Math.max(0, Math.round(durationMinutes));
    var normalMins = 0;
    var lateNightMins = 0;

    for (var i = 0; i < mins; i++) {
      var tod = (((actor.currentMinutes + i) % CONSTANTS.MINUTES_PER_DAY) + CONSTANTS.MINUTES_PER_DAY) % CONSTANTS.MINUTES_PER_DAY;
      if (tod < CONSTANTS.LATE_NIGHT_END_MINUTES || tod >= 1320) {
        lateNightMins++;
      } else {
        normalMins++;
      }
    }

    // นับเวลาแบบต่อเนื่องในเทิร์นเดียว (480 = 08:00 น. ... 1440 = 00:00 น. ... 1740 = 05:00 น.)
    actor.currentMinutes += mins;
    var hitCutoff = actor.currentMinutes >= CONSTANTS.TURN_CUTOFF_MINUTES;
    if (hitCutoff) {
      actor.currentMinutes = CONSTANTS.TURN_CUTOFF_MINUTES;
    }

    var energyDrain = 0;
    if (!opts.skipEnergyDrain && energyPerHour > 0) {
      var mult = actor.energyDrainMult || 1.0;
      var extraActEnergy = (actor.cardEffects && Number(actor.cardEffects.extraActivityEnergyThisTurn)) || 0;
      var diarrheaExtra = hasStatus(actor, 'diarrhea') ? 4 : 0;
      energyDrain = Math.round(((normalMins + lateNightMins * 2) / 60) * energyPerHour * mult) + extraActEnergy + diarrheaExtra;
      actor.energy = clamp(actor.energy - energyDrain, 0, 100);
    }

    var passedOut = hitCutoff || (!opts.noPassOut && actor.energy <= 0);
    return {
      passedOut: passedOut,
      hitCutoff: hitCutoff,
      energyDrain: energyDrain,
      lateNightMins: lateNightMins,
      rolledDay: false,
      weeklyNotes: []
    };
  }

  function resolveActorDayEnd(actor, options, gameState) {
    var opts = options || {};
    var notes = [];
    if (opts.weeklyNotes && opts.weeklyNotes.length) {
      notes = notes.concat(opts.weeklyNotes);
    }

    var rawSleepMinutes = Math.round(actor.currentMinutes || CONSTANTS.WAKE_UP_MINUTES);
    var isCutoff = Boolean(opts.isCutoff || rawSleepMinutes >= CONSTANTS.TURN_CUTOFF_MINUTES);
    var isPassOut = Boolean(opts.isPassOut || isCutoff);
    if (isPassOut) {
      actor.location = 'dorm';
      if (!isCutoff) {
        actor.cash = Math.max(0, (actor.cash || 0) - CONSTANTS.PASS_OUT_TAXI_FEE);
        actor.health = clamp(actor.health - CONSTANTS.PASS_OUT_HEALTH_PENALTY, 0, 100);
      } else {
        actor.health = clamp(actor.health - 10, 0, 100);
      }
      actor.passedOutCount += 1;
      notes.push(
        isCutoff
          ? 'ตี 5 แล้ว! ฝืนไม่ไหว สลบกลับหอพักอัตโนมัติ (สุขภาพ -10%)'
          : 'วูบหลับหมดแรง! ถูกส่งกลับหอพักป้าสมร (-฿' +
              CONSTANTS.PASS_OUT_TAXI_FEE +
              ' ค่าแท็กซี่, สุขภาพ -' +
              CONSTANTS.PASS_OUT_HEALTH_PENALTY +
              '%)'
      );
      if (actor.health <= 0) {
        triggerHospitalBurnout(actor);
        notes.push('สุขภาพหมด! แอดมิตโรงพยาบาลด่วน (-฿1,200, สุขภาพรีเซ็ต 50%)');
      }
    }

    // ความหิวลดรายวัน -15 (ท้องเสียลดเพิ่ม +50%), อุ่นเสบียงอัตโนมัติถ้าหิวมาก
    var dailyFoodDrain = hasStatus(actor, 'diarrhea')
      ? Math.round(CONSTANTS.DAILY_FOOD_DRAIN * 1.5)
      : CONSTANTS.DAILY_FOOD_DRAIN;
    actor.food = clamp(actor.food - dailyFoodDrain, 0, 100);
    if (actor.food < 30 && actor.foodStock > 0) {
      actor.foodStock -= 1;
      actor.food = clamp(actor.food + 45, 0, 100);
      notes.push('อุ่นข้าวกล่องในตู้เย็นกินก่อนนอน (+45 หิว, เหลือ ' + actor.foodStock + ' ชุด)');
    } else if (actor.food < 20) {
      actor.health = clamp(actor.health - 15, 0, 100);
      actor.happiness = clamp(actor.happiness - 10, 0, 100);
      notes.push('เข้านอนทั้งที่หิวโซ (<20%)! สุขภาพ -15%, ความสุข -10%');
    }

    var dayStatusChanges = [];
    var stayedPastMidnight =
      isCutoff || rawSleepMinutes >= 1440 || rawSleepMinutes < CONSTANTS.WAKE_UP_MINUTES;

    // ตรวจสถานะขอบตาดำ (อดนอนหลัง 00:00 น. / หายเมื่อเข้านอนพักดี ๆ ก่อน 23:00 น.)
    if (stayedPastMidnight) {
      if (addStatus(actor, 'dark_circles', dayStatusChanges)) {
        notes.push('อดนอนข้ามเที่ยงคืน! ติดสถานะ "ขอบตาดำ (อดนอน)" (เรียนได้ EXP -40%)');
      }
    } else if (!isPassOut && !isCutoff && rawSleepMinutes >= CONSTANTS.WAKE_UP_MINUTES && rawSleepMinutes < 1380) {
      if (removeStatus(actor, 'dark_circles', dayStatusChanges)) {
        notes.push('เข้านอนไวก่อน 23:00 น. หายจากสถานะ "ขอบตาดำ (อดนอน)" แล้ว!');
      }
    }

    // ตรวจสถานะหิวจนจะตายแล้ว (จบวันโดยไม่ได้กินอาหาร)
    if (!actor.ateFoodToday) {
      if (addStatus(actor, 'starving', dayStatusChanges)) {
        notes.push('จบวันโดยไม่ได้กินข้าว! ติดสถานะ "หิวจนจะตายแล้ว" (พรุ่งนี้พลัง -25%, งานรายได้ -20%)');
      }
    }

    // โอกาสสุ่มติดเสื้อผ้าขาดหากทำงานวันนี้
    if (actor.workedToday && Math.random() < 0.14) {
      if (addStatus(actor, 'torn_clothes', dayStatusChanges)) {
        notes.push('ลุยงานจนชุดเยิน! ติดสถานะ "เสื้อผ้าขาด" (สมัครงานใหม่ไม่ได้)');
      }
    }

    // ฟื้นฟูจากการนอน
    var relax = getRelaxBonuses(actor);
    if (isPassOut) {
      actor.energy = CONSTANTS.PASS_OUT_RESET_ENERGY;
      notes.push('นอนพักฟื้นจากการวูบ ตื่นอีกทีตอน 11:00 น. (พลังงาน 80%)');
    } else {
      actor.energy = 100;
      var healthRec = 15 + relax.health;
      var happyRec = 4 + Math.round(relax.happy * 0.5);
      actor.health = clamp(actor.health + healthRec, 0, 100);
      actor.happiness = clamp(actor.happiness + happyRec, 0, 100);
      notes.push(
        'หลับสนิทฟื้นพลังงานเต็ม 100% (สุขภาพ +' +
          healthRec +
          '%, ความสุข +' +
          happyRec +
          '%)'
      );
    }

    if (hasStatus(actor, 'starving')) {
      actor.energy = clamp(actor.energy - 25, 15, 100);
      notes.push('ผลจากหิวจนจะตายแล้ว: พลังงานเริ่มต้นวันใหม่ลดลง -25% (เหลือ ' + actor.energy + '%)');
    }

    // โบนัสสัตว์เลี้ยงคู่ใจประจำวัน
    var petB = getPetBonuses(actor);
    if (actor.pets && actor.pets.length > 0 && (petB.dailyHappy > 0 || petB.dailyHealth > 0)) {
      actor.happiness = clamp(actor.happiness + petB.dailyHappy, 0, 100);
      actor.health = clamp(actor.health + petB.dailyHealth, 0, 100);
      notes.push(
        'สัตว์เลี้ยงในหออ้อนก่อนนอน (ความสุข +' +
          petB.dailyHappy +
          '%' +
          (petB.dailyHealth > 0 ? ', สุขภาพ +' + petB.dailyHealth + '%' : '') +
          ')'
      );
    }

    if (actor.health <= 0) {
      triggerHospitalBurnout(actor);
      notes.push('น็อกเข้าโรงพยาบาล (-฿1,200, ตื่น 11:00 น., สุขภาพรีเซ็ต 50%)');
    }

    actor.doublePayActive = false;
    actor.turnsTaken = (actor.turnsTaken || 0) + 1;
    var ceEnd = ensureCardEffects(actor);
    ceEnd.freeTravelThisTurn = false;
    ceEnd.doubleNextWorkOrStudy = false;
    ceEnd.doubleTravelEnergyActive = false;
    ceEnd.brokenSandalsThisTurn = false;
    ceEnd.blockSavingsSpyThisTurn = false;
    ceEnd.extraActivityEnergyThisTurn = 0;
    removeStatus(actor, 'broken_sandals', dayStatusChanges);
    removeStatus(actor, 'no_internet', dayStatusChanges);

    // เลื่อนวันใหม่เมื่อจบเทิร์นเสมอ (ตื่น 08:00 น. หรือ 11:00 น. กรณีวูบ/น็อก)
    actor.dayOfWeek += 1;
    if (actor.dayOfWeek > 7) {
      actor.dayOfWeek = 1;
      var endedWeek = actor.week;
      actor.week += 1;
      var wkNotes = settleWeeklyEvents(actor, endedWeek);
      notes = notes.concat(wkNotes);
    }

    var wakeAt = isPassOut || actor.lateWakeNextDay
      ? CONSTANTS.PASS_OUT_WAKE_MINUTES
      : CONSTANTS.WAKE_UP_MINUTES;
    actor.currentMinutes = wakeAt;
    actor.lateWakeNextDay = false;
    actor.consecutiveWorkShifts = 0;
    actor.ateFoodToday = false;
    actor.workedToday = false;
    sanitizeNumericActorFields(actor);

    if (gameState) {
      syncGameClockFromActivePlayer(gameState, actor);
    }

    return {
      isPassOut: isPassOut,
      isCutoff: isCutoff,
      wakeMinutes: wakeAt,
      statusChanges: dayStatusChanges,
      notes: notes
    };
  }

  function applyEventTimeCost(actor, minutes, energyCost, gameState) {
    var clockRes = advanceActorClock(actor, minutes, 0, { skipEnergyDrain: true, noPassOut: true });
    if (energyCost > 0) {
      actor.energy = clamp(actor.energy - energyCost, 5, 100);
    }
    if (gameState) syncGameClockFromPlayer(gameState, actor);
    return clockRes;
  }

  function moveActor(actor, targetLocationId, gameState, options) {
    var opts = options || {};
    if (!LifeGrind.DATA.LOCATIONS_MAP[targetLocationId]) {
      return { ok: false, error: 'ไม่พบสถานที่นี้' };
    }
    if (!opts.isEndDayWalk) {
      if ((actor.currentMinutes || 0) >= CONSTANTS.TURN_CUTOFF_MINUTES) {
        return {
          ok: false,
          hitCutoff: true,
          passedOut: true,
          error: 'ตี 5 แล้ว! ฝืนไม่ไหว สลบกลับหอพักอัตโนมัติ'
        };
      }
      if ((actor.energy || 0) <= 0) {
        return {
          ok: false,
          passedOut: true,
          error: 'พลังงานหมด 0%! สลบกลับหอพักอัตโนมัติ'
        };
      }
    }
    if (actor.location === targetLocationId) {
      return { ok: true, moved: false, cost: 0, message: 'อยู่ที่นี่อยู่แล้ว' };
    }

    var travel = getTravelInfo(actor, actor.currentMinutes);
    var totalMinutes = travel.minutes;
    var dormLocked = false;

    var ceMove = ensureCardEffects(actor);
    var hasBackPain = hasStatus(actor, 'back_pain');
    var travelEnergyPerHr = ceMove.freeTravelThisTurn
      ? 0
      : (ceMove.doubleTravelEnergyActive ? 8 : 4) + (hasBackPain ? 2 : 0);
    var clockRes = advanceActorClock(
      actor,
      totalMinutes,
      travelEnergyPerHr,
      ceMove.freeTravelThisTurn ? { skipEnergyDrain: true } : undefined
    );
    actor.location = targetLocationId;

    var passedMall =
      targetLocationId === 'mall' ||
      (Array.isArray(opts.route) && opts.route.indexOf('mall') !== -1);
    var tornMallPenalty = false;
    if (passedMall && hasStatus(actor, 'torn_clothes')) {
      actor.happiness = clamp((actor.happiness || 0) - 6, 0, 100);
      tornMallPenalty = true;
    }

    if (gameState) syncGameClockFromPlayer(gameState, actor);

    var loc = LifeGrind.DATA.LOCATIONS_MAP[targetLocationId];
    var msg = 'เดินทางถึง' + loc.name + ' (' + formatDuration(totalMinutes);
    if (ceMove.freeTravelThisTurn) {
      msg += ' - พี่วินฟรีไม่เสียพลัง!';
    } else if (ceMove.doubleTravelEnergyActive) {
      msg += ' - ยางแตก/พายุ พลังงาน x2!';
    }
    if (hasBackPain && !ceMove.freeTravelThisTurn) {
      msg += ' - ปวดหลังกินแรงเพิ่ม!';
    }
    if (tornMallPenalty) {
      msg += ' • เสื้อผ้าขาดเดินผ่านห้าง ความสุข -6%!';
    }
    if (travel.bypassedRushHour) {
      msg += ' - มอไซค์มุดรถติด!';
    } else if (travel.isRushHour) {
      msg += ' - รถติดช่วงเร่งด่วน!';
    }
    if (dormLocked) {
      msg += ' • ประตูหอล็อก! กดกริ่งปลุกป้าสมร (+30 น., สุข -5%)';
    }
    msg += ')';

    return {
      ok: true,
      moved: true,
      costMinutes: totalMinutes,
      isRushHour: travel.isRushHour,
      bypassedRushHour: travel.bypassedRushHour,
      dormLocked: dormLocked,
      passedOut: Boolean(clockRes.passedOut),
      hitCutoff: Boolean(clockRes.hitCutoff),
      weeklyNotes: clockRes.weeklyNotes,
      message: msg
    };
  }

  function performAction(actor, actionType, payload, gameState) {
    if ((actor.currentMinutes || 0) >= CONSTANTS.TURN_CUTOFF_MINUTES) {
      return {
        ok: false,
        hitCutoff: true,
        passedOut: true,
        error: 'ตี 5 แล้ว! ฝืนไม่ไหว สลบกลับหอพักอัตโนมัติ'
      };
    }
    if ((actor.energy || 0) <= 0) {
      return {
        ok: false,
        passedOut: true,
        error: 'พลังงานหมด 0%! สลบกลับหอพักอัตโนมัติ'
      };
    }
    var DATA = LifeGrind.DATA;
    var locStatus = getLocationStatus(actor.location, actor.currentMinutes, actor.dayOfWeek);

    if (actionType === 'apply_job') {
      if (actor.location !== 'jobcenter') {
        return { ok: false, error: 'ต้องไปที่ศูนย์จัดหางานเพื่อสมัครงาน' };
      }
      var job = DATA.JOBS_MAP[payload];
      if (!job) return { ok: false, error: 'ไม่พบอาชีพ' };
      if (actor.jobId === job.id) return { ok: false, error: 'คุณทำงานนี้อยู่แล้ว' };
      if (hasStatus(actor, 'torn_clothes')) {
        return { ok: false, error: 'เสื้อผ้าขาด! สมัครงานใหม่ไม่ได้ ไปซื้อชุดใหม่หรือไอเทมที่ห้าง/ตลาดโต้รุ่งก่อน' };
      }
      if (job.jobType === 'fulltime' && !locStatus.fulltimeOpen) {
        return { ok: false, error: 'ศูนย์จัดหางานปิดทำการ (เปิด 08:00 - 17:00 น.)' };
      }
      if (job.jobType === 'parttime' && !locStatus.parttimeOpen) {
        return { ok: false, error: 'ศูนย์จัดหางานปิดทำการ (เปิด 08:00 - 17:00 น.)' };
      }
      var check = canApplyJob(actor, job);
      if (!check.ok) {
        return { ok: false, error: 'คุณสมบัติไม่ครบ: ต้องมี ' + check.missing.join(', ') };
      }

      var applyClock = advanceActorClock(actor, 45, 4);
      actor.jobId = job.id;
      actor.happiness = clamp(actor.happiness + 3, 0, 100);
      var qApply = advanceQuest(actor, 'apply_job');
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'success',
        passedOut: Boolean(applyClock.passedOut),
        hitCutoff: Boolean(applyClock.hitCutoff),
        weeklyNotes: applyClock.weeklyNotes,
        questCompleted: qApply,
        message: 'ได้งานใหม่แล้ว! "' + job.title + '" (ความสุข +3%)'
      };
    }

    if (actionType === 'work' || actionType === 'work_parttime') {
      var targetJob =
        actionType === 'work_parttime'
          ? DATA.JOBS_MAP[payload || 'rider']
          : actor.jobId
          ? DATA.JOBS_MAP[actor.jobId]
          : null;
      if (!targetJob) return { ok: false, error: 'ยังไม่มีงานทำ! ไปสมัครงานก่อน' };

      var durMins =
        payload === '4h'
          ? 240
          : payload === '8h'
          ? 480
          : targetJob.durationMinutes || 480;
      if (targetJob.jobType === 'parttime') durMins = 240;

      // ตรวจสอบสถานที่ทำงานและเวลาเปิดทำการตามสถานที่จริง
      var allowedWorkLocs = Array.isArray(targetJob.workLocations) ? targetJob.workLocations : ['jobcenter'];
      if (allowedWorkLocs.indexOf(actor.location) === -1) {
        return { ok: false, error: 'งาน "' + targetJob.title + '" ต้องทำที่ศูนย์จัดหางานหรือสถานที่ที่กำหนด' };
      }
      if (targetJob.jobType === 'fulltime') {
        if (!locStatus.fulltimeOpen) {
          return { ok: false, error: 'ศูนย์จัดหางานปิดทำการ (เปิด 08:00 - 17:00 น.)' };
        }
      } else {
        if (actor.location === 'mookata') {
          if (!locStatus.open) {
            return { ok: false, error: 'ร้านหมูกระทะปิดทำการ (เปิด 17:00 - 24:00 น.)' };
          }
        } else if (!locStatus.parttimeOpen) {
          return { ok: false, error: 'ศูนย์จัดหางานปิดทำการ (เปิด 08:00 - 17:00 น.)' };
        }
      }

      var foodCost = Math.round((targetJob.foodCost || 12) * (durMins / (targetJob.durationMinutes || 480)));
      if (actor.food < foodCost) {
        return { ok: false, error: 'หิวเกินไปจนไม่มีแรงทำงาน! ไปหาอะไรกินก่อน' };
      }

      var ceWork = ensureCardEffects(actor);
      var luckyWorkMult = ceWork.doubleNextWorkOrStudy ? 2 : 1;
      if (ceWork.doubleNextWorkOrStudy) ceWork.doubleNextWorkOrStudy = false;

      var grossPay = getWorkPay(actor, targetJob, durMins) * luckyWorkMult;
      if (hasStatus(actor, 'starving')) {
        grossPay = Math.round(grossPay * 0.80);
      }
      if (hasStatus(actor, 'daydreaming')) {
        grossPay = Math.round(grossPay * 0.90);
      }
      var latePenalty = false;
      if (
        locStatus.isLateForFulltime &&
        targetJob.jobType === 'fulltime' &&
        actor.currentMinutes > CONSTANTS.LATE_WORK_CUTOFF_MIN
      ) {
        latePenalty = true;
        grossPay = Math.round(grossPay * (1 - CONSTANTS.LATE_PAY_PENALTY_RATE));
      }

      var garnished = 0;
      if ((actor.rentDebt || 0) > 0 && grossPay > 0) {
        garnished = Math.min(actor.rentDebt, Math.max(1, Math.round(grossPay * CONSTANTS.RENT_GARNISH_RATE)));
        actor.rentDebt -= garnished;
      }
      var netPay = grossPay - garnished;

      var energyPerHr = targetJob.jobType === 'fulltime' ? 8 : 9;
      var workClock = advanceActorClock(actor, durMins, energyPerHr);

      actor.cash += netPay;
      actor.totalEarned += netPay;
      var workFoodDrain = hasStatus(actor, 'diarrhea') ? Math.round(foodCost * 1.5) : foodCost;
      var bobaHappyDrain = hasStatus(actor, 'boba_withdrawal') ? 6 : 0;
      actor.food = clamp(actor.food - workFoodDrain, 0, 100);
      actor.happiness = clamp(
        actor.happiness - Math.max(2, Math.round((targetJob.happyCost || 4) * (durMins / 480))) - bobaHappyDrain,
        0,
        100
      );

      actor.consecutiveWorkShifts += 1;
      actor.workedToday = true;
      var workStatusChanges = [];
      if (actor.consecutiveWorkShifts >= 2 && Math.random() < 0.35) {
        addStatus(actor, 'back_pain', workStatusChanges);
      }
      if ((actor.consecutiveWorkShifts >= 2 && Math.random() < 0.22) || Math.random() < 0.10) {
        addStatus(actor, 'torn_clothes', workStatusChanges);
      }
      var healthDrain = actor.consecutiveWorkShifts >= 2 ? 12 : 6;
      if (durMins <= 240) healthDrain = Math.round(healthDrain * 0.7);
      actor.health = clamp(actor.health - healthDrain, 0, 100);

      var mood = getMoodState(actor);
      var baseExpGain = durMins >= 480 ? CONSTANTS.JOB_EXP_PER_SHIFT : 15;
      var expGain = Math.max(5, Math.round(baseExpGain * mood.expMult)) * luckyWorkMult;
      actor.jobExp += expGain;
      var leveledUp = false;
      if (actor.jobExp >= 100) {
        actor.jobExp -= 100;
        actor.jobPromoCount += 1;
        actor.happiness = clamp(actor.happiness + 6, 0, 100);
        leveledUp = true;
      }

      var hospitalized = false;
      if (actor.health <= 0) {
        triggerHospitalBurnout(actor);
        hospitalized = true;
      }

      var prevCareer = actor.career;
      var cGain =
        durMins >= 480
          ? targetJob.careerGain
          : Math.max(3, Math.ceil(targetJob.careerGain * 0.6));
      actor.career = clamp(Math.min(targetJob.careerCap, actor.career + cGain), 0, 100);
      var careerMsg =
        actor.career > prevCareer
          ? ' • การงาน +' + (actor.career - prevCareer) + '%'
          : ' • การงานเต็มเพดานระดับนี้ (' + targetJob.careerCap + '%)';

      var promoMsg = leveledUp
        ? ' • LEVEL UP Lv.' + (1 + actor.jobPromoCount) + '! ค่าจ้าง +15%!'
        : '';
      var garnishMsg =
        garnished > 0
          ? ' • หักหนี้ค่าเช่า 30% (-฿' +
            garnished.toLocaleString('en-US') +
            (actor.rentDebt > 0
              ? ', คงเหลือ ฿' + actor.rentDebt.toLocaleString('en-US')
              : ', ปิดหนี้ครบแล้ว!') +
            ')'
          : '';

      var qWork = advanceQuest(actor, 'work');
      if (gameState) syncGameClockFromPlayer(gameState, actor);

      return {
        ok: true,
        sound: hospitalized || latePenalty ? 'alert' : leveledUp ? 'victory' : 'cash',
        leveledUp: leveledUp,
        latePenalty: latePenalty,
        hospitalized: hospitalized,
        passedOut: Boolean(workClock.passedOut),
        hitCutoff: Boolean(workClock.hitCutoff),
        weeklyNotes: workClock.weeklyNotes,
        questCompleted: qWork,
        statusChanges: workStatusChanges,
        pay: netPay,
        grossPay: grossPay,
        garnished: garnished,
        netPay: netPay,
        rentDebtRemaining: actor.rentDebt || 0,
        expGain: expGain,
        message: hospitalized
          ? 'น็อกเข้าโรงพยาบาล! โหมงานหนักจนสุขภาพหมด (-฿1,200, ตื่นพรุ่งนี้ 11:00 น.)'
          : (latePenalty ? 'เข้างานสายหลัง 09:15 น. (โดนหัก 20%)! ' : '') +
            'ทำงาน "' +
            targetJob.title +
            '" ' +
            formatDuration(durMins) +
            ' รับ +฿' +
            netPay.toLocaleString('en-US') +
            garnishMsg +
            careerMsg +
            promoMsg
      };
    }

    if (actionType === 'study') {
      if (actor.location !== 'university') {
        return { ok: false, error: 'ต้องเดินทางไปมหาวิทยาลัยก่อนถึงจะเข้าเรียนได้' };
      }
      if (!locStatus.open) {
        return { ok: false, error: locStatus.detail };
      }
      var course = DATA.COURSES_MAP[payload];
      if (!course) return { ok: false, error: 'ไม่พบคอร์สเรียน' };
      var studyCheck = canStudyCourse(actor, course);
      if (!studyCheck.ok) return { ok: false, error: studyCheck.reason };
      if (actor.cash < course.costPerSession) {
        return {
          ok: false,
          error: 'เงินสดไม่พอจ่ายค่าเทอม (ต้องการ ฿' + course.costPerSession.toLocaleString('en-US') + ')'
        };
      }

      var ceStudy = ensureCardEffects(actor);
      var luckyStudyMult = ceStudy.doubleNextWorkOrStudy ? 2 : 1;
      if (ceStudy.doubleNextWorkOrStudy) ceStudy.doubleNextWorkOrStudy = false;

      var studyClock = advanceActorClock(actor, course.durationMinutes || 180, 7);
      actor.cash -= course.costPerSession;
      var studyFoodDrain = hasStatus(actor, 'diarrhea') ? 9 : 6;
      actor.food = clamp(actor.food - studyFoodDrain, 0, 100);
      actor.health = clamp(actor.health - 2, 0, 100);
      if (hasStatus(actor, 'boba_withdrawal')) {
        actor.happiness = clamp(actor.happiness - 6, 0, 100);
      }
      var eduGain = (course.educationGain + (actor.studyBonus || 0)) * luckyStudyMult;
      if (hasStatus(actor, 'dark_circles')) {
        eduGain = Math.max(1, Math.round(eduGain * 0.60));
      }
      if (hasStatus(actor, 'daydreaming')) {
        eduGain = Math.max(1, Math.round(eduGain * 0.90));
      }
      actor.education = clamp(actor.education + eduGain, 0, 100);

      var prog = (actor.courseProgress[course.id] || 0) + 1;
      actor.courseProgress[course.id] = prog;
      var qStudy = advanceQuest(actor, 'study');
      if (gameState) syncGameClockFromPlayer(gameState, actor);

      if (prog >= course.sessionsRequired) {
        actor.completedCourses.push(course.id);
        actor.happiness = clamp(actor.happiness + course.gradHappyBonus, 0, 100);
        return {
          ok: true,
          sound: 'success',
          passedOut: Boolean(studyClock.passedOut),
          hitCutoff: Boolean(studyClock.hitCutoff),
          weeklyNotes: studyClock.weeklyNotes,
          questCompleted: qStudy,
          message:
            'เรียนจบ "' +
            course.shortName +
            '" แล้ว! การศึกษา ' +
            actor.education +
            '% (ความสุข +' +
            course.gradHappyBonus +
            '%)'
        };
      }

      return {
        ok: true,
        sound: 'click',
        passedOut: Boolean(studyClock.passedOut),
        hitCutoff: Boolean(studyClock.hitCutoff),
        weeklyNotes: studyClock.weeklyNotes,
        questCompleted: qStudy,
        message:
          'เข้าเรียน ' +
          course.shortName +
          ' 3 ชม. (' +
          prog +
          '/' +
          course.sessionsRequired +
          ') • การศึกษา +' +
          eduGain +
          '%' +
          (actor.studyBonus ? ' (โบนัสเด็กทุน +' + actor.studyBonus + '%!)' : '')
      };
    }

    if (actionType === 'buy_item') {
      if (actor.location !== 'mall') {
        return { ok: false, error: 'สินค้ากลุ่มนี้วางขายที่ห้างสรรพสินค้า' };
      }
      if (!locStatus.open) {
        return { ok: false, error: 'ห้างสรรพสินค้าปิดทำการ (เปิด 10:00 - 22:00 น.)' };
      }
      var item = DATA.ITEMS_MAP[payload];
      if (!item) return { ok: false, error: 'ไม่พบสินค้า' };
      if (hasItem(actor, item.id)) return { ok: false, error: 'คุณมีไอเทมนี้แล้ว' };
      var itemPrice = getEffectivePrice(item.price, gameState);
      if (actor.cash < itemPrice) {
        return {
          ok: false,
          error: 'เงินสดไม่พอซื้อ ' + item.name + ' (ราคา ฿' + itemPrice.toLocaleString('en-US') + ')'
        };
      }

      var itemClock = advanceActorClock(actor, item.durationMinutes || 60, 4);
      actor.cash -= itemPrice;
      actor.items.push(item.id);
      actor.happiness = clamp(actor.happiness + item.happyBonus, 0, 100);
      var itemStatusChanges = [];
      removeStatus(actor, 'torn_clothes', itemStatusChanges);
      removeStatus(actor, 'daydreaming', itemStatusChanges);
      var qItem = advanceQuest(actor, 'buy_item');
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'success',
        passedOut: Boolean(itemClock.passedOut),
        hitCutoff: Boolean(itemClock.hitCutoff),
        weeklyNotes: itemClock.weeklyNotes,
        questCompleted: qItem,
        statusChanges: itemStatusChanges,
        message: 'ถอย "' + item.name + '" สำเร็จ (-฿' + itemPrice.toLocaleString('en-US') + ')! ' + item.effectText
      };
    }

    if (actionType === 'buy_clothes') {
      if (actor.location !== 'mall' && actor.location !== 'market') {
        return { ok: false, error: 'เสื้อผ้าชุดใหม่วางขายที่ตลาดโต้รุ่งและห้างสรรพสินค้า' };
      }
      if (!locStatus.open) {
        return { ok: false, error: locStatus.detail || 'ร้านค้าปิดทำการ' };
      }
      var clothesPrice = getEffectivePrice(200, gameState);
      if (actor.cash < clothesPrice) {
        return { ok: false, error: 'เงินสดไม่พอซื้อชุดใหม่ (ต้องการ ฿' + clothesPrice + ')' };
      }
      var clothesClock = advanceActorClock(actor, 30, 1);
      actor.cash -= clothesPrice;
      actor.happiness = clamp(actor.happiness + 5, 0, 100);
      var clothesChanges = [];
      var curedTorn = removeStatus(actor, 'torn_clothes', clothesChanges);
      removeStatus(actor, 'daydreaming', clothesChanges);
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'cash',
        passedOut: Boolean(clothesClock.passedOut),
        hitCutoff: Boolean(clothesClock.hitCutoff),
        weeklyNotes: clothesClock.weeklyNotes,
        statusChanges: clothesChanges,
        message:
          'ถอยเสื้อผ้าชุดใหม่ (-฿' +
          clothesPrice +
          ', ความสุข +5%)' +
          (curedTorn ? ' • หายจากสถานะ "เสื้อผ้าขาด" แล้ว!' : '')
      };
    }

    if (actionType === 'buy_sandals') {
      if (actor.location !== 'mall' && actor.location !== 'market') {
        return { ok: false, error: 'รองเท้าแตะคู่ใหม่วางขายที่ตลาดโต้รุ่งและห้างสรรพสินค้า' };
      }
      if (!locStatus.open) {
        return { ok: false, error: locStatus.detail || 'ร้านค้าปิดทำการ' };
      }
      var sandalsPrice = getEffectivePrice(150, gameState);
      if (actor.cash < sandalsPrice) {
        return { ok: false, error: 'เงินสดไม่พอซื้อรองเท้าใหม่ (ต้องการ ฿' + sandalsPrice + ')' };
      }
      var sandalsClock = advanceActorClock(actor, 30, 1);
      actor.cash -= sandalsPrice;
      actor.happiness = clamp(actor.happiness + 4, 0, 100);
      var ceSandals = ensureCardEffects(actor);
      ceSandals.brokenSandalsThisTurn = false;
      var sandalsChanges = [];
      var curedSandals = removeStatus(actor, 'broken_sandals', sandalsChanges);
      removeStatus(actor, 'daydreaming', sandalsChanges);
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'cash',
        passedOut: Boolean(sandalsClock.passedOut),
        hitCutoff: Boolean(sandalsClock.hitCutoff),
        weeklyNotes: sandalsClock.weeklyNotes,
        statusChanges: sandalsChanges,
        message:
          'ซื้อรองเท้าแตะคู่ใหม่ (-฿' +
          sandalsPrice +
          ', ความสุข +4%)' +
          (curedSandals ? ' • หายจากสถานะ "รองเท้าแตะขาด" เดินไวปกติแล้ว!' : '')
      };
    }

    if (actionType === 'buy_food') {
      if (actor.location !== 'market') {
        return { ok: false, error: 'อาหารและข้าวกล่องวางขายที่ตลาดโต้รุ่ง' };
      }
      var foodAct = DATA.FOOD_ACTIONS.find(function (f) {
        return f.id === payload;
      });
      if (!foodAct) return { ok: false, error: 'ไม่พบรายการอาหาร' };
      if (!locStatus.open) {
        return { ok: false, error: 'ตลาดปิดช่วง 02:00-05:59 น.' };
      }
      if (foodAct.marketSlot === 'night_only' && !locStatus.nightMarketOpen) {
        return { ok: false, error: 'เมนูตลาดโต้รุ่งขายเฉพาะ 16:00-02:00 น. เท่านั้น!' };
      }
      var foodPrice = getEffectivePrice(foodAct.price, gameState, { isFood: true });
      if (actor.cash < foodPrice) {
        return { ok: false, error: 'เงินสดไม่พอ (ต้องการ ฿' + foodPrice + ')' };
      }

      var foodClock = advanceActorClock(actor, Math.max(30, foodAct.durationMinutes || 45), 3);
      actor.cash -= foodPrice;
      actor.food = clamp(actor.food + foodAct.foodGain, 0, 100);
      actor.happiness = clamp(actor.happiness + foodAct.happyGain, 0, 100);
      actor.foodStock += foodAct.stockGain;
      var foodStatusChanges = [];
      if (foodAct.foodGain > 0) {
        actor.consecutiveWorkShifts = 0;
        actor.ateFoodToday = true;
        removeStatus(actor, 'starving', foodStatusChanges);
        removeStatus(actor, 'boba_withdrawal', foodStatusChanges);
        actor.health = clamp(actor.health + 6, 0, 100);
        actor.energy = clamp(actor.energy + 5, 0, 100);
      }
      var foodTriggers = foodAct.stockGain > 0 ? ['buy_food_stock', 'buy_food'] : ['buy_food'];
      var qFood = advanceQuest(actor, foodTriggers);
      if (gameState) syncGameClockFromPlayer(gameState, actor);

      return {
        ok: true,
        sound: 'click',
        passedOut: Boolean(foodClock.passedOut),
        hitCutoff: Boolean(foodClock.hitCutoff),
        weeklyNotes: foodClock.weeklyNotes,
        questCompleted: qFood,
        statusChanges: foodStatusChanges,
        message:
          foodAct.stockGain > 0
            ? 'ซื้อ ' + foodAct.name + ' เก็บใส่ตู้เย็นหอพัก (เสบียง ' + actor.foodStock + ' ชุด)'
            : 'กิน ' + foodAct.name + ' อิ่มแปล้! (+' + foodAct.foodGain + ' หิว, สุขภาพ +6%, พลัง +5%)'
      };
    }

    if (actionType === 'eat_stock') {
      if (actor.foodStock <= 0) return { ok: false, error: 'ไม่มีเสบียงตุนไว้ในหอ! ไปตลาดก่อน' };
      var eatClock = advanceActorClock(actor, 30, 1);
      actor.foodStock -= 1;
      actor.food = clamp(actor.food + 45, 0, 100);
      actor.happiness = clamp(actor.happiness + 3, 0, 100);
      actor.health = clamp(actor.health + 6, 0, 100);
      actor.energy = clamp(actor.energy + 6, 0, 100);
      actor.consecutiveWorkShifts = 0;
      actor.ateFoodToday = true;
      var eatStockChanges = [];
      removeStatus(actor, 'starving', eatStockChanges);
      removeStatus(actor, 'diarrhea', eatStockChanges);
      var qEatStock = advanceQuest(actor, 'eat_stock');
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'click',
        passedOut: Boolean(eatClock.passedOut),
        hitCutoff: Boolean(eatClock.hitCutoff),
        weeklyNotes: eatClock.weeklyNotes,
        questCompleted: qEatStock,
        statusChanges: eatStockChanges,
        message: 'อุ่นข้าวกล่องกินที่หอ 30 นาที (+45 หิว, สุขภาพ +6%) • เหลือ ' + actor.foodStock + ' ชุด'
      };
    }

    if (actionType === 'dorm_rest') {
      var relax = getRelaxBonuses(actor);
      var happyGain = 8 + relax.happy;
      var healthGain = 10 + relax.health;
      var napClock = advanceActorClock(actor, 120, 0, { skipEnergyDrain: true, noPassOut: true });
      actor.consecutiveWorkShifts = 0;
      actor.energy = clamp(actor.energy + 25, 0, 100);
      actor.happiness = clamp(actor.happiness + happyGain, 0, 100);
      actor.health = clamp(actor.health + healthGain, 0, 100);
      var restChanges = [];
      removeStatus(actor, 'back_pain', restChanges);
      removeStatus(actor, 'diarrhea', restChanges);
      var qRest = advanceQuest(actor, 'dorm_rest');
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'click',
        passedOut: Boolean(napClock.hitCutoff),
        hitCutoff: Boolean(napClock.hitCutoff),
        weeklyNotes: napClock.weeklyNotes,
        questCompleted: qRest,
        statusChanges: restChanges,
        message:
          'งีบหลับพักสายตา 2 ชม.' +
          (relax.happy > 0 || relax.health > 0 ? ' (+บัฟของแต่งห้อง!)' : '') +
          ' พลัง +25%, สุข +' +
          happyGain +
          '%, สุขภาพ +' +
          healthGain +
          '%'
      };
    }

    if (actionType === 'mookata') {
      if (actor.location !== 'mookata') {
        return { ok: false, error: 'ต้องไปที่ร้านหมูกระทะเพื่อเปิดเตากิน' };
      }
      if (!locStatus.open) {
        return { ok: false, error: 'ร้านหมูกระทะปิดทำการ (เปิด 17:00 - 24:00 น.)' };
      }
      var moo = DATA.MOOKATA_ACTIONS.find(function (m) {
        return m.id === payload;
      });
      if (!moo) return { ok: false, error: 'ไม่พบชุดหมูกระทะ' };
      var mooPrice = getEffectivePrice(moo.price, gameState, { isFood: true });
      if (actor.cash < mooPrice) {
        return { ok: false, error: 'เงินสดไม่พอจ่ายค่าหมูกระทะ (฿' + mooPrice + ')' };
      }
      var mooHealthGain = moo.id === 'mookata_vip' ? 16 : 10;
      var mooClock = advanceActorClock(actor, moo.durationMinutes || 90, 4);
      actor.cash -= mooPrice;
      actor.consecutiveWorkShifts = 0;
      actor.ateFoodToday = true;
      var mooChanges = [];
      removeStatus(actor, 'starving', mooChanges);
      removeStatus(actor, 'daydreaming', mooChanges);
      removeStatus(actor, 'boba_withdrawal', mooChanges);
      actor.food = clamp(actor.food + moo.foodGain, 0, 100);
      actor.happiness = clamp(actor.happiness + moo.happyGain, 0, 100);
      actor.health = clamp(actor.health + mooHealthGain, 0, 100);
      actor.energy = clamp(actor.energy + 10, 0, 100);
      var qMoo = advanceQuest(actor, 'mookata');
      if (gameState) syncGameClockFromPlayer(gameState, actor);

      return {
        ok: true,
        sound: 'success',
        passedOut: Boolean(mooClock.passedOut),
        hitCutoff: Boolean(mooClock.hitCutoff),
        weeklyNotes: mooClock.weeklyNotes,
        questCompleted: qMoo,
        statusChanges: mooChanges,
        message:
          'ซัด ' +
          moo.name +
          ' ฟินจัด! (+' +
          moo.foodGain +
          ' หิว, สุข +' +
          moo.happyGain +
          '%, สุขภาพ +' +
          mooHealthGain +
          '%)'
      };
    }

    if (actionType === 'leisure') {
      if (actor.location !== 'mall') {
        return { ok: false, error: 'ต้องไปที่ห้างสรรพสินค้าเพื่อทำกิจกรรมนี้' };
      }
      if (!locStatus.open) {
        return { ok: false, error: 'ห้างสรรพสินค้าปิดทำการ (เปิด 10:00 - 22:00 น.)' };
      }
      var leis = DATA.LEISURE_ACTIONS.find(function (l) {
        return l.id === payload;
      });
      if (!leis) return { ok: false, error: 'ไม่พบกิจกรรม' };
      if (actor.cash < leis.price) {
        return { ok: false, error: 'เงินสดไม่พอ (ต้องการ ฿' + leis.price + ')' };
      }
      var leisClock = advanceActorClock(actor, leis.durationMinutes || 60, 4);
      actor.cash -= leis.price;
      actor.consecutiveWorkShifts = 0;
      actor.food = clamp(actor.food + leis.foodGain, 0, 100);
      actor.happiness = clamp(actor.happiness + leis.happyGain, 0, 100);
      actor.health = clamp(actor.health + 5, 0, 100);
      var leisChanges = [];
      removeStatus(actor, 'daydreaming', leisChanges);
      removeStatus(actor, 'boba_withdrawal', leisChanges);
      var qLeis = advanceQuest(actor, 'leisure');
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'success',
        passedOut: Boolean(leisClock.passedOut),
        hitCutoff: Boolean(leisClock.hitCutoff),
        weeklyNotes: leisClock.weeklyNotes,
        questCompleted: qLeis,
        statusChanges: leisChanges,
        message: leis.name + ' สำเร็จ! ความสุข +' + leis.happyGain + '%, สุขภาพ +5%'
      };
    }

    if (actionType === 'bank_deposit' || actionType === 'atm_deposit') {
      if (!locStatus.open || !locStatus.counterOpen) {
        return { ok: false, error: 'ธนาคารปิดทำการ (เปิด 08:30 - 15:30 น.)' };
      }
      var depAmt = Number(payload) || 0;
      if (depAmt <= 0) return { ok: false, error: 'ระบุจำนวนเงินที่ถูกต้อง' };
      var actualDep = Math.min(depAmt, Math.max(0, actor.cash));
      if (actualDep <= 0) return { ok: false, error: 'ไม่มีเงินสดให้ฝาก' };

      var depClock = advanceActorClock(actor, 30, 2);
      actor.cash -= actualDep;
      actor.bank += actualDep;
      var qDep = advanceQuest(actor, 'bank_deposit');
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'cash',
        passedOut: Boolean(depClock.passedOut),
        hitCutoff: Boolean(depClock.hitCutoff),
        weeklyNotes: depClock.weeklyNotes,
        questCompleted: qDep,
        message:
          (actionType === 'atm_deposit' ? 'ฝากผ่านตู้ ATM ' : 'ฝากเงินที่เคาน์เตอร์ ') +
          '฿' +
          actualDep.toLocaleString('en-US') +
          ' (รับดอก 2% ทุกสัปดาห์)'
      };
    }

    if (actionType === 'bank_withdraw') {
      if (!locStatus.open || !locStatus.atmOpen) {
        return { ok: false, error: 'ธนาคารปิดทำการ (เปิด 08:30 - 15:30 น.)' };
      }
      var wAmt = Number(payload) || 0;
      if (wAmt <= 0) return { ok: false, error: 'ระบุจำนวนเงินที่ถูกต้อง' };
      var actualW = Math.min(wAmt, Math.max(0, actor.bank));
      if (actualW <= 0) return { ok: false, error: 'ไม่มีเงินในบัญชีธนาคาร' };
      var wClock = advanceActorClock(actor, 30, 2);
      actor.bank -= actualW;
      actor.cash += actualW;
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'cash',
        passedOut: Boolean(wClock.passedOut),
        hitCutoff: Boolean(wClock.hitCutoff),
        weeklyNotes: wClock.weeklyNotes,
        message: 'กดเงินสดจากตู้ ATM สำเร็จ ฿' + actualW.toLocaleString('en-US')
      };
    }

    if (actionType === 'buy_lottery') {
      if (!locStatus.open || !locStatus.counterOpen) {
        return { ok: false, error: 'ธนาคารปิดทำการ (เปิด 08:30 - 15:30 น.)' };
      }
      if (actor.lotteryUsedThisWeek) {
        return { ok: false, error: 'สัปดาห์นี้เสี่ยงโชคไปแล้ว รอสัปดาห์หน้านะ!' };
      }
      if (actor.cash < CONSTANTS.LOTTERY_TICKET_PRICE) {
        return { ok: false, error: 'เงินสดไม่พอซื้อหวย (฿' + CONSTANTS.LOTTERY_TICKET_PRICE + ')' };
      }

      var lottoClock = advanceActorClock(actor, 30, 2);
      actor.cash -= CONSTANTS.LOTTERY_TICKET_PRICE;
      actor.lotteryUsedThisWeek = true;
      var qLotto = advanceQuest(actor, 'buy_lottery');
      var luck = actor.luck || 0;
      var jackpotThreshold = 0.08 + luck * 0.0025;
      var prizeThreshold = 0.30 + luck * 0.005;
      var roll = Math.random();
      if (gameState) syncGameClockFromPlayer(gameState, actor);

      if (roll < jackpotThreshold) {
        actor.cash += 3500;
        actor.happiness = clamp(actor.happiness + 15, 0, 100);
        return {
          ok: true,
          sound: 'victory',
          passedOut: Boolean(lottoClock.passedOut),
          hitCutoff: Boolean(lottoClock.hitCutoff),
          weeklyNotes: lottoClock.weeklyNotes,
          questCompleted: qLotto,
          message: 'แจ็กพอตแตก!! ถูกเลขเด็ดรับ +฿3,500 (ความสุข +15%)'
        };
      }
      if (roll < prizeThreshold) {
        actor.cash += 600;
        actor.happiness = clamp(actor.happiness + 5, 0, 100);
        return {
          ok: true,
          sound: 'cash',
          passedOut: Boolean(lottoClock.passedOut),
          hitCutoff: Boolean(lottoClock.hitCutoff),
          weeklyNotes: lottoClock.weeklyNotes,
          questCompleted: qLotto,
          message: 'เฉียดรางวัลใหญ่! ถูกรางวัลปลอบใจ +฿600 (ความสุข +5%)'
        };
      }
      actor.happiness = clamp(actor.happiness - 3, 0, 100);
      return {
        ok: true,
        sound: 'alert',
        passedOut: Boolean(lottoClock.passedOut),
        hitCutoff: Boolean(lottoClock.hitCutoff),
        weeklyNotes: lottoClock.weeklyNotes,
        questCompleted: qLotto,
        message: 'หวยรับประทานเรียบ... งวดหน้าเอาใหม่! (เสีย ฿200, ความสุข -3%)'
      };
    }

    if (actionType === 'buy_lottery_ticket') {
      if (actor.location !== 'market' && actor.location !== 'mall') {
        return { ok: false, error: 'สลากกินแบ่งวางขายเฉพาะที่ตลาดโต้รุ่งและห้างสรรพสินค้า' };
      }
      if (!locStatus.open) {
        return { ok: false, error: locStatus.detail || 'ร้านค้าปิดทำการ' };
      }
      actor.lotteryTickets = Array.isArray(actor.lotteryTickets)
        ? actor.lotteryTickets
        : actor.lotteryTickets
        ? Object.values(actor.lotteryTickets)
        : [];
      if (actor.lotteryTickets.length >= CONSTANTS.LOTTERY_MAX_TICKETS_PER_DRAW) {
        return {
          ok: false,
          error:
            'ซื้อสลากครบสูงสุด ' +
            CONSTANTS.LOTTERY_MAX_TICKETS_PER_DRAW +
            ' ใบต่อ 1 งวดแล้ว! รอประกาศผลทุก ๆ 3 รอบ'
        };
      }
      var ticketPrice = CONSTANTS.LOTTERY_TWO_DIGIT_PRICE;
      if (actor.cash < ticketPrice) {
        return { ok: false, error: 'เงินสดไม่พอซื้อสลากกินแบ่ง (ต้องการ ฿' + ticketPrice + ')' };
      }
      var chosenNum =
        payload === null || payload === undefined || String(payload).trim() === ''
          ? randomLotteryNumber()
          : normalizeLotteryNumber(payload);
      if (!chosenNum) {
        return { ok: false, error: 'กรุณาเลือกเลขท้าย 2 ตัว (00 - 99)' };
      }

      var ticketClock = advanceActorClock(actor, 30, 1);
      actor.cash -= ticketPrice;
      actor.lotteryTickets.push(chosenNum);
      var qTicket = advanceQuest(actor, 'buy_lottery');
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'cash',
        ticketNumber: chosenNum,
        ticketCount: actor.lotteryTickets.length,
        passedOut: Boolean(ticketClock.passedOut),
        hitCutoff: Boolean(ticketClock.hitCutoff),
        weeklyNotes: ticketClock.weeklyNotes,
        questCompleted: qTicket,
        message:
          'ซื้อสลากเลขท้าย 2 ตัว "' +
          chosenNum +
          '" สำเร็จ! (-฿' +
          ticketPrice +
          ' • งวดนี้มี ' +
          actor.lotteryTickets.length +
          '/' +
          CONSTANTS.LOTTERY_MAX_TICKETS_PER_DRAW +
          ' ใบ)'
      };
    }

    if (actionType === 'use_inhaler') {
      if ((actor.herbalInhalers || 0) <= 0) {
        return { ok: false, error: 'คุณไม่มียาดมสมุนไพรเหลือแล้ว' };
      }
      var inhClock = advanceActorClock(actor, 30, 0, { skipEnergyDrain: true, noPassOut: true });
      actor.herbalInhalers -= 1;
      actor.energy = clamp(actor.energy + 25, 0, 100);
      actor.health = clamp(actor.health + 12, 0, 100);
      actor.happiness = clamp(actor.happiness + 10, 0, 100);
      var inhChanges = [];
      removeStatus(actor, 'back_pain', inhChanges);
      removeStatus(actor, 'daydreaming', inhChanges);
      removeStatus(actor, 'diarrhea', inhChanges);
      removeStatus(actor, 'boba_withdrawal', inhChanges);
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'success',
        passedOut: Boolean(inhClock.hitCutoff),
        hitCutoff: Boolean(inhClock.hitCutoff),
        weeklyNotes: inhClock.weeklyNotes,
        statusChanges: inhChanges,
        message: 'สูดยาดมสมุนไพรสุดสดชื่น! พลังงาน +25%, สุขภาพ +12%, ความสุข +10%'
      };
    }

    if (actionType === 'eat_backpack_food') {
      if ((actor.foodStock || 0) <= 0) {
        return { ok: false, error: 'ไม่มีเสบียงในกระเป๋าแล้ว! แวะซื้อที่ตลาดโต้รุ่งได้นะ' };
      }
      var eatBpClock = advanceActorClock(actor, 30, 0, { skipEnergyDrain: true, noPassOut: true });
      actor.foodStock -= 1;
      actor.food = clamp(actor.food + 45, 0, 100);
      actor.energy = clamp(actor.energy + 6, 0, 100);
      actor.happiness = clamp(actor.happiness + 4, 0, 100);
      actor.ateFoodToday = true;
      var bpFoodChanges = [];
      removeStatus(actor, 'starving', bpFoodChanges);
      removeStatus(actor, 'diarrhea', bpFoodChanges);
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'click',
        passedOut: Boolean(eatBpClock.hitCutoff),
        hitCutoff: Boolean(eatBpClock.hitCutoff),
        weeklyNotes: eatBpClock.weeklyNotes,
        statusChanges: bpFoodChanges,
        message: 'เปิดข้าวกล่องจากกระเป๋ากินทันที! ความหิว +45%, พลัง +6%, สุข +4%'
      };
    }

    if (actionType === 'use_coffee') {
      if ((actor.cannedCoffee || 0) <= 0) {
        return { ok: false, error: 'ไม่มีกาแฟกระป๋องในกระเป๋าแล้ว!' };
      }
      var cofClock = advanceActorClock(actor, 30, 0, { skipEnergyDrain: true, noPassOut: true });
      actor.cannedCoffee -= 1;
      actor.energy = clamp(actor.energy + 30, 0, 100);
      actor.happiness = clamp(actor.happiness + 3, 0, 100);
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'success',
        passedOut: Boolean(cofClock.hitCutoff),
        hitCutoff: Boolean(cofClock.hitCutoff),
        weeklyNotes: cofClock.weeklyNotes,
        message: 'กระดกกาแฟกระป๋องสุดเข้ม! ตาสว่างพลังงาน +30%, ความสุข +3%'
      };
    }

    if (actionType === 'use_action_card') {
      var cards = actor.actionCards || [];
      var cardIdx = cards.indexOf(payload);
      if (cardIdx === -1) {
        return { ok: false, error: 'ไม่พบการ์ดใบนี้ในกระเป๋า' };
      }
      var cardObj = DATA.ACTION_CARDS_MAP && DATA.ACTION_CARDS_MAP[payload];
      if (!cardObj) return { ok: false, error: 'ไม่พบข้อมูลการ์ด' };

      var cardUseClock = advanceActorClock(actor, 30, 0, { skipEnergyDrain: true, noPassOut: true });
      cards.splice(cardIdx, 1);

      if (payload === 'card_rain_curse') {
        if (gameState && Array.isArray(gameState.players) && gameState.players.length > 1) {
          var nextIdx = ((Number(gameState.currentPlayerIndex) || 0) + 1) % gameState.players.length;
          if (gameState.players[nextIdx]) {
            gameState.players[nextIdx].rainCursePending = true;
          }
        }
        actor.happiness = clamp(actor.happiness + 5, 0, 100);
        if (gameState) syncGameClockFromPlayer(gameState, actor);
        return {
          ok: true,
          sound: 'success',
          passedOut: Boolean(cardUseClock.hitCutoff),
          hitCutoff: Boolean(cardUseClock.hitCutoff),
          weeklyNotes: cardUseClock.weeklyNotes,
          message: 'ใช้การ์ดเสกฝนตกรถติดสำเร็จ! เตรียมป่วนผู้เล่นคิวถัดไปในรอบหน้า!'
        };
      }

      if (payload === 'card_double_pay') {
        actor.doublePayActive = true;
        actor.happiness = clamp(actor.happiness + 6, 0, 100);
        if (gameState) syncGameClockFromPlayer(gameState, actor);
        return {
          ok: true,
          sound: 'victory',
          passedOut: Boolean(cardUseClock.hitCutoff),
          hitCutoff: Boolean(cardUseClock.hitCutoff),
          weeklyNotes: cardUseClock.weeklyNotes,
          message: 'เปิดใช้งานการ์ดขยันคูณสอง! เข้ากะทำงานรับเงินเดือน x2 เต็มวัน!'
        };
      }

      if (payload === 'card_lucky_number') {
        var cardLuck = actor.luck || 0;
        var cardRoll = Math.random();
        var bonusPrize =
          cardRoll < 0.20 + cardLuck * 0.0025
            ? 1800
            : cardRoll < 0.55 + cardLuck * 0.004
            ? 750
            : 300;
        actor.cash += bonusPrize;
        actor.totalEarned += bonusPrize;
        actor.happiness = clamp(actor.happiness + 8, 0, 100);
        if (gameState) syncGameClockFromPlayer(gameState, actor);
        return {
          ok: true,
          sound: bonusPrize >= 1800 ? 'victory' : 'cash',
          passedOut: Boolean(cardUseClock.hitCutoff),
          hitCutoff: Boolean(cardUseClock.hitCutoff),
          weeklyNotes: cardUseClock.weeklyNotes,
          message:
            'ขูดการ์ดเลขเด็ดเจ้าแม่! รับเงินรางวัล +฿' +
            bonusPrize.toLocaleString('en-US') +
            ' (ความสุข +8%)'
        };
      }
    }

    if (actionType === 'buy_consumable') {
      if (actor.location !== 'market' && actor.location !== 'mall') {
        return { ok: false, error: 'ต้องไปที่ตลาดโต้รุ่งหรือห้างสรรพสินค้าเพื่อซื้อของใช้พกพา' };
      }
      if (!locStatus.open) {
        return {
          ok: false,
          error: locStatus.detail || 'ร้านปิดทำการ'
        };
      }
      var cons = DATA.CONSUMABLES_MAP && DATA.CONSUMABLES_MAP[payload];
      if (!cons) return { ok: false, error: 'ไม่พบสินค้าในร้าน' };
      var consPrice = getEffectivePrice(cons.price, gameState);
      if (actor.cash < consPrice) {
        return { ok: false, error: 'เงินสดไม่พอ (ต้องการ ฿' + consPrice + ')' };
      }
      var buyConsClock = advanceActorClock(actor, Math.max(30, cons.durationMinutes || 30), 2);
      actor.cash -= consPrice;
      if (cons.id === 'herbal_inhaler') actor.herbalInhalers = (actor.herbalInhalers || 0) + 1;
      else if (cons.id === 'canned_coffee') actor.cannedCoffee = (actor.cannedCoffee || 0) + 1;
      var consChanges = [];
      removeStatus(actor, 'torn_clothes', consChanges);
      if (actor.location === 'mall') {
        removeStatus(actor, 'daydreaming', consChanges);
      }
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'success',
        passedOut: Boolean(buyConsClock.passedOut),
        hitCutoff: Boolean(buyConsClock.hitCutoff),
        weeklyNotes: buyConsClock.weeklyNotes,
        statusChanges: consChanges,
        message: 'ซื้อ "' + cons.name + '" ใส่กระเป๋าเป้แล้ว (-฿' + consPrice + ')'
      };
    }

    if (actionType === 'buy_mystery_card') {
      if (actor.location !== 'market' && actor.location !== 'mall') {
        return { ok: false, error: 'ซองสุ่มการ์ดปริศนาวางขายเฉพาะที่ตลาดโต้รุ่งและห้างเท่านั้น' };
      }
      if (!locStatus.open) {
        return { ok: false, error: locStatus.detail || 'ร้านค้าปิดทำการ' };
      }
      var CardsApi = LifeGrind.Cards;
      if (!CardsApi) return { ok: false, error: 'ระบบการ์ดยังไม่พร้อมใช้งาน' };
      ensureCardEffects(actor);
      if (actor.cards.length >= CardsApi.MAX_HAND_SIZE) {
        return { ok: false, error: 'การ์ดบนมือเต็มแล้ว (สูงสุด ' + CardsApi.MAX_HAND_SIZE + ' ใบ)! ใช้การ์ดออกก่อนนะ' };
      }
      var packPrice = CardsApi.MYSTERY_PACK_PRICE || 400;
      if (actor.cash < packPrice) {
        return { ok: false, error: 'เงินสดไม่พอซื้อซองสุ่มการ์ด (ต้องการ ฿' + packPrice + ')' };
      }
      var packClock = advanceActorClock(actor, 30, 1);
      actor.cash -= packPrice;
      var drawPackRes = drawCardForActor(actor);
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'cash',
        passedOut: Boolean(packClock.passedOut),
        hitCutoff: Boolean(packClock.hitCutoff),
        weeklyNotes: packClock.weeklyNotes,
        drawnCard: drawPackRes.card,
        message:
          'สุ่มได้การ์ด "' +
          (drawPackRes.cardName || 'ปริศนา') +
          '" (-฿' +
          packPrice +
          ') • บนมือ ' +
          actor.cards.length +
          '/' +
          CardsApi.MAX_HAND_SIZE +
          ' ใบ'
      };
    }

    if (actionType === 'buy_action_card') {
      var canBuyCardHere =
        (actor.location === 'mall' && locStatus.open) ||
        (actor.location === 'bank' && locStatus.open && locStatus.counterOpen);
      if (!canBuyCardHere) {
        return {
          ok: false,
          error:
            actor.location === 'bank'
              ? 'ธนาคารปิดทำการ (เปิด 08:30 - 15:30 น.)'
              : 'ห้างสรรพสินค้าปิดทำการ (เปิด 10:00 - 22:00 น.)'
        };
      }
      var acard = DATA.ACTION_CARDS_MAP && DATA.ACTION_CARDS_MAP[payload];
      if (!acard) return { ok: false, error: 'ไม่พบการ์ดแอ็กชัน' };
      if (actor.cash < acard.price) {
        return { ok: false, error: 'เงินสดไม่พอ (ต้องการ ฿' + acard.price + ')' };
      }
      var buyCardClock = advanceActorClock(actor, Math.max(30, acard.durationMinutes || 30), 2);
      actor.cash -= acard.price;
      actor.actionCards = actor.actionCards || [];
      actor.actionCards.push(acard.id);
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'success',
        passedOut: Boolean(buyCardClock.passedOut),
        hitCutoff: Boolean(buyCardClock.hitCutoff),
        weeklyNotes: buyCardClock.weeklyNotes,
        message: 'เก็บ "' + acard.name + '" เข้ากระเป๋าเป้แล้ว! กดเปิดใช้ได้ทุกเวลา'
      };
    }

    if (actionType === 'buy_pet') {
      if (actor.location !== 'mall') {
        return { ok: false, error: 'โซนสัตว์เลี้ยงอยู่ที่ห้างสรรพสินค้า' };
      }
      if (!locStatus.open) {
        return { ok: false, error: 'ห้างสรรพสินค้าปิดทำการ (เปิด 10:00 - 22:00 น.)' };
      }
      var pet = DATA.PETS_MAP && DATA.PETS_MAP[payload];
      if (!pet) return { ok: false, error: 'ไม่พบสัตว์เลี้ยง' };
      actor.pets = actor.pets || [];
      if (actor.pets.indexOf(pet.id) !== -1) {
        return { ok: false, error: 'คุณเลี้ยง "' + pet.name + '" อยู่ในหอแล้ว!' };
      }
      var petPrice = getEffectivePrice(pet.price, gameState);
      if (actor.cash < petPrice) {
        return { ok: false, error: 'เงินสดไม่พอรับเลี้ยง (ต้องการ ฿' + petPrice.toLocaleString('en-US') + ')' };
      }
      var petClock = advanceActorClock(actor, pet.durationMinutes || 45, 3);
      actor.cash -= petPrice;
      actor.pets.push(pet.id);
      actor.happiness = clamp(actor.happiness + (pet.happyBonus || 10), 0, 100);
      var petChanges = [];
      removeStatus(actor, 'daydreaming', petChanges);
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'victory',
        passedOut: Boolean(petClock.passedOut),
        hitCutoff: Boolean(petClock.hitCutoff),
        weeklyNotes: petClock.weeklyNotes,
        statusChanges: petChanges,
        message: 'รับเลี้ยง "' + pet.name + '" เข้าหอพักแล้ว (-฿' + petPrice.toLocaleString('en-US') + ')! ' + pet.effectText
      };
    }

    if (actionType === 'buy_pet_food') {
      if (actor.location !== 'mall') {
        return { ok: false, error: 'อาหารสัตว์เลี้ยงวางขายที่ห้างสรรพสินค้า' };
      }
      if (!locStatus.open) {
        return { ok: false, error: 'ห้างสรรพสินค้าปิดทำการ (เปิด 10:00 - 22:00 น.)' };
      }
      if (!actor.pets || actor.pets.length === 0) {
        return { ok: false, error: 'รับเลี้ยงสัตว์ในแท็บสัตว์เลี้ยงก่อนนะ!' };
      }
      var pf = DATA.PET_FOOD;
      var pfPrice = getEffectivePrice(pf.price, gameState);
      if (actor.cash < pfPrice) {
        return { ok: false, error: 'เงินสดไม่พอ (ต้องการ ฿' + pfPrice + ')' };
      }
      var pfClock = advanceActorClock(actor, Math.max(30, pf.durationMinutes || 30), 2);
      actor.cash -= pfPrice;
      actor.happiness = clamp(actor.happiness + pf.happyGain, 0, 100);
      actor.health = clamp(actor.health + pf.healthGain, 0, 100);
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: 'success',
        passedOut: Boolean(pfClock.passedOut),
        hitCutoff: Boolean(pfClock.hitCutoff),
        weeklyNotes: pfClock.weeklyNotes,
        message: 'ซื้ออาหารป้อนน้องสัตว์เลี้ยงแสนสุข! ความสุข +' + pf.happyGain + '%, สุขภาพ +' + pf.healthGain + '%'
      };
    }

    if (actionType === 'pay_rent_debt') {
      var owed = actor.rentDebt || 0;
      if (owed <= 0) return { ok: false, error: 'คุณไม่มียอดค้างค่าเช่าหอ!' };
      if (actor.cash <= 0) return { ok: false, error: 'ไม่มีเงินสดสำหรับชำระหนี้ค่าเช่า' };
      var paid = Math.min(owed, actor.cash);
      var debtClock = advanceActorClock(actor, 30, 1);
      actor.cash -= paid;
      actor.rentDebt -= paid;
      if (actor.rentDebt === 0) {
        actor.happiness = clamp(actor.happiness + 6, 0, 100);
      }
      if (gameState) syncGameClockFromPlayer(gameState, actor);
      return {
        ok: true,
        sound: actor.rentDebt === 0 ? 'victory' : 'cash',
        passedOut: Boolean(debtClock.passedOut),
        hitCutoff: Boolean(debtClock.hitCutoff),
        weeklyNotes: debtClock.weeklyNotes,
        message:
          actor.rentDebt === 0
            ? 'จ่ายหนี้ค่าเช่าครบแล้ว (฿' + paid.toLocaleString('en-US') + ')! ป้าสมรยิ้มแก้มปริ ความสุข +6%'
            : 'ชำระหนี้ค่าเช่าแล้ว ฿' +
              paid.toLocaleString('en-US') +
              ' (คงเหลือ ฿' +
              actor.rentDebt.toLocaleString('en-US') +
              ')'
      };
    }

    return { ok: false, error: 'ไม่รู้จักคำสั่งนี้' };
  }

  function pickRandomEvent(gameState) {
    var events = LifeGrind.DATA.EVENTS;
    if (!events || events.length === 0) return null;

    var pool = events.filter(function (ev) {
      return gameState.usedEventIds.indexOf(ev.id) === -1;
    });
    if (pool.length === 0) {
      gameState.usedEventIds = [];
      pool = events.slice();
    }
    var chosen = pool[Math.floor(Math.random() * pool.length)];
    gameState.usedEventIds.push(chosen.id);
    return chosen;
  }

  function checkWinner(gameState) {
    var players = (gameState && gameState.players) || [];
    if (players.length === 0) return null;

    var scored = players.map(function (actor) {
      return {
        actor: actor,
        goals: getGoals(actor, gameState)
      };
    });

    var completed = scored.filter(function (entry) {
      return entry.goals.allComplete;
    });
    if (completed.length > 0) {
      completed.sort(function (a, b) {
        if (b.goals.starScore !== a.goals.starScore) return b.goals.starScore - a.goals.starScore;
        return b.goals.netWorth - a.goals.netWorth;
      });
      return completed[0].actor.id;
    }

    var winMode = gameState.settings && gameState.settings.winMode;
    var maxDays = gameState.settings && gameState.settings.maxDays;
    if (winMode === 'sprint_14days' && maxDays && gameState.totalDays > maxDays) {
      scored.sort(function (a, b) {
        if (b.goals.starScore !== a.goals.starScore) return b.goals.starScore - a.goals.starScore;
        if (b.goals.avgPct !== a.goals.avgPct) return b.goals.avgPct - a.goals.avgPct;
        return b.goals.netWorth - a.goals.netWorth;
      });
      return scored[0].actor.id;
    }
    return null;
  }

  function applyAttackCardEffect(cardId, sourceActor, targetActor) {
    var srcCe = ensureCardEffects(sourceActor);
    var tgtCe = ensureCardEffects(targetActor);

    if (cardId === 'atk_phapa') {
      var phapaPaid = Math.min(500, Math.max(0, Math.round(targetActor.cash || 0)));
      targetActor.cash = Math.max(0, Math.round((targetActor.cash || 0) - phapaPaid));
      return {
        detailText:
          targetActor.name +
          ' โดนบังคับทำบุญซองผ้าป่า -฿' +
          phapaPaid.toLocaleString('en-US') +
          ' ทันที!',
        spyTargetId: null
      };
    }
    if (cardId === 'atk_flat_tire') {
      tgtCe.doubleTravelEnergyNextTurn = true;
      return {
        detailText: targetActor.name + ' ยางแบน! เทิร์นหน้าเดินทางเสียพลังงานเพิ่ม 2 เท่า',
        spyTargetId: null
      };
    }
    if (cardId === 'atk_mookata_party') {
      var mooPartyPaid = Math.min(300, Math.max(0, Math.round(targetActor.cash || 0)));
      targetActor.cash = Math.max(0, Math.round((targetActor.cash || 0) - mooPartyPaid));
      targetActor.happiness = clamp((targetActor.happiness || 55) + 10, 0, 100);
      tgtCe.nextTurnEnergyPenalty = (tgtCe.nextTurnEnergyPenalty || 0) + 15;
      return {
        detailText:
          targetActor.name +
          ' โดนชวนตี้หมูกระทะดึก -฿' +
          mooPartyPaid.toLocaleString('en-US') +
          ', พลังเริ่มเทิร์นหน้า -15% (สุข +10%)',
        spyTargetId: null
      };
    }
    if (cardId === 'atk_borrow_money') {
      var available = Math.max(0, Math.round(targetActor.cash || 0));
      var stolen = Math.min(400, available);
      targetActor.cash -= stolen;
      sourceActor.cash = (sourceActor.cash || 0) + stolen;
      if (srcCe && stolen > 0) sourceActor.totalEarned = (sourceActor.totalEarned || 0) + stolen;
      return {
        detailText:
          sourceActor.name +
          ' ยืมเงิน ' +
          targetActor.name +
          ' เข้ากระเป๋า +฿' +
          stolen.toLocaleString('en-US') +
          '!',
        spyTargetId: null
      };
    }
    if (cardId === 'atk_spy') {
      return {
        detailText: sourceActor.name + ' ส่งสายสืบแอบส่องข้อมูลลับของ ' + targetActor.name + '!',
        spyTargetId: targetActor.id
      };
    }
    return { detailText: '', spyTargetId: null };
  }

  function playMultiplayerCard(gameState, actor, cardIndex, targetPlayerId) {
    var CardsApi = LifeGrind.Cards;
    if (!gameState || !actor || !CardsApi) {
      return { ok: false, error: 'ข้อมูลการ์ดไม่พร้อมใช้งาน' };
    }
    ensureCardEffects(actor);
    if (cardIndex < 0 || cardIndex >= actor.cards.length) {
      return { ok: false, error: 'ไม่พบการ์ดใบนี้บนมือ' };
    }
    var cardId = actor.cards[cardIndex];
    var card = CardsApi.getCardById(cardId);
    if (!card) return { ok: false, error: 'ไม่พบข้อมูลการ์ด' };
    if (card.passive) {
      return { ok: false, error: '"' + card.name + '" เป็นการ์ดติดตัวอัตโนมัติ ไม่ต้องกดใช้เอง' };
    }

    if (card.category === 'attack') {
      var target = getPlayerById(gameState, targetPlayerId);
      if (!target || target.id === actor.id) {
        return { ok: false, error: 'กรุณาเลือกเพื่อนในห้องเป็นเป้าหมาย 1 คน' };
      }
      ensureCardEffects(target);
      actor.cards.splice(cardIndex, 1);

      // ตรวจสอบการ์ดแก้ทางอัตโนมัติบนมือเป้าหมาย (สีฟ้า)
      var counterIdx = -1;
      var counterId = null;
      for (var cIdx = 0; cIdx < target.cards.length; cIdx++) {
        if (target.cards[cIdx] === 'cnt_shield' || target.cards[cIdx] === 'cnt_reflect') {
          counterIdx = cIdx;
          counterId = target.cards[cIdx];
          break;
        }
      }

      if (counterIdx !== -1 && counterId === 'cnt_shield') {
        target.cards.splice(counterIdx, 1);
        return {
          ok: true,
          outcome: 'blocked',
          sound: 'success',
          spyTargetId: null,
          cardEvent: {
            cardId: card.id,
            cardName: card.name,
            icon: 'shield_charm',
            category: 'counter',
            outcome: 'blocked',
            actorId: actor.id,
            actorName: actor.name,
            targetId: target.id,
            targetName: target.name,
            title: target.name + ' กาง "ยันต์กันป่วน" บล็อกสำเร็จ!',
            subtitle: actor.name + ' โยน "' + card.name + '" ใส่ ' + target.name + ' แต่โดนกันได้หมด!'
          }
        };
      }

      if (counterIdx !== -1 && counterId === 'cnt_reflect') {
        target.cards.splice(counterIdx, 1);
        var reflectedRes =
          card.id === 'atk_spy'
            ? { detailText: 'คำสั่งแอบส่องถูกตีกลับจนไร้ผล!', spyTargetId: null }
            : applyAttackCardEffect(card.id, target, actor);
        return {
          ok: true,
          outcome: 'reflected',
          sound: 'error',
          spyTargetId: null,
          cardEvent: {
            cardId: card.id,
            cardName: card.name,
            icon: 'reflect_mirror',
            category: 'counter',
            outcome: 'reflected',
            actorId: actor.id,
            actorName: actor.name,
            targetId: target.id,
            targetName: target.name,
            title: target.name + ' เปิด "การ์ดสะท้อนกลับ" ตีกลับใส่ ' + actor.name + '!',
            subtitle:
              actor.name +
              ' โยน "' +
              card.name +
              '" แต่โดนสะท้อนเข้าตัวเอง! (' +
              reflectedRes.detailText +
              ')'
          }
        };
      }

      var hitRes = applyAttackCardEffect(card.id, actor, target);
      return {
        ok: true,
        outcome: 'hit',
        sound: card.id === 'atk_borrow_money' ? 'cash' : 'error',
        spyTargetId: hitRes.spyTargetId,
        targetId: target.id,
        cardEvent: {
          cardId: card.id,
          cardName: card.name,
          icon: card.icon,
          category: 'attack',
          outcome: 'hit',
          actorId: actor.id,
          actorName: actor.name,
          targetId: target.id,
          targetName: target.name,
          title: actor.name + ' โยน "' + card.name + '" ใส่ ' + target.name + '!',
          subtitle: hitRes.detailText
        }
      };
    }

    if (card.category === 'buff') {
      actor.cards.splice(cardIndex, 1);
      var ceBuff = ensureCardEffects(actor);
      var buffSub = '';
      var buffStatusChanges = [];
      if (card.id === 'buff_coffee_lipo') {
        actor.energy = clamp((actor.energy || 0) + 35, 0, 100);
        buffSub = actor.name + ' ฟื้นพลังงานทันที +35%! (เป็น ' + actor.energy + '%)';
      } else if (card.id === 'buff_win_moto') {
        ceBuff.freeTravelThisTurn = true;
        buffSub = actor.name + ' ซ้อนพี่วินฟรีทั้งเทิร์น เดินทางไม่เสียพลังงาน!';
      } else if (card.id === 'buff_lucky_mu') {
        ceBuff.doubleNextWorkOrStudy = true;
        buffSub = actor.name + ' เปิดดวงสายมู! ทำงานหรือเรียนครั้งถัดไปได้ x2!';
      } else if (card.id === 'buff_surprise_bonus') {
        actor.cash = (actor.cash || 0) + 1000;
        actor.totalEarned = (actor.totalEarned || 0) + 1000;
        buffSub = actor.name + ' รับโบนัสเข้ากระเป๋าทันที +฿1,000!';
      } else if (card.id === 'buff_secret_inhaler') {
        actor.happiness = clamp((actor.happiness || 0) + 20, 0, 100);
        actor.health = clamp((actor.health || 0) + 15, 0, 100);
        removeStatus(actor, 'back_pain', buffStatusChanges);
        removeStatus(actor, 'daydreaming', buffStatusChanges);
        removeStatus(actor, 'diarrhea', buffStatusChanges);
        removeStatus(actor, 'boba_withdrawal', buffStatusChanges);
        buffSub = actor.name + ' สูดยาดมสูตรลับ ความสุข +20% & สุขภาพ +15% (หายปวดหลัง/เหม่อลอย/ท้องเสีย/ลงแดงชานม)!';
      }

      return {
        ok: true,
        outcome: 'buff',
        sound: card.id === 'buff_surprise_bonus' ? 'cash' : 'success',
        spyTargetId: null,
        statusChanges: buffStatusChanges,
        cardEvent: {
          cardId: card.id,
          cardName: card.name,
          icon: card.icon,
          category: 'buff',
          outcome: 'buff',
          actorId: actor.id,
          actorName: actor.name,
          targetId: actor.id,
          targetName: actor.name,
          title: actor.name + ' ใช้การ์ดบัฟ "' + card.name + '"!',
          subtitle: buffSub
        }
      };
    }

    if (card.category === 'global') {
      actor.cards.splice(cardIndex, 1);
      var glbSub = '';
      if (card.id === 'glb_city_storm') {
        (gameState.players || []).forEach(function (pl) {
          if (pl && pl.id !== actor.id) {
            ensureCardEffects(pl).doubleTravelEnergyNextTurn = true;
          }
        });
        glbSub = 'ผู้เล่นคนอื่นทุกคนเสียพลังงานเดินทาง 2 เท่าในเทิร์นถัดไป!';
      } else if (card.id === 'glb_clearance_sale') {
        gameState.marketSaleOwnerId = actor.id;
        gameState.marketSaleDiscount = 0.30;
        glbSub = 'ทุกคนซื้ออาหารและไอเทมลดราคา 30% จนกว่าจะวนกลับมาเทิร์นของ ' + actor.name + '!';
      }

      return {
        ok: true,
        outcome: 'global',
        sound: 'alert',
        spyTargetId: null,
        cardEvent: {
          cardId: card.id,
          cardName: card.name,
          icon: card.icon,
          category: 'global',
          outcome: 'global',
          actorId: actor.id,
          actorName: actor.name,
          targetId: null,
          targetName: 'ทุกคนในห้อง',
          title: actor.name + ' เปิดการ์ดป่วนทั้งห้อง "' + card.name + '"!',
          subtitle: glbSub
        }
      };
    }

    return { ok: false, error: 'ไม่รู้จักประเภทการ์ดนี้' };
  }

  LifeGrind.State = {
    CONSTANTS: CONSTANTS,
    DEFAULT_GOAL_TARGETS: DEFAULT_GOAL_TARGETS,
    PLAYER_BG_COLORS: PLAYER_BG_COLORS,
    LIFE_BACKGROUNDS: LIFE_BACKGROUNDS,
    LIFE_BACKGROUNDS_MAP: LIFE_BACKGROUNDS_MAP,
    STATUS_EFFECTS: STATUS_EFFECTS,
    STATUS_EFFECTS_MAP: STATUS_EFFECTS_MAP,
    LIFE_TWIST_CARDS: LIFE_TWIST_CARDS,
    LIFE_TWIST_CARDS_MAP: LIFE_TWIST_CARDS_MAP,
    AI_STYLES: AI_STYLES,
    WIN_MODES: WIN_MODES,
    clamp: clamp,
    formatTime: formatTime,
    formatDuration: formatDuration,
    getDayName: getDayName,
    getDayShort: getDayShort,
    getTimePeriod: getTimePeriod,
    isRushHour: isRushHour,
    createActorFromProfile: createActorFromProfile,
    createInitialGameState: createInitialGameState,
    getActivePlayer: getActivePlayer,
    getPlayerById: getPlayerById,
    advanceTurn: advanceTurn,
    isLifeTwistTurn: isLifeTwistTurn,
    hasPendingLifeTwistFor: hasPendingLifeTwistFor,
    applyLifeTwistCard: applyLifeTwistCard,
    hydrateGameState: hydrateGameState,
    syncGameClockFromActivePlayer: syncGameClockFromActivePlayer,
    drawCardForActor: drawCardForActor,
    getEffectivePrice: getEffectivePrice,
    playMultiplayerCard: playMultiplayerCard,
    hasItem: hasItem,
    hasCourse: hasCourse,
    hasStatus: hasStatus,
    addStatus: addStatus,
    removeStatus: removeStatus,
    normalizeLotteryNumber: normalizeLotteryNumber,
    randomLotteryNumber: randomLotteryNumber,
    drawCityLottery: drawCityLottery,
    triggerRoundCityEvent: triggerRoundCityEvent,
    getTravelInfo: getTravelInfo,
    getTravelCost: getTravelCost,
    getLocationStatus: getLocationStatus,
    getNetWorth: getNetWorth,
    getPetBonuses: getPetBonuses,
    getMoodState: getMoodState,
    getBackpackCount: getBackpackCount,
    getStarScore: getStarScore,
    getGoals: getGoals,
    canApplyJob: canApplyJob,
    canStudyCourse: canStudyCourse,
    getRelaxBonuses: getRelaxBonuses,
    getWorkPay: getWorkPay,
    assignNewQuest: assignNewQuest,
    advanceQuest: advanceQuest,
    advanceActorClock: advanceActorClock,
    applyEventTimeCost: applyEventTimeCost,
    moveActor: moveActor,
    performAction: performAction,
    resolveActorDayEnd: resolveActorDayEnd,
    pickRandomEvent: pickRandomEvent,
    checkWinner: checkWinner
  };
})(typeof window !== 'undefined' ? window : globalThis);
