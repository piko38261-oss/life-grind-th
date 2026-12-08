(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});
  var DATA = (LifeGrind.DATA = LifeGrind.DATA || {});

  DATA.LOCATIONS = [
    {
      id: 'dorm',
      name: 'หอพักป้าสมร',
      subtitle: 'ที่ซุกหัวนอน & เก็บเสบียง',
      scheduleText: 'เปิดบริการ 24 ชม. (โหมดเทส)',
      icon: 'key',
      color: '#c45d2c',
      themeColor: '#c45d2c',
      themeText: '#ffffff',
      themeBadge: '#ffd166',
      sceneBase: './assets/scene-dorm',
      npcName: 'ป้าสมร เจ้าของหอ',
      npcIcon: 'npc',
      speeches: {
        welcome: 'เข้าหอพักได้ตลอด 24 ชม. ในโหมดเทส! กดเข้านอนเมื่อไรก็จบเทิร์นส่งไม้ต่อให้เพื่อนได้เลย!',
        success: 'เออ ดีมากหนู! นอนหลับให้เต็มอิ่ม พร้อมลุยรอบเทิร์นต่อไป!',
        error: 'ว้าย! เงินหรือพลังงานไม่พอรึเปล่าหนู รีบพักผ่อนก่อนจะวูบกลางทางนะ!'
      },
      pos: { x: 15, y: 31 },
      pawnPos: { x: 19, y: 47 },
      size: { w: 18, h: 25 },
      labelAlign: 'left',
      tagline: 'ค่าเช่า ฿3,000 ทุก 4 สัปดาห์ • เข้านอนจบเทิร์นฟื้นพลังเต็ม 100%'
    },
    {
      id: 'university',
      name: 'มหาวิทยาลัย',
      subtitle: 'อัปวุฒิการศึกษา 3 ระดับ',
      scheduleText: 'เปิดบริการ 24 ชม. (โหมดเทส)',
      icon: 'grad_cap',
      color: '#1e6b43',
      themeColor: '#1e6b43',
      themeText: '#ffffff',
      themeBadge: '#8ce99a',
      sceneBase: './assets/scene-uni',
      npcName: 'อาจารย์วิชัย สายโหด',
      npcIcon: 'npc',
      speeches: {
        welcome: 'เปิดสอนตลอด 24 ชม. ทุกวันในช่วงเทส! อยากได้งานเงินเดือนหลักหมื่น รีบเก็บหน่วยกิตเลย!',
        success: 'ยอดเยี่ยม! ความรู้แน่นปึ้กแบบนี้ เตรียมตัวไปสมัครงานระดับสูงได้เลย!',
        error: 'ตอนนี้ยังลงทะเบียนวิชานี้ไม่ได้นะ! เช็กวุฒิก่อนหน้าและค่าเทอมให้ครบก่อน!'
      },
      pos: { x: 53, y: 23 },
      pawnPos: { x: 54, y: 34 },
      size: { w: 19, h: 22 },
      labelAlign: 'center',
      labelOffsetTop: true,
      tagline: 'เรียนครั้งละ 3 ชม. (เปิด 24 ชม. ในโหมดเทส) ยิ่งจบไว ยิ่งรวยไว'
    },
    {
      id: 'mall',
      name: 'ห้าง/ตลาดนัด',
      subtitle: 'ช้อปไอเทม & เติมความสุข',
      scheduleText: 'เปิดบริการ 24 ชม. (โหมดเทส)',
      icon: 'mall',
      color: '#47768c',
      themeColor: '#47768c',
      themeText: '#ffffff',
      themeBadge: '#a5f3fc',
      sceneBase: './assets/scene-mall',
      npcName: 'น้องบีม พนักงานขายสายป้ายยา',
      npcIcon: 'npc',
      speeches: {
        welcome: 'ห้างเปิด 24 ชม. ในโหมดเทสค่า! ซื้อมอเตอร์ไซค์ไว้บิด 20 นาทีตลอดทางไหมคะ?',
        success: 'ขอบคุณที่อุดหนุนค่า! ของชิ้นนี้คุ้มเกินราคาแน่นอน รับรองชีวิตติดเทอร์โบ!',
        error: 'อุ๊ย! เงินสดไม่พอ หรือมีของชิ้นนี้อยู่แล้วนะคะ!'
      },
      pos: { x: 83, y: 32 },
      pawnPos: { x: 78, y: 52 },
      size: { w: 19, h: 25 },
      labelAlign: 'right',
      tagline: 'ซื้อมอไซค์ สูท คอมฯ แอร์ เตียงนุ่ม หรือเดินห้างคลายเครียด (เปิด 24 ชม.)'
    },
    {
      id: 'jobcenter',
      name: 'ศูนย์จัดหางาน',
      subtitle: 'งานประจำ & พาร์ทไทม์',
      scheduleText: 'เปิดบริการ 24 ชม. (โหมดเทส)',
      icon: 'briefcase',
      color: '#1e3a6d',
      themeColor: '#1e3a6d',
      themeText: '#ffffff',
      themeBadge: '#74c0fc',
      sceneBase: './assets/scene-job',
      npcName: 'พี่เอก HR มือทอง',
      npcIcon: 'npc',
      speeches: {
        welcome: 'เปิดรับสมัครและเข้ากะตลอด 24 ชม. ไม่มีหักสายในโหมดเทส! ลุยงานเก็บเงินได้เลย!',
        success: 'ขยันแบบนี้เอาโล่ไปเลย! เงินเข้ากระเป๋าแล้ว ลุยต่อให้ถึงเจ้าของธุรกิจ!',
        error: 'เช็กวุฒิการศึกษา ความหิว หรือพลังงานก่อนเริ่มเข้ากะนะน้อง!'
      },
      pos: { x: 51, y: 53 },
      pawnPos: { x: 48, y: 63 },
      size: { w: 16, h: 24 },
      labelAlign: 'center',
      tagline: 'งานประจำ 4/8 ชม. และพาร์ทไทม์ไรเดอร์ เข้ากะได้ 24 ชม. ในโหมดเทส!'
    },
    {
      id: 'market',
      name: 'ตลาดโต้รุ่ง',
      subtitle: 'ข้าวแกงเช้า & ตลาดโต้รุ่ง',
      scheduleText: 'เปิดบริการ 24 ชม. (โหมดเทส)',
      icon: 'noodle',
      color: '#d6332c',
      themeColor: '#d6332c',
      themeText: '#fff9db',
      themeBadge: '#ffd43b',
      sceneBase: './assets/scene-market',
      npcName: 'เจ๊แดง ข้าวแกงร้อยหม้อ',
      npcIcon: 'npc',
      speeches: {
        welcome: 'ตลาดเปิดขายครบทุกเมนู 24 ชม. ในโหมดเทสนะลูก! ซื้อกินเลยหรือตุนข้าวกล่องก็ได้!',
        success: 'รับรองอร่อยเด็ด! แถมข้าวกล่องเก็บในตู้เย็นหอพักได้ข้ามวัน ไม่ต้องกลัวหิวโซ!',
        error: 'เงินสดไม่พอจ้าลูก เช็กกระเป๋าตังค์ก่อนนะ!'
      },
      pos: { x: 18, y: 72 },
      pawnPos: { x: 25, y: 83 },
      size: { w: 20, h: 25 },
      labelAlign: 'left',
      tagline: 'อาหารอิ่มท้อง + เสบียงข้าวกล่อง 7-11 ซื้อได้ตลอด 24 ชม.!'
    },
    {
      id: 'mookata',
      name: 'ร้านหมูกระทะ',
      subtitle: 'บุฟเฟต์เยียวยาทุกสิ่ง',
      scheduleText: 'เปิดบริการ 24 ชม. (โหมดเทส)',
      icon: 'mookata',
      color: '#c94a1f',
      themeColor: '#c94a1f',
      themeText: '#ffffff',
      themeBadge: '#ffe066',
      sceneBase: './assets/scene-mookata',
      npcName: 'เฮียหมู ย่างให้โลกจำ',
      npcIcon: 'npc',
      speeches: {
        welcome: 'เตาร้อนพร้อมเสิร์ฟ 24 ชม. ในโหมดเทส! แวะมากินหมูกระทะฮีลใจกันได้ตลอด!',
        success: 'อิ่มจุกสะใจเลยใช่มั้ยล่ะ! ความสุขและสุขภาพพุ่ง พร้อมลุยต่อ!',
        error: 'ตังค์ในกระเป๋าไม่พอนะน้อง ลองเช็กเงินสดดูก่อน!'
      },
      pos: { x: 44, y: 78 },
      pawnPos: { x: 48, y: 85 },
      size: { w: 18, h: 23 },
      labelAlign: 'center',
      tagline: 'เปิด 24 ชม. ในโหมดเทส! อิ่มจุก + ความสุข + สุขภาพพุ่ง'
    },
    {
      id: 'bank',
      name: 'ธนาคาร & แผงหวย',
      subtitle: 'ฝากเงินกินดอก & เสี่ยงโชค',
      scheduleText: 'เปิดบริการ 24 ชม. (โหมดเทส)',
      icon: 'bank',
      color: '#b58316',
      themeColor: '#b58316',
      themeText: '#ffffff',
      themeBadge: '#fff3bf',
      sceneBase: './assets/scene-bank',
      npcName: 'พี่หมู ออมทรัพย์ & แม่ค้าหวย',
      npcIcon: 'npc',
      speeches: {
        welcome: 'เคาน์เตอร์ ตู้ ATM และแผงหวยเปิด 24 ชม. ในโหมดเทส! ฝากกินดอกหรือเสี่ยงโชคได้เลย!',
        success: 'ทำรายการเรียบร้อย! เงินในธนาคารรับดอกเบี้ย 2% ทุกสัปดาห์และนับรวมเป้าหมาย!',
        error: 'ยอดเงินไม่พอทำรายการจ้า ลองเช็กยอดเงินสดหรือในบัญชีก่อนนะ!'
      },
      pos: { x: 88, y: 74 },
      pawnPos: { x: 81, y: 80 },
      size: { w: 18, h: 25 },
      labelAlign: 'right',
      tagline: 'เคาน์เตอร์ ตู้ ATM & แผงหวย เปิดตลอด 24 ชม. (โหมดเทส)'
    }
  ];

  DATA.LOCATIONS_MAP = {};
  DATA.LOCATIONS.forEach(function (loc) {
    DATA.LOCATIONS_MAP[loc.id] = loc;
  });
})(window);
