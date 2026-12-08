(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});
  var DATA = (LifeGrind.DATA = LifeGrind.DATA || {});

  // อาชีพประจำ & พาร์ทไทม์: ใช้เวลาเป็นนาทีจริง (240 = 4 ชม., 480 = 8 ชม.)
  DATA.JOBS = [
    {
      id: 'server',
      level: 1,
      jobType: 'parttime',
      title: 'เด็กเสิร์ฟหมูกระทะ (พาร์ทไทม์)',
      icon: 'waiter',
      durationMinutes: 240,
      pay: 700,
      motoBonus: 0,
      foodCost: 12,
      happyCost: 4,
      careerGain: 6,
      careerCap: 20,
      reqCourseId: null,
      reqItems: [],
      computerBonus: 0,
      workLocations: ['jobcenter', 'mookata'],
      description: 'งานพาร์ทไทม์ 4 ชม. ทำได้ 06:00-02:00 น. ทุกวัน (หรือเข้ากะร้านหมูกระทะ 16:30-23:30)'
    },
    {
      id: 'rider',
      level: 1,
      jobType: 'parttime',
      title: 'ไรเดอร์ส่งอาหาร (พาร์ทไทม์)',
      icon: 'motorcycle',
      durationMinutes: 240,
      pay: 650,
      motoBonus: 300,
      foodCost: 12,
      happyCost: 4,
      careerGain: 5,
      careerCap: 25,
      reqCourseId: null,
      reqItems: [],
      computerBonus: 0,
      workLocations: ['jobcenter'],
      description: 'วิ่งงานอิสระ 4 ชม. ทำได้ทุกวัน 06:00-02:00 น. (มีมอเตอร์ไซค์รับโบนัสเพิ่ม +฿300!)'
    },
    {
      id: 'admin',
      level: 2,
      jobType: 'fulltime',
      title: 'แอดมินตอบแชต & แพ็กของ',
      icon: 'admin',
      durationMinutes: 480,
      pay: 1800,
      motoBonus: 0,
      foodCost: 15,
      happyCost: 5,
      careerGain: 7,
      careerCap: 40,
      reqCourseId: 'edu_1',
      reqItems: ['phone'],
      computerBonus: 0,
      workLocations: ['jobcenter'],
      description: 'งานประจำ จ.-ศ. 08:30-17:00 น. (หลัง 09:15 โดนหักสาย 20%!) ต้องมี ปวส. + มือถือใหม่'
    },
    {
      id: 'office',
      level: 3,
      jobType: 'fulltime',
      title: 'พนักงานออฟฟิศสายปั่น',
      icon: 'office',
      durationMinutes: 480,
      pay: 2800,
      motoBonus: 0,
      foodCost: 15,
      happyCost: 5,
      careerGain: 7,
      careerCap: 60,
      reqCourseId: 'edu_2',
      reqItems: ['suit'],
      computerBonus: 400,
      workLocations: ['jobcenter'],
      description: 'งานประจำ จ.-ศ. 08:30-17:00 น. (หลัง 09:15 โดนหักสาย 20%!) ต้องจบ ป.ตรี + ชุดสูท'
    },
    {
      id: 'lead',
      level: 4,
      jobType: 'fulltime',
      title: 'หัวหน้าทีมดิจิทัล (Tech Lead)',
      icon: 'tech',
      durationMinutes: 480,
      pay: 4200,
      motoBonus: 0,
      foodCost: 15,
      happyCost: 5,
      careerGain: 7,
      careerCap: 80,
      reqCourseId: 'edu_2',
      reqItems: ['suit', 'computer'],
      computerBonus: 500,
      workLocations: ['jobcenter'],
      description: 'งานประจำ จ.-ศ. 08:30-17:00 น. (หลัง 09:15 โดนหักสาย 20%!) ต้องจบ ป.ตรี + สูท + คอมฯ'
    },
    {
      id: 'founder',
      level: 5,
      jobType: 'fulltime',
      title: 'เจ้าของธุรกิจสตาร์ทอัพ',
      icon: 'crown',
      durationMinutes: 480,
      pay: 6500,
      motoBonus: 0,
      foodCost: 15,
      happyCost: 4,
      careerGain: 8,
      careerCap: 100,
      reqCourseId: 'edu_3',
      reqItems: ['suit', 'computer'],
      computerBonus: 500,
      workLocations: ['jobcenter'],
      description: 'งานบริหาร จ.-ศ. 08:30-17:00 น. (หลัง 09:15 โดนหักสาย 20%!) ต้องจบ ป.โท MBA + สูท + คอมฯ'
    }
  ];

  DATA.JOBS_MAP = {};
  DATA.JOBS.forEach(function (job) {
    DATA.JOBS_MAP[job.id] = job;
  });
})(window);
