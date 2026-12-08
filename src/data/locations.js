(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});
  var DATA = (LifeGrind.DATA = LifeGrind.DATA || {});

  DATA.LOCATIONS = [
    {
      id: 'dorm',
      name: 'หอพักป้าสมร',
      subtitle: 'ที่ซุกหัวนอน & เก็บเสบียง',
      scheduleText: 'เปิด 00:00 - 24:00 น. (24 ชม.)',
      icon: 'key',
      color: '#c45d2c',
      themeColor: '#c45d2c',
      themeText: '#ffffff',
      themeBadge: '#ffd166',
      sceneBase: './assets/scene-dorm',
      npcName: 'ป้าสมร เจ้าของหอ',
      npcIcon: 'npc',
      speeches: {
        welcome: 'หอพักป้าสมรเปิดตลอด 24 ชม.! แวะงีบ อุ่นข้าวกล่อง หรือกดเข้านอนจบเทิร์นส่งไม้ต่อได้เลย!',
        success: 'เออ ดีมากหนู! นอนหลับให้เต็มอิ่ม พร้อมลุยรอบเทิร์นต่อไป!',
        error: 'ว้าย! เงินหรือพลังงานไม่พอรึเปล่าหนู รีบพักผ่อนก่อนจะวูบกลางทางนะ!'
      },
      pos: { x: 15, y: 31 },
      pawnPos: { x: 19, y: 47 },
      size: { w: 18, h: 25 },
      labelAlign: 'left',
      tagline: 'เปิดตลอด 24 ชม. • ค่าเช่า ฿3,000 ทุก 4 สัปดาห์ • เข้านอนจบเทิร์นฟื้นพลังเต็ม 100%'
    },
    {
      id: 'university',
      name: 'มหาวิทยาลัย',
      subtitle: 'อัปวุฒิการศึกษา 3 ระดับ',
      scheduleText: 'เปิด 08:00 - 17:00 น.',
      icon: 'grad_cap',
      color: '#1e6b43',
      themeColor: '#1e6b43',
      themeText: '#ffffff',
      themeBadge: '#8ce99a',
      sceneBase: './assets/scene-uni',
      npcName: 'อาจารย์วิชัย สายโหด',
      npcIcon: 'npc',
      speeches: {
        welcome: 'เปิดสอนเวลา 08:00 - 17:00 น. ทุกวัน! อยากได้งานเงินเดือนหลักหมื่น รีบเก็บหน่วยกิตเลย!',
        success: 'ยอดเยี่ยม! ความรู้แน่นปึ้กแบบนี้ เตรียมตัวไปสมัครงานระดับสูงได้เลย!',
        error: 'ตอนนี้ยังลงทะเบียนวิชานี้ไม่ได้นะ! เช็กเวลาทำการ วุฒิก่อนหน้า และค่าเทอมให้ครบก่อน!'
      },
      pos: { x: 53, y: 23 },
      pawnPos: { x: 54, y: 34 },
      size: { w: 19, h: 22 },
      labelAlign: 'center',
      labelOffsetTop: true,
      tagline: 'เปิด 08:00 - 17:00 น. • เรียนครั้งละ 3 ชม. ยิ่งจบไว ยิ่งรวยไว'
    },
    {
      id: 'mall',
      name: 'ห้าง/ตลาดนัด',
      subtitle: 'ช้อปไอเทม & เติมความสุข',
      scheduleText: 'เปิด 10:00 - 22:00 น.',
      icon: 'mall',
      color: '#47768c',
      themeColor: '#47768c',
      themeText: '#ffffff',
      themeBadge: '#a5f3fc',
      sceneBase: './assets/scene-mall',
      npcName: 'น้องบีม พนักงานขายสายป้ายยา',
      npcIcon: 'npc',
      speeches: {
        welcome: 'ห้างสรรพสินค้าเปิดบริการ 10:00 - 22:00 น. ค่า! ซื้อมอเตอร์ไซค์ไว้บิด 20 นาทีไหมคะ?',
        success: 'ขอบคุณที่อุดหนุนค่า! ของชิ้นนี้คุ้มเกินราคาแน่นอน รับรองชีวิตติดเทอร์โบ!',
        error: 'อุ๊ย! ห้างปิดแล้ว เงินสดไม่พอ หรือมีของชิ้นนี้อยู่แล้วนะคะ!'
      },
      pos: { x: 83, y: 32 },
      pawnPos: { x: 78, y: 52 },
      size: { w: 19, h: 25 },
      labelAlign: 'right',
      tagline: 'เปิด 10:00 - 22:00 น. • ซื้อมอไซค์ สูท คอมฯ แอร์ เตียงนุ่ม หรือเดินห้างคลายเครียด'
    },
    {
      id: 'jobcenter',
      name: 'ศูนย์จัดหางาน',
      subtitle: 'งานประจำ & พาร์ทไทม์',
      scheduleText: 'เปิด 08:00 - 17:00 น.',
      icon: 'briefcase',
      color: '#1e3a6d',
      themeColor: '#1e3a6d',
      themeText: '#ffffff',
      themeBadge: '#74c0fc',
      sceneBase: './assets/scene-job',
      npcName: 'พี่เอก HR มือทอง',
      npcIcon: 'npc',
      speeches: {
        welcome: 'ศูนย์จัดหางานเปิด 08:00 - 17:00 น. ทุกวัน! รีบมาสมัครงานและเข้ากะเก็บเงินกันเลย!',
        success: 'ขยันแบบนี้เอาโล่ไปเลย! เงินเข้ากระเป๋าแล้ว ลุยต่อให้ถึงเจ้าของธุรกิจ!',
        error: 'เช็กเวลาเปิดทำการ 08:00 - 17:00 น. วุฒิการศึกษา ความหิว และพลังงานก่อนเริ่มนะน้อง!'
      },
      pos: { x: 51, y: 53 },
      pawnPos: { x: 48, y: 63 },
      size: { w: 16, h: 24 },
      labelAlign: 'center',
      tagline: 'เปิด 08:00 - 17:00 น. • งานประจำ 4/8 ชม. และพาร์ทไทม์ไรเดอร์'
    },
    {
      id: 'market',
      name: 'ตลาดโต้รุ่ง',
      subtitle: 'ข้าวแกงเช้า & ตลาดโต้รุ่ง',
      scheduleText: 'เปิด 00:00 - 24:00 น. (24 ชม.)',
      icon: 'noodle',
      color: '#d6332c',
      themeColor: '#d6332c',
      themeText: '#fff9db',
      themeBadge: '#ffd43b',
      sceneBase: './assets/scene-market',
      npcName: 'เจ๊แดง ข้าวแกงร้อยหม้อ',
      npcIcon: 'npc',
      speeches: {
        welcome: 'ตลาดโต้รุ่งเปิดตลอด 24 ชม. นะลูก! ซื้อกินให้อิ่มหรือตุนข้าวกล่อง 7-11 ได้ทุกเวลา!',
        success: 'รับรองอร่อยเด็ด! แถมข้าวกล่องเก็บในตู้เย็นหอพักได้ข้ามวัน ไม่ต้องกลัวหิวโซ!',
        error: 'เงินสดไม่พอจ้าลูก เช็กกระเป๋าตังค์ก่อนนะ!'
      },
      pos: { x: 18, y: 72 },
      pawnPos: { x: 25, y: 83 },
      size: { w: 20, h: 25 },
      labelAlign: 'left',
      tagline: 'เปิดตลอด 24 ชม. • อาหารอิ่มท้อง + เสบียงข้าวกล่อง + ซองสุ่มการ์ด'
    },
    {
      id: 'mookata',
      name: 'ร้านหมูกระทะ',
      subtitle: 'บุฟเฟต์เยียวยาทุกสิ่ง',
      scheduleText: 'เปิด 17:00 - 24:00 น.',
      icon: 'mookata',
      color: '#c94a1f',
      themeColor: '#c94a1f',
      themeText: '#ffffff',
      themeBadge: '#ffe066',
      sceneBase: './assets/scene-mookata',
      npcName: 'เฮียหมู ย่างให้โลกจำ',
      npcIcon: 'npc',
      speeches: {
        welcome: 'เตาร้อนพร้อมเสิร์ฟช่วงเย็น 17:00 - 24:00 น. ทุกวัน! แวะมากินหมูกระทะฮีลใจกันได้!',
        success: 'อิ่มจุกสะใจเลยใช่มั้ยล่ะ! ความสุขและสุขภาพพุ่ง พร้อมลุยต่อ!',
        error: 'ร้านเปิด 17:00 - 24:00 น. นะน้อง หรือเช็กเงินสดในกระเป๋าก่อน!'
      },
      pos: { x: 44, y: 78 },
      pawnPos: { x: 48, y: 85 },
      size: { w: 18, h: 23 },
      labelAlign: 'center',
      tagline: 'เปิด 17:00 - 24:00 น. • อิ่มจุก + ความสุข + สุขภาพพุ่ง'
    },
    {
      id: 'bank',
      name: 'ธนาคาร & แผงหวย',
      subtitle: 'ฝากเงินกินดอก & เสี่ยงโชค',
      scheduleText: 'เปิด 08:30 - 15:30 น.',
      icon: 'bank',
      color: '#b58316',
      themeColor: '#b58316',
      themeText: '#ffffff',
      themeBadge: '#fff3bf',
      sceneBase: './assets/scene-bank',
      npcName: 'พี่หมู ออมทรัพย์ & แม่ค้าหวย',
      npcIcon: 'npc',
      speeches: {
        welcome: 'ธนาคารเปิดให้บริการ 08:30 - 15:30 น. มาฝากเงินเก็บกินดอก 2% หรือเสี่ยงโชคกันได้เลย!',
        success: 'ทำรายการเรียบร้อย! เงินในธนาคารรับดอกเบี้ย 2% ทุกสัปดาห์และนับรวมยอดเงินเก็บ!',
        error: 'ธนาคารเปิด 08:30 - 15:30 น. เท่านั้น หรือลองเช็กยอดเงินในบัญชีก่อนนะ!'
      },
      pos: { x: 88, y: 74 },
      pawnPos: { x: 81, y: 80 },
      size: { w: 18, h: 25 },
      labelAlign: 'right',
      tagline: 'เปิด 08:30 - 15:30 น. • ฝาก/ถอนเงินเก็บ & แผงหวย'
    }
  ];

  DATA.LOCATIONS_MAP = {};
  DATA.LOCATIONS.forEach(function (loc) {
    DATA.LOCATIONS_MAP[loc.id] = loc;
  });
})(window);
