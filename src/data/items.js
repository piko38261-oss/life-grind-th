(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});
  var DATA = (LifeGrind.DATA = LifeGrind.DATA || {});

  DATA.ITEMS = [
    {
      id: 'motorcycle',
      name: 'มอเตอร์ไซค์มือสอง',
      icon: 'motorcycle',
      price: 4500,
      durationMinutes: 60,
      happyBonus: 5,
      weeklyHappy: 0,
      effectText: 'มุดรถติด! เดินทางแค่ 20 นาทีเสมอ (แม้ช่วงรถติดเร่งด่วน)',
      description: 'เวฟมือสองสภาพนางฟ้า บิดทะลุซอยไม่ต้องติดแหง็กตอน 08:00 และ 17:30 น. แถมเพิ่มโบนัสงานไรเดอร์ +฿300!'
    },
    {
      id: 'phone',
      name: 'มือถือใหม่',
      icon: 'phone',
      price: 3500,
      durationMinutes: 60,
      happyBonus: 6,
      weeklyHappy: 3,
      relaxHappyBonus: 2,
      relaxHealthBonus: 2,
      effectText: 'ปลดล็อกงานแอดมิน + ความสุข +3%/สัปดาห์ + พักผ่อนดีขึ้น',
      description: 'จอใหญ่ 5G แรงไม่มีสะดุด ไถฟีดฟินแถมรับงานออนไลน์ได้'
    },
    {
      id: 'suit',
      name: 'ชุดสูท',
      icon: 'suit',
      price: 3000,
      durationMinutes: 60,
      happyBonus: 5,
      weeklyHappy: 0,
      relaxHappyBonus: 0,
      relaxHealthBonus: 0,
      effectText: 'ปลดล็อกงานระดับออฟฟิศจนถึงเจ้าของธุรกิจ',
      description: 'ใส่ออกงานทีไร ราศีจับจน HR ต้องรีบรับเข้าทำงาน'
    },
    {
      id: 'computer',
      name: 'คอมพิวเตอร์ทำงาน',
      icon: 'pc',
      price: 8500,
      durationMinutes: 60,
      happyBonus: 8,
      weeklyHappy: 0,
      relaxHappyBonus: 2,
      relaxHealthBonus: 0,
      effectText: 'ปลดล็อกงาน Tech Lead & เจ้าของธุรกิจ + โบนัสกะละ ฿400-฿500',
      description: 'สเปกแรงทำงานไว ปั่นโปรเจกต์รับค่าคอมเพิ่มทุกกะ (ระดับออฟฟิศขึ้นไป)'
    },
    {
      id: 'aircon',
      name: 'แอร์ติดห้อง',
      icon: 'ac',
      price: 6500,
      durationMinutes: 60,
      happyBonus: 10,
      weeklyHappy: 7,
      relaxHappyBonus: 8,
      relaxHealthBonus: 6,
      effectText: 'ความสุข +7%/สัปดาห์ + นอนพักที่หอเพิ่มสุข +8% & สุขภาพ +6%',
      description: 'บอกลาพัดลมเป่าลมร้อน นอนหอเย็นฉ่ำราวกับอยู่สวิตเซอร์แลนด์'
    },
    {
      id: 'soft_bed',
      name: 'เตียงนุ่มระดับโรงแรม',
      icon: 'bed',
      price: 4000,
      durationMinutes: 60,
      happyBonus: 8,
      weeklyHappy: 4,
      relaxHappyBonus: 6,
      relaxHealthBonus: 10,
      effectText: 'ความสุข +4%/สัปดาห์ + นอนพักที่หอเพิ่มสุข +6% & สุขภาพ +10%',
      description: 'ที่นอนเมมโมรีโฟมนุ่มฟู หลับลึกตื่นมาไม่ปวดหลัง พลังชีวิตพุ่ง!'
    }
  ];

  DATA.ITEMS_MAP = {};
  DATA.ITEMS.forEach(function (item) {
    DATA.ITEMS_MAP[item.id] = item;
  });

  DATA.FOOD_ACTIONS = [
    {
      id: 'food_eat_now',
      location: 'market',
      marketSlot: 'morning_all',
      name: 'ข้าวแกงเช้า + ชาเย็น',
      icon: 'noodle',
      durationMinutes: 45,
      price: 90,
      foodGain: 38,
      happyGain: 4,
      stockGain: 0,
      description: 'ขายตลอด 06:00-02:00 น. อิ่มทันที +38 ความหิว และสดชื่นขึ้นเล็กน้อย'
    },
    {
      id: 'food_stock_1',
      location: 'market',
      marketSlot: 'morning_all',
      name: 'ข้าวกล่องเซเว่นตุนหอ (1 ชุด)',
      icon: 'lunchbox',
      durationMinutes: 30,
      price: 180,
      foodGain: 0,
      happyGain: 0,
      stockGain: 1,
      description: 'ใช้เวลา 30 นาที (06:00-02:00 น.) เก็บใส่ตู้เย็นหอพัก กันหิวตอนดึก!'
    },
    {
      id: 'food_night_skewers',
      location: 'market',
      marketSlot: 'night_only',
      name: 'หมูปิ้ง-ลูกชิ้นปิ้งตลาดโต้รุ่ง',
      icon: 'mookata',
      durationMinutes: 45,
      price: 140,
      foodGain: 48,
      happyGain: 8,
      stockGain: 0,
      description: 'เฉพาะตลาดโต้รุ่ง 16:00-02:00 น. อร่อยฟิน อิ่ม +48 หิว ความสุข +8%'
    },
    {
      id: 'food_stock_3',
      location: 'market',
      marketSlot: 'night_only',
      name: 'เหมาเสบียงโต้รุ่งสุดคุ้ม (3 ชุด)',
      icon: 'supply_box',
      durationMinutes: 45,
      price: 480,
      foodGain: 0,
      happyGain: 3,
      stockGain: 3,
      description: 'เฉพาะตลาดโต้รุ่ง 16:00-02:00 น. ตุนยาว 3 ชุด ประหยัดกว่าซื้อแยก!'
    }
  ];

  DATA.MOOKATA_ACTIONS = [
    {
      id: 'mookata_regular',
      location: 'mookata',
      name: 'บุฟเฟต์หมูกระทะ + น้ำอัดลม',
      icon: 'mookata',
      durationMinutes: 90,
      price: 320,
      foodGain: 55,
      happyGain: 14,
      description: 'เปิด 16:30-23:30 น. ใช้เวลา 1 ชม. 30 นาที อิ่มจุกแถมความสุขพุ่ง!'
    },
    {
      id: 'mookata_vip',
      location: 'mookata',
      name: 'ชุดใหญ่ทะเลเผา + กุ้งแม่น้ำ',
      icon: 'shrimp',
      durationMinutes: 120,
      price: 690,
      foodGain: 80,
      happyGain: 26,
      description: 'เปิด 16:30-23:30 น. จัดเต็มระดับเสี่ย 2 ชม.! อิ่มแทบเต็ม + สุขภาพ +16%'
    }
  ];

  DATA.LEISURE_ACTIONS = [
    {
      id: 'mall_cinema',
      location: 'mall',
      name: 'ดูหนัง IMAX & เดินตากแอร์',
      icon: 'cinema',
      durationMinutes: 150,
      price: 420,
      foodGain: -5,
      happyGain: 18,
      description: 'หนีความวุ่นวายเข้าโรงหนัง 2 ชม. 30 นาที พักสมองเติมความสุข +18%'
    },
    {
      id: 'mall_cafe',
      location: 'mall',
      name: 'จิบกาแฟคาเฟ่ถ่ายรูปลงสตอรี่',
      icon: 'boba',
      durationMinutes: 60,
      price: 160,
      foodGain: 10,
      happyGain: 9,
      description: 'เติมคาเฟอีน 1 ชม. ฟื้นความสุข +9% และสุขภาพ +5%'
    }
  ];

  DATA.CONSUMABLES = [
    {
      id: 'herbal_inhaler',
      name: 'ยาดมสมุนไพร (1 หลอด)',
      icon: 'inhaler',
      price: 150,
      durationMinutes: 30,
      energyGain: 25,
      healthGain: 12,
      happyGain: 10,
      description: 'พกติดกระเป๋าเป้ สูบปุ๊บสดชื่น พลังงาน +25%, สุขภาพ +12%, ความสุข +10%'
    },
    {
      id: 'canned_coffee',
      name: 'กาแฟกระป๋องสุดเข้ม',
      icon: 'coffee_can',
      price: 85,
      durationMinutes: 30,
      energyGain: 30,
      healthGain: 0,
      happyGain: 3,
      description: 'พกติดกระเป๋าเป้ เปิดซดได้ทุกที่ เติมพลังงานทันที +30% และความสุข +3%'
    }
  ];

  DATA.CONSUMABLES_MAP = {};
  DATA.CONSUMABLES.forEach(function (c) {
    DATA.CONSUMABLES_MAP[c.id] = c;
  });

  DATA.ACTION_CARDS = [
    {
      id: 'card_rain_curse',
      name: 'การ์ดเสกฝนตกรถติด',
      icon: 'card_rain',
      price: 450,
      durationMinutes: 30,
      effectText: 'สาปผู้เล่นคิวถัดไปให้เจอพายุรถติดในรอบหน้า เสียเวลา 2 ชม. & ทำงานน้อยลง',
      description: 'สายป่วนตัวตึง! ใช้จากกระเป๋าเมื่อไหร่ คู่แข่งโดนฝนเทรถติดยับในจบวันถัดไป'
    },
    {
      id: 'card_double_pay',
      name: 'การ์ดขยันคูณสองเงินเดือน',
      icon: 'card_double',
      price: 650,
      durationMinutes: 30,
      effectText: 'เพิ่มค่าจ้างเข้ากะทำงาน x2 เท่า ตลอดทั้งวันนี้!',
      description: 'สายปั่นห้ามพลาด! กดใช้ก่อนเข้ากะทำงาน รับค่าเหนื่อยคูณ 2 เต็มวัน'
    },
    {
      id: 'card_lucky_number',
      name: 'การ์ดเลขเด็ดเจ้าแม่',
      icon: 'card_lucky',
      price: 350,
      durationMinutes: 30,
      effectText: 'เปิดลุ้นเงินรางวัลทันที ฿300 - ฿1,800 (ไม่จำกัดรอบสัปดาห์) + สุข +8%',
      description: 'ยันต์เลขเด็ดฉบับพกพา กดเปิดใช้เมื่อไหร่รับลุ้นโชคเงินสดเข้ากระเป๋าทันที'
    }
  ];

  DATA.ACTION_CARDS_MAP = {};
  DATA.ACTION_CARDS.forEach(function (card) {
    DATA.ACTION_CARDS_MAP[card.id] = card;
  });

  DATA.PETS = [
    {
      id: 'pet_orange_cat',
      name: 'แมวส้มจอมขี้เกียจ',
      icon: 'pet_cat',
      price: 2800,
      durationMinutes: 45,
      happyBonus: 10,
      dailyHappy: 6,
      dailyHealth: 0,
      payBonusPct: 0.05,
      effectText: 'โผล่ในห้องหอ + ความสุข +6%/วัน + โบนัสค่าจ้างทำงาน +5%',
      description: 'เหมียวส้มอ้วนกลมนอนกลิ้งบนเตียง เห็นหน้าทีไรใจฟูมีแรงหาตังค์เพิ่ม 5%'
    },
    {
      id: 'pet_soi_dog',
      name: 'หมาจรแสนรู้',
      icon: 'pet_dog',
      price: 3600,
      durationMinutes: 45,
      happyBonus: 12,
      dailyHappy: 5,
      dailyHealth: 4,
      payBonusPct: 0.08,
      effectText: 'โผล่ในห้องหอ + สุข +5%/วัน & สุขภาพ +4%/วัน + ค่าจ้าง +8%',
      description: 'เจ้าตูบซื่อสัตย์คอยเฝ้าห้องให้ แถมพากันออกไปวิ่งรับลม ฟิตทั้งกายและใจ!'
    },
    {
      id: 'pet_beetle',
      name: 'ด้วงกว่างนักสู้',
      icon: 'pet_beetle',
      price: 4200,
      durationMinutes: 45,
      happyBonus: 10,
      dailyHappy: 4,
      dailyHealth: 0,
      payBonusPct: 0.10,
      effectText: 'โผล่ในห้องหอ + ความสุข +4%/วัน + โบนัสค่าจ้างนักสู้ +10%',
      description: 'แชมป์สังเวียนล้านนา เพิ่มพลังใจสายบวก ปลุกฮึกเหิมรับโบนัสค่าจ้างพุ่ง +10%'
    }
  ];

  DATA.PETS_MAP = {};
  DATA.PETS.forEach(function (pet) {
    DATA.PETS_MAP[pet.id] = pet;
  });

  DATA.PET_FOOD = {
    id: 'pet_food',
    name: 'อาหารสัตว์เลี้ยงพรีเมียม',
    icon: 'pet_food',
    price: 240,
    durationMinutes: 30,
    happyGain: 14,
    healthGain: 5,
    description: 'ซื้อป้อนสัตว์เลี้ยงคู่ใจที่หอ เพิ่มความสุขทันที +14% และสุขภาพ +5%'
  };
})(window);
