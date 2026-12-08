(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});
  var DATA = (LifeGrind.DATA = LifeGrind.DATA || {});

  // 3 ระดับ รวมทั้งหมด 10 ครั้ง (เข้าเรียนครั้งละ 3 ชม. / 180 นาที -> +10% การศึกษา)
  DATA.COURSES = [
    {
      id: 'edu_1',
      level: 1,
      icon: 'book_blue',
      name: 'ปวส. สายสตรีทเร่งรัด',
      shortName: 'ปวส. สายสตรีท',
      sessionsRequired: 3,
      durationMinutes: 180,
      costPerSession: 600,
      educationGain: 10,
      reqCourseId: null,
      gradHappyBonus: 5,
      description: 'ปูพื้นฐานการเอาตัวรอดและทักษะดิจิทัล เรียนครั้งละ 3 ชม. (จ.-ส. 08:00-19:00 น.)'
    },
    {
      id: 'edu_2',
      level: 2,
      icon: 'book_green',
      name: 'ปริญญาตรี สายสร้างตัว',
      shortName: 'ป.ตรี สร้างตัว',
      sessionsRequired: 3,
      durationMinutes: 180,
      costPerSession: 1400,
      educationGain: 10,
      reqCourseId: 'edu_1',
      gradHappyBonus: 8,
      description: 'อัปเกรดสกิลบริหารและเทคโนโลยี ปลดล็อกงานออฟฟิศ & Tech Lead (ครั้งละ 3 ชม.)'
    },
    {
      id: 'edu_3',
      level: 3,
      icon: 'book_red',
      name: 'ปริญญาโท MBA สายปั่น',
      shortName: 'ป.โท MBA',
      sessionsRequired: 4,
      durationMinutes: 180,
      costPerSession: 2400,
      educationGain: 10,
      reqCourseId: 'edu_2',
      gradHappyBonus: 12,
      description: 'วุฒิสูงสุดของสายสร้างตัว ปลดล็อกอาชีพเจ้าของธุรกิจสตาร์ทอัพ (ครั้งละ 3 ชม.)'
    }
  ];

  DATA.COURSES_MAP = {};
  DATA.COURSES.forEach(function (course) {
    DATA.COURSES_MAP[course.id] = course;
  });
})(window);
