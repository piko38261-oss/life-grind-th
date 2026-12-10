(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});
  var DATA = (LifeGrind.DATA = LifeGrind.DATA || {});

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  // การ์ดอีเวนต์สุ่มสไตล์ไทยกวน ๆ อย่างน้อย 12 เหตุการณ์ (มี 14 เหตุการณ์)
  DATA.EVENTS = [
    {
      id: 'electricity_9_baht',
      title: 'บิลค่าไฟหอพักหน่วยละ 9 บาท!',
      icon: 'bolt',
      tag: 'บิลสุดช็อก',
      tone: 'bad',
      description: 'ป้าสมรเคาะประตูยิ้มหวาน พร้อมยื่นบิลค่าไฟที่แพงกว่าค่าครองชีพยุโรป แอร์ก็ไม่ได้เปิดทำไมมันขึ้นเยอะจังวะป้า!',
      choices: [
        {
          label: 'กัดฟันจ่ายไป ฿900 (เพื่อความอยู่รอด)',
          hint: 'เงิน -฿900 • ความสุข -6%',
          effect: function (actor) {
            actor.cash = Math.max(0, (actor.cash || 0) - 900);
            actor.happiness = clamp(actor.happiness - 6, 0, 100);
            return 'จ่ายค่าไฟหน่วยละ 9 บาทไป ฿900 แบบน้ำตาซึม (ความสุข -6%)';
          }
        }
      ]
    },
    {
      id: 'friend_borrow_money',
      title: 'เพื่อนเก่าสมัยมัธยมทักมา: "มึง ว่างปะ?"',
      icon: 'phone',
      tag: 'ทางเลือกวัดใจ',
      tone: 'choice',
      description: 'ไอ้ท็อปเพื่อนเก่าที่ไม่ได้คุยกันมา 5 ปีทักแชตมาตอนตีสอง "ช็อตว่ะ ยืมสัก 1,200 เดี๋ยวสิ้นเดือนคืน พร้อมดอกเบี้ยน้ำใจ"',
      choices: [
        {
          label: 'ใจอ่อนโอนให้ยืม ฿1,200 (วัดดวง)',
          hint: '60% หายเงียบ / 40% คืน ฿1,800 + ความสุข',
          effect: function (actor) {
            if (actor.cash < 1200) {
              actor.happiness = clamp(actor.happiness - 3, 0, 100);
              return 'จะโอนให้แต่เช็กยอดเงินแล้วไม่พอ เลยส่งสติกเกอร์ร้องไห้กลับไป (ความสุข -3%)';
            }
            actor.cash -= 1200;
            if (Math.random() < 0.4) {
              actor.cash += 1800;
              actor.happiness = clamp(actor.happiness + 8, 0, 100);
              return 'ปาฏิหาริย์มีจริง! เพื่อนโอนคืนมา ฿1,800 พร้อมคำขอบคุณ (กำไร +฿600, ความสุข +8%)';
            }
            actor.happiness = clamp(actor.happiness - 8, 0, 100);
            return 'โอนปุ๊บ ขึ้น "อ่านแล้ว" แล้วบล็อกเฟซหนีทันที! เสียฟรี ฿1,200 (ความสุข -8%)';
          }
        },
        {
          label: 'แกล้งหลับ & บอกว่า "กูก็กินมาม่าอยู่"',
          hint: 'ไม่เสียเงิน • ความสุข -2%',
          effect: function (actor) {
            actor.happiness = clamp(actor.happiness - 2, 0, 100);
            return 'รักษาเงินในกระเป๋าไว้ได้สำเร็จ แม้จะรู้สึกเกรงใจนิด ๆ (ความสุข -2%)';
          }
        }
      ]
    },
    {
      id: 'rain_traffic_jam',
      title: 'ฝนตกหนัก น้ำท่วมรอระบายทั้งซอย!',
      icon: 'rain',
      tag: 'ชีวิตคนเมือง',
      tone: 'bad',
      description: 'พายุเข้าแบบไม่เกรงใจตารางชีวิต รถติดเป็นอัมพาต แถมน้ำขังสูงถึงตาตุ่ม กว่าจะฝ่าออกมาได้เล่นเอาหมดแรง',
      choices: [
        {
          label: 'ลุยน้ำไปต่อทั้งชุดเปียก ๆ',
          hint: 'เวลาเดินไป +2 ชม. • พลังงาน -10% • ความสุข -5%',
          effect: function (actor) {
            if (LifeGrind.State && LifeGrind.State.applyEventTimeCost) {
              LifeGrind.State.applyEventTimeCost(actor, 120, 10);
            }
            actor.happiness = clamp(actor.happiness - 5, 0, 100);
            return 'เสียเวลาติดแหง็กกลางสายฝนไป 2 ชม. พลังงาน -10% แถมรองเท้าชื้น (ความสุข -5%)';
          }
        }
      ]
    },
    {
      id: 'mookata_promo',
      title: 'ร้านหมูกระทะปากซอยจัดโปรฯ มา 1 แถมกุ้ง!',
      icon: 'mookata',
      tag: 'โปรโมชันยั่วใจ',
      tone: 'choice',
      description: 'กลิ่นหมูย่างลอยมาเตะจมูกถึงหน้าหอ! ร้านประจำลดราคาพิเศษเหลือแค่ ฿200 เท่านั้น แถมฟรีไอติมไม่อั้น',
      choices: [
        {
          label: 'จัดสิครับรออะไร! กินโปรฯ ฿200',
          hint: 'เงิน -฿200 • ใช้เวลา 1 ชม. 30 น. • หิว +45 • ความสุข +14%',
          effect: function (actor) {
            if (actor.cash < 200) {
              actor.happiness = clamp(actor.happiness - 4, 0, 100);
              return 'เปิดกระเป๋าดูมีแต่แบงก์ยี่สิบ เลยได้แต่นั่งดมควันหมูกระทะอยู่หน้าหอ (ความสุข -4%)';
            }
            actor.cash -= 200;
            if (LifeGrind.State && LifeGrind.State.applyEventTimeCost) {
              LifeGrind.State.applyEventTimeCost(actor, 90, 5);
            }
            actor.food = clamp(actor.food + 45, 0, 100);
            actor.happiness = clamp(actor.happiness + 14, 0, 100);
            return 'ซัดหมูกระทะโปรโมชันคุ้มเกินราคา! อิ่มจุก (+45 หิว, ความสุข +14%)';
          }
        },
        {
          label: 'ห้ามใจไว้! เราต้องสร้างเนื้อสร้างตัว',
          hint: 'ประหยัดเงิน • ความสุข -2%',
          effect: function (actor) {
            actor.happiness = clamp(actor.happiness - 2, 0, 100);
            return 'กลืนน้ำลายเอื๊อกแล้วเดินผ่านร้านไปอย่างผู้ชนะ...มั้ง (ความสุข -2%)';
          }
        }
      ]
    },
    {
      id: 'lottery_win',
      title: 'แม่ค้าลอตเตอรี่ยัดเยียดเลขเด็ดท้าย 2 ตัว!',
      icon: 'lottery',
      tag: 'ดวงมหาเฮง',
      tone: 'good',
      description: 'เลขทะเบียนรถป้าสมรที่ฝันเห็นเมื่อคืนดันตรงกับใบสุดท้ายบนแผงพอดี พอประกาศผลปุ๊บ... เฮลั่นซอย!',
      choices: [
        {
          label: 'ขึ้นเงินรางวัลอย่างหล่อ!',
          hint: 'เงิน +฿2,000 • ความสุข +12%',
          effect: function (actor) {
            actor.cash += 2000;
            actor.happiness = clamp(actor.happiness + 12, 0, 100);
            return 'ถูกเลขท้าย 2 ตัวรับเหนาะ ๆ +฿2,000! เดินยิ้มแก้มปริทั้งสัปดาห์ (ความสุข +12%)';
          }
        }
      ]
    },
    {
      id: 'lottery_bust',
      title: 'โดนหวยกินเรียบ! เลขออกเฉียดไปแต้มเดียว',
      icon: 'skull',
      tag: 'ช้ำใจสายเสี่ยง',
      tone: 'bad',
      description: 'ซื้อ 48 ดันออก 49 แถมเจ้ามือยังทักมายิ้มเยาะว่า "งวดหน้าเอาใหม่นะน้อง" เจ็บกระดองใจสุด ๆ',
      choices: [
        {
          label: 'พอกันทีงวดนี้ (เจ็บใจโว้ย)',
          hint: 'เงิน -฿400 • ความสุข -7%',
          effect: function (actor) {
            actor.cash = Math.max(0, (actor.cash || 0) - 400);
            actor.happiness = clamp(actor.happiness - 7, 0, 100);
            return 'เสียค่าครูให้เจ้ามือหวยไป ฿400 พร้อมความช้ำใจ (ความสุข -7%)';
          }
        }
      ]
    },
    {
      id: 'surprise_bonus',
      title: 'โบนัสพิเศษ & ค่าขนมจากผลงานเข้าตา!',
      icon: 'cash',
      tag: 'ข่าวดีรับทรัพย์',
      tone: 'good',
      description: 'หัวหน้า (หรือลูกค้าประจำ) ชมว่าช่วงนี้ขยันเกินหน้าเกินตาใคร เลยโอนค่าเหนื่อยพิเศษมาให้เป็นกำลังใจ!',
      choices: [
        {
          label: 'ขอบคุณครับ/ค่ะ! รับเงินเข้ากระเป๋า',
          hint: 'เงิน +฿1,500 (หรือ +฿2,800 ถ้างามสูง) • ความสุข +8%',
          effect: function (actor) {
            var bonus = actor.jobId && actor.jobId !== 'server' ? 2800 : 1500;
            actor.cash += bonus;
            actor.happiness = clamp(actor.happiness + 8, 0, 100);
            return 'ได้รับโบนัสพิเศษเข้ากระเป๋า +฿' + bonus.toLocaleString('en-US') + '! (ความสุข +8%)';
          }
        }
      ]
    },
    {
      id: 'boba_bogo',
      title: 'ชานมไข่มุกเจ้าดังจัดโปร 1 แถม 1!',
      icon: 'boba',
      tag: 'ของหวานฮีลใจ',
      tone: 'choice',
      description: 'คิวหน้าร้านยาวประมาณ 10 เมตร แต่วันนี้ชานมไข่มุกแก้วโปรดลดครึ่งราคา ตกแก้วละ ฿80 เองนะ!',
      choices: [
        {
          label: 'ต่อคิวซื้อมากินให้หนำใจ (-฿120)',
          hint: 'เงิน -฿120 • หิว +20 • ความสุข +10%',
          effect: function (actor) {
            if (actor.cash < 120) {
              return 'เงินไม่พอซื้อชานมไข่มุก เลยกินน้ำเปล่าแก้ขัดไปก่อน';
            }
            actor.cash -= 120;
            actor.food = clamp(actor.food + 20, 0, 100);
            actor.happiness = clamp(actor.happiness + 10, 0, 100);
            return 'ดูดชานมไข่มุกหวานเจี๊ยบ น้ำตาลขึ้นสมองสดชื่นสุด ๆ (+20 หิว, ความสุข +10%)';
          }
        },
        {
          label: 'ไม่เอาอะ กลัวน้ำตาลขึ้น + ประหยัด',
          hint: 'ประหยัด ฿120',
          effect: function () {
            return 'เดินเชิดหน้าหนีความหวาน รักษาสุขภาพและเงินในบัญชีไว้ได้';
          }
        }
      ]
    },
    {
      id: 'dorm_wifi_down',
      title: 'เน็ตหอพักล่มทั้งตึก! ช่างบอกรออีก 2 วัน',
      icon: 'wifi',
      tag: 'ภัยพิบัติวัยรุ่น',
      tone: 'bad',
      description: 'หมุนติ้ว ๆ จนหัวร้อน จะทำงานส่งหรือปั่นการบ้านก็ลำบาก ต้องแชร์เน็ตมือถือแทน',
      choices: [
        {
          label: 'สมัครโปรเน็ตเสริมแก้ขัด (-฿250)',
          hint: 'เงิน -฿250 • ความสุข -5%',
          effect: function (actor) {
            actor.cash = Math.max(0, (actor.cash || 0) - 250);
            actor.happiness = clamp(actor.happiness - 5, 0, 100);
            return 'เสียค่าโปรเสริมไป ฿250 เพื่อให้ชีวิตออนไลน์เดินหน้าต่อได้ (ความสุข -5%)';
          }
        }
      ]
    },
    {
      id: 'mom_transfer',
      title: 'แม่ทักไลน์ส่งสติกเกอร์ "สวัสดีวันจันทร์" พร้อมสลิป!',
      icon: 'gift',
      tag: 'กำลังใจจากทางบ้าน',
      tone: 'good',
      description: '"เห็นลูกตั้งใจสร้างตัว แม่โอนค่าขนมมาให้นะลูก กินข้าวให้อิ่ม ๆ ล่ะ" น้ำตาจิไหล!',
      choices: [
        {
          label: 'รักแม่ที่สุดในโลกเลยครับ/ค่ะ!',
          hint: 'เงิน +฿1,200 • ความสุข +10%',
          effect: function (actor) {
            actor.cash += 1200;
            actor.happiness = clamp(actor.happiness + 10, 0, 100);
            return 'แม่โอนค่าขนมมาให้ +฿1,200 ใจฟูสุด ๆ (ความสุข +10%)';
          }
        }
      ]
    },
    {
      id: 'midnight_flash_sale',
      title: 'แอปส้มเด้งแจ้งเตือน Flash Sale เที่ยงคืน!',
      icon: 'supply_box',
      tag: 'กับดักนักช้อป',
      tone: 'choice',
      description: 'โค้ดลด 50% มาแล้ว! ของใช้จิปาถะ+ขนมขบเคี้ยวชุดใหญ่ลดเหลือแค่ ฿550 กดใส่ตะกร้าไว้แล้วนะ...',
      choices: [
        {
          label: 'กดสั่งสิ! ของมันต้องมี (-฿550)',
          hint: 'เงิน -฿550 • เสบียง +1 • ความสุข +10%',
          effect: function (actor) {
            if (actor.cash < 550) {
              return 'กดจ่ายไม่ผ่านเพราะยอดเงินไม่พอ รอดตัวจากการล้มละลายไปได้หวุดหวิด!';
            }
            actor.cash -= 550;
            actor.foodStock += 1;
            actor.happiness = clamp(actor.happiness + 10, 0, 100);
            return 'ช้อปปิ้งเยียวยาจิตใจ! ได้เสบียงเพิ่ม 1 ชุด และความสุข +10%';
          }
        },
        {
          label: 'ล็อกหน้าจอแล้วนอน! ไม่หลงกลหรอก',
          hint: 'รอดพ้นการเสียเงิน',
          effect: function () {
            return 'ชนะใจตัวเองในศึก 00:00 น. เก็บเงินไว้ตามเป้าหมายต่อไป!';
          }
        }
      ]
    },
    {
      id: 'freelance_rush_gig',
      title: 'รุ่นพี่ทักมา: "น้อง ช่วยทำสไลด์ด่วนหน่อย พี่ให้ค่าขนม"',
      icon: 'tech',
      tag: 'งานนอกเร่งด่วน',
      tone: 'choice',
      description: 'งานด่วนส่งเช้า ใช้เวลาปั่น 3 ชม. แต่ได้ค่าจ้างงามถึง ฿1,800 (ถ้ามีคอมพิวเตอร์จะได้เพิ่มเป็น ฿2,400!)',
      choices: [
        {
          label: 'รับจ๊อบ! คนขยันไม่มีวันอดตาย',
          hint: 'เวลา +3 ชม. • พลังงาน -20% • เงิน +฿1,800 (+฿600 ถ้ามีคอม) • หิว -10',
          effect: function (actor) {
            if (actor.energy < 25) {
              return 'พลังงานเหลือน้อยเกินไป (<25%) เลยต้องจำใจปฏิเสธงานนอกเพื่อรักษาชีวิต';
            }
            var pay = actor.items.indexOf('computer') !== -1 ? 2400 : 1800;
            if (LifeGrind.State && LifeGrind.State.applyEventTimeCost) {
              LifeGrind.State.applyEventTimeCost(actor, 180, 20);
            }
            actor.cash += pay;
            actor.food = clamp(actor.food - 10, 0, 100);
            return 'ปั่นสไลด์ส่งทันเส้นตาย รับทรัพย์เข้ากระเป๋า +฿' + pay.toLocaleString('en-US') + '!';
          }
        },
        {
          label: 'ขอผ่าน เก็บเวลาไว้ทำแผนหลัก',
          hint: 'ไม่เสียเวลา',
          effect: function () {
            return 'ปฏิเสธงานนอกเพื่อโฟกัสเป้าหมายหลักในสัปดาห์นี้';
          }
        }
      ]
    },
    {
      id: 'aunt_samorn_curry',
      title: 'ป้าสมรตักแกงเขียวหวานหม้อใหญ่มาแบ่ง!',
      icon: 'curry',
      tag: 'น้ำใจป้าข้างห้อง',
      tone: 'good',
      description: '"เอ้า ไอ้หนู ทำกับข้าวเยอะเกิน ป้าแบ่งให้ถุงนึง กินให้อิ่ม ๆ จะได้มีแรงจ่ายค่าเช่าป้าตรงเวลา อิอิ"',
      choices: [
        {
          label: 'ขอบคุณครับ/ค่ะป้าสมร!',
          hint: 'หิว +35 • เสบียง +1 • ความสุข +6%',
          effect: function (actor) {
            actor.food = clamp(actor.food + 35, 0, 100);
            actor.foodStock += 1;
            actor.happiness = clamp(actor.happiness + 6, 0, 100);
            return 'ได้กินแกงเขียวหวานฝีมือป้าสมร (+35 หิว, เสบียง +1, ความสุข +6%)';
          }
        }
      ]
    },
    {
      id: 'broken_sandals',
      title: 'รองเท้าแตะขาดกลางตลาดโต้รุ่ง!',
      icon: 'sandal',
      tag: 'เคราะห์ซ้ำกรรมซัด',
      tone: 'bad',
      description: 'เดินอยู่ดี ๆ หูรองเท้าขาดผึงต่อหน้าฝูงชน! ต้องเดินเท้าเปล่าไปซื้อคู่ใหม่แบบเขิน ๆ',
      choices: [
        {
          label: 'ซื้อรองเท้าแตะช้างดาวคู่ใหม่ (-฿180)',
          hint: 'เงิน -฿180 • ใช้เวลา 1 ชม. • ความสุข -4%',
          effect: function (actor) {
            actor.cash = Math.max(0, (actor.cash || 0) - 180);
            if (LifeGrind.State && LifeGrind.State.applyEventTimeCost) {
              LifeGrind.State.applyEventTimeCost(actor, 60, 6);
            }
            actor.happiness = clamp(actor.happiness - 4, 0, 100);
            return 'เสียค่ารองเท้าใหม่ ฿180 และเวลาเดินหาซื้อ 1 ชม. (ความสุข -4%)';
          }
        }
      ]
    }
  ];
})(window);
