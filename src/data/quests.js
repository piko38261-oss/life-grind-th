(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});
  var DATA = (LifeGrind.DATA = LifeGrind.DATA || {});

  // เควสต์ย่อยสุ่มสไตล์ไทยกวน ๆ 14 เควสต์ (0 Unicode Emojis)
  DATA.QUESTS = [
    {
      id: 'q_work_3',
      title: 'สายแบกประจำออฟฟิศ',
      desc: 'เข้ากะทำงาน 3 ครั้ง',
      icon: 'briefcase',
      trigger: 'work',
      target: 3,
      reward: { cash: 1200, happiness: 6, health: 0, career: 2 }
    },
    {
      id: 'q_lottery_2',
      title: 'ลุ้นรวยทางลัด',
      desc: 'ซื้อหวยหน้าธนาคาร 2 ใบ',
      icon: 'lottery',
      trigger: 'buy_lottery',
      target: 2,
      reward: { cash: 900, happiness: 8, health: 0, career: 0 }
    },
    {
      id: 'q_items_2',
      title: 'อัปเกรดรังหนู',
      desc: 'ซื้อไอเทมหรือของแต่งห้อง 2 ชิ้น',
      icon: 'ac',
      trigger: 'buy_item',
      target: 2,
      reward: { cash: 1500, happiness: 8, health: 5, career: 0 }
    },
    {
      id: 'q_study_2',
      title: 'เด็กเรียนดีเด่น',
      desc: 'เข้าเรียนที่มหาวิทยาลัย 2 ครั้ง',
      icon: 'grad_cap',
      trigger: 'study',
      target: 2,
      reward: { cash: 1000, happiness: 6, health: 0, career: 0 }
    },
    {
      id: 'q_mookata_2',
      title: 'สายกินตัวจริง',
      desc: 'กินบุฟเฟต์หมูกระทะ 2 ครั้ง',
      icon: 'mookata',
      trigger: 'mookata',
      target: 2,
      reward: { cash: 800, happiness: 10, health: 8, career: 0 }
    },
    {
      id: 'q_rest_2',
      title: 'สายชิลล์รักสุขภาพ',
      desc: 'นอนพักผ่อนที่หอพัก 2 ครั้ง',
      icon: 'bed',
      trigger: 'dorm_rest',
      target: 2,
      reward: { cash: 600, happiness: 6, health: 10, career: 0 }
    },
    {
      id: 'q_deposit_2',
      title: 'นักออมเงินแห่งปี',
      desc: 'ฝากเงินเข้าธนาคาร 2 ครั้ง',
      icon: 'deposit_1k',
      trigger: 'bank_deposit',
      target: 2,
      reward: { cash: 1000, happiness: 5, health: 0, career: 0 }
    },
    {
      id: 'q_stock_2',
      title: 'ตุนเสบียงกันอด',
      desc: 'ซื้อข้าวกล่องตุนที่ตลาด 2 ครั้ง',
      icon: 'lunchbox',
      trigger: 'buy_food_stock',
      target: 2,
      reward: { cash: 750, happiness: 5, health: 5, career: 0 }
    },
    {
      id: 'q_market_3',
      title: 'ขาประจำตลาดโต้รุ่ง',
      desc: 'ซื้อของกิน/เสบียงที่ตลาด 3 ครั้ง',
      icon: 'noodle',
      trigger: 'buy_food',
      target: 3,
      reward: { cash: 950, happiness: 6, health: 6, career: 0 }
    },
    {
      id: 'q_eat_stock_2',
      title: 'พ่อครัวไมโครเวฟ',
      desc: 'อุ่นข้าวกล่องกินที่หอ 2 ครั้ง',
      icon: 'supply_box',
      trigger: 'eat_stock',
      target: 2,
      reward: { cash: 650, happiness: 6, health: 8, career: 0 }
    },
    {
      id: 'q_leisure_2',
      title: 'พักสมองคลายเครียด',
      desc: 'ดูหนังหรือคาเฟ่ที่ห้าง 2 ครั้ง',
      icon: 'cinema',
      trigger: 'leisure',
      target: 2,
      reward: { cash: 850, happiness: 10, health: 5, career: 0 }
    },
    {
      id: 'q_apply_job',
      title: 'อัปเกรดตำแหน่งงาน',
      desc: 'สมัครงานหรือเลื่อนตำแหน่ง 1 ครั้ง',
      icon: 'crown',
      trigger: 'apply_job',
      target: 1,
      reward: { cash: 1000, happiness: 5, health: 0, career: 3 }
    },
    {
      id: 'q_work_5',
      title: 'มนุษย์เงินเดือนพลังม้า',
      desc: 'เข้ากะทำงานสะสม 5 ครั้ง',
      icon: 'tech',
      trigger: 'work',
      target: 5,
      reward: { cash: 2200, happiness: 8, health: 0, career: 4 }
    },
    {
      id: 'q_study_3',
      title: 'ว่าที่เกียรตินิยม',
      desc: 'เข้าเรียนมหาลัยสะสม 3 ครั้ง',
      icon: 'book_green',
      trigger: 'study',
      target: 3,
      reward: { cash: 1600, happiness: 8, health: 0, career: 0 }
    }
  ];

  DATA.QUESTS_MAP = {};
  DATA.QUESTS.forEach(function (q) {
    DATA.QUESTS_MAP[q.id] = q;
  });
})(typeof window !== 'undefined' ? window : globalThis);
