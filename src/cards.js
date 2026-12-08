(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});

  var MAX_HAND_SIZE = 5;
  var STARTING_CARDS = 2;
  var MYSTERY_PACK_PRICE = 400;

  var CATEGORIES = {
    attack: {
      id: 'attack',
      label: 'ป่วนเพื่อน',
      color: '#ef4444',
      bg: '#fee2e2',
      requiresTarget: true,
      passive: false
    },
    buff: {
      id: 'buff',
      label: 'บัฟตัวเอง',
      color: '#22c55e',
      bg: '#dcfce7',
      requiresTarget: false,
      passive: false
    },
    counter: {
      id: 'counter',
      label: 'แก้ทาง/กันป่วน',
      color: '#3b82f6',
      bg: '#dbeafe',
      requiresTarget: false,
      passive: true
    },
    global: {
      id: 'global',
      label: 'ป่วนทั้งห้อง',
      color: '#a855f7',
      bg: '#f3e8ff',
      requiresTarget: false,
      passive: false
    }
  };

  var CARDS = [
    // 1. หมวดป่วนเพื่อน (สีแดง - เลือกเป้าหมายเพื่อน 1 คน)
    {
      id: 'atk_phapa',
      name: 'ซองผ้าป่าสามัคคี',
      category: 'attack',
      icon: 'envelope',
      requiresTarget: true,
      passive: false,
      description: 'ยื่นซองกฐินแบบไม่ให้ปฏิเสธ! บังคับเพื่อนที่เลือกจ่ายเงินสด ฿500 ทันที'
    },
    {
      id: 'atk_flat_tire',
      name: 'ยางแตกกลางทาง',
      category: 'attack',
      icon: 'flat_tire',
      requiresTarget: true,
      passive: false,
      description: 'เทิร์นหน้าเพื่อนที่เลือกต้องเสียพลังงานเดินทางเพิ่ม 2 เท่า (ติดสถานะ 1 เทิร์น)'
    },
    {
      id: 'atk_mookata_party',
      name: 'ชวนตี้หมูกระทะดึก',
      category: 'attack',
      icon: 'mookata',
      requiresTarget: true,
      passive: false,
      description: 'ลากเพื่อนไปปิ้งย่างรอบดึก! เพื่อนเสียเงิน ฿300 และพลังงานเริ่มเทิร์นหน้าลดลง 15% (แต่ได้ความสุข +10%)'
    },
    {
      id: 'atk_borrow_money',
      name: 'ขอยืมตังค์หน่อยเพื่อนรัก',
      category: 'attack',
      icon: 'cash',
      requiresTarget: true,
      passive: false,
      description: 'ดูดเงินจากกระเป๋าเพื่อนที่เลือก ฿400 เข้ากระเป๋าเราทันที (ถ้าเพื่อนมีไม่พอจะดูดเท่าที่มี)'
    },
    {
      id: 'atk_spy',
      name: 'สายสืบแอบส่อง',
      category: 'attack',
      icon: 'spy_glass',
      requiresTarget: true,
      passive: false,
      description: 'แอบเปิดหน้าต่างส่องหลอดความคืบหน้า 4 ด้านและเงินสดของเพื่อนที่เลือก 1 คน นาน 6 วินาที (เห็นเฉพาะคุณคนเดียว)'
    },

    // 2. หมวดบัฟตัวเอง (สีเขียว - กดใช้กับตัวเองในเทิร์น)
    {
      id: 'buff_coffee_lipo',
      name: 'กาแฟช็อตคู่+ลิโพ',
      category: 'buff',
      icon: 'coffee_can',
      requiresTarget: false,
      passive: false,
      description: 'ตาสว่างสายฟ้าแลบ! ฟื้นพลังงานทันที +35%'
    },
    {
      id: 'buff_win_moto',
      name: 'พี่วินเจ้าถิ่น',
      category: 'buff',
      icon: 'motorcycle',
      requiresTarget: false,
      passive: false,
      description: 'ซ้อนท้ายพี่วินทางลัด! ตลอดเทิร์นนี้เดินทางไปทุกสถานที่ฟรี ไม่เสียพลังงาน'
    },
    {
      id: 'buff_lucky_mu',
      name: 'ดวงพุ่งสายมู',
      category: 'buff',
      icon: 'card_lucky',
      requiresTarget: false,
      passive: false,
      description: 'ของขลังทำงาน! การทำงานหรือการเรียนครั้งถัดไปในเทิร์นนี้ ได้เงินหรือ EXP คูณ 2'
    },
    {
      id: 'buff_surprise_bonus',
      name: 'โบนัสเข้าแบบงง ๆ',
      category: 'buff',
      icon: 'trophy',
      requiresTarget: false,
      passive: false,
      description: 'อยู่ ๆ เงินก็เข้ากระเป๋าแบบไม่รู้ตัว! รับเงินสดทันที ฿1,000'
    },
    {
      id: 'buff_secret_inhaler',
      name: 'ยาดมสมุนไพรสูตรลับ',
      category: 'buff',
      icon: 'inhaler',
      requiresTarget: false,
      passive: false,
      description: 'สูดทีเดียวขึ้นสวรรค์! ฟื้นความสุข +20% และสุขภาพ +15%'
    },

    // 3. หมวดแก้ทาง/กันป่วน (สีฟ้า - ทำงานอัตโนมัติเมื่อโดนแกล้ง)
    {
      id: 'cnt_shield',
      name: 'ยันต์กันป่วน',
      category: 'counter',
      icon: 'shield_charm',
      requiresTarget: false,
      passive: true,
      description: 'ติดตัวอัตโนมัติ: เมื่อถูกเพื่อนโยนการ์ดป่วนใส่ ยันต์จะกางบล็อกเอฟเฟกต์ทั้งหมดแล้วสลายหายไป'
    },
    {
      id: 'cnt_reflect',
      name: 'การ์ดสะท้อนกลับ',
      category: 'counter',
      icon: 'reflect_mirror',
      requiresTarget: false,
      passive: true,
      description: 'ติดตัวอัตโนมัติ: เมื่อถูกเพื่อนใช้การ์ดป่วนใส่ จะดีดผลการ์ดนั้นสะท้อนกลับไปโดนผู้ยิงทันที!'
    },

    // 4. หมวดป่วนทั้งห้อง (สีม่วง - ส่งผลทุกคน)
    {
      id: 'glb_city_storm',
      name: 'พายุเข้าเมือง',
      category: 'global',
      icon: 'card_rain',
      requiresTarget: false,
      passive: false,
      description: 'ฝนตกหนักทั่วเมือง! ผู้เล่นคนอื่นทุกคนในห้องติดสถานะเดินทางเสียพลังงานเพิ่ม 2 เท่าในเทิร์นถัดไป'
    },
    {
      id: 'glb_clearance_sale',
      name: 'ตลาดนัดลดล้างสต็อก',
      category: 'global',
      icon: 'sale_tag',
      requiresTarget: false,
      passive: false,
      description: 'ป้ายเซลกระหน่ำ! รอบนี้ทุกคนซื้ออาหารและไอเทมลดราคา 30% จนกว่าจะวนกลับมาเทิร์นคนใช้'
    }
  ];

  var CARDS_MAP = {};
  CARDS.forEach(function (card) {
    CARDS_MAP[card.id] = card;
  });

  function getCardById(id) {
    return CARDS_MAP[id] || null;
  }

  function getCategoryMeta(catId) {
    return CATEGORIES[catId] || CATEGORIES.buff;
  }

  function drawRandomCardId() {
    var idx = Math.floor(Math.random() * CARDS.length);
    return CARDS[idx].id;
  }

  function drawStartingHand(count) {
    var n = typeof count === 'number' ? count : STARTING_CARDS;
    var hand = [];
    for (var i = 0; i < n && hand.length < MAX_HAND_SIZE; i++) {
      hand.push(drawRandomCardId());
    }
    return hand;
  }

  LifeGrind.Cards = {
    MAX_HAND_SIZE: MAX_HAND_SIZE,
    STARTING_CARDS: STARTING_CARDS,
    MYSTERY_PACK_PRICE: MYSTERY_PACK_PRICE,
    CATEGORIES: CATEGORIES,
    CARDS: CARDS,
    CARDS_MAP: CARDS_MAP,
    getCardById: getCardById,
    getCategoryMeta: getCategoryMeta,
    drawRandomCardId: drawRandomCardId,
    drawStartingHand: drawStartingHand
  };
})(typeof window !== 'undefined' ? window : globalThis);
