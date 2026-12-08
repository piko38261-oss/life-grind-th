(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});

  function computeCelShade(hex) {
    if (typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex)) {
      return '#e2b6cc';
    }
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    // Shift toward rosy-lavender Cel-shading shadow
    var sr = Math.max(0, Math.min(255, Math.round(r * 0.88 + 18)));
    var sg = Math.max(0, Math.min(255, Math.round(g * 0.72 + 10)));
    var sb = Math.max(0, Math.min(255, Math.round(b * 0.80 + 16)));
    return (
      '#' +
      [sr, sg, sb]
        .map(function (n) {
          return (n < 16 ? '0' : '') + n.toString(16);
        })
        .join('')
    );
  }

  var SKIN_COLORS = [
    { id: 'mascot', label: 'ขาวอมม่วงมาสคอต', fill: '#f6eff6', shade: '#e2b6cc' },
    { id: 'fair', label: 'ขาวอมชมพู', fill: '#ffe4dc', shade: '#e3b5c4' },
    { id: 'warm', label: 'ขาวเหลือง', fill: '#f5cfa0', shade: '#d49f84' },
    { id: 'tan', label: 'ผิวสีน้ำผึ้ง', fill: '#d99b6c', shade: '#b5745b' },
    { id: 'deep', label: 'ผิวเข้มคม', fill: '#a96e46', shade: '#824b3a' }
  ];

  var HAIR_STYLES = [
    { id: 'bald', label: 'หัวโล้นทรงถั่ว' },
    { id: 'cap_back', label: 'หมวกแก๊ปฟ้ากลับหลัง' },
    { id: 'messy', label: 'ผมยุ่งสู้ชีวิต' },
    { id: 'bun', label: 'ผมมัดจุกเซอร์' },
    { id: 'bob', label: 'ผมบ๊อบประบ่า' },
    { id: 'undercut', label: 'ทรงรองทรงปาดข้าง' }
  ];

  var HAIR_COLORS = [
    { id: 'black', label: 'ดำสนิท', fill: '#222633', shade: '#13151d' },
    { id: 'brown', label: 'น้ำตาลเข้ม', fill: '#6b3f23', shade: '#4c2b16' },
    { id: 'blonde', label: 'ทองสายฝอ', fill: '#eab308', shade: '#ca8a04' },
    { id: 'red', label: 'แดงสายแฟ', fill: '#c93b2b', shade: '#991b1b' },
    { id: 'blue', label: 'น้ำเงินสตรีท', fill: '#2563eb', shade: '#1d4ed8' }
  ];

  var FACE_STYLES = [
    { id: 'goofy', label: 'ตาโปนฟันเหยิน' },
    { id: 'nerd_glasses', label: 'แว่นกลมเด็กเรียน' },
    { id: 'sunglasses', label: 'แว่นกันแดดสุดกวน' },
    { id: 'bandage', label: 'พลาสเตอร์แปะแก้ม' },
    { id: 'smirk', label: 'คิ้วขมวดยิ้มตึง' }
  ];

  var OUTFIT_STYLES = [
    { id: 'jacket', label: 'แจ็กเก็ตน้ำตาล+เสื้อฟ้า' },
    { id: 'hoodie', label: 'เสื้อฮู้ดน้ำตาลอุ่น' },
    { id: 'hawaiian', label: 'เชิ้ตฮาวายคอรัล' },
    { id: 'mechanic', label: 'เสื้อช็อปช่างกรมท่า' },
    { id: 'office', label: 'เชิ้ตขาวผูกเนกไท' }
  ];

  var BG_COLORS = [
    { id: 'blue', label: 'ฟ้า', bg: '#5cc6f2', pin: '#38bdf8', text: '#1b1b22' },
    { id: 'pink', label: 'ชมพู', bg: '#f46b8e', pin: '#f46b8e', text: '#ffffff' },
    { id: 'gold', label: 'เหลืองทอง', bg: '#ffd24c', pin: '#f59e0b', text: '#1b1b22' },
    { id: 'mint', label: 'เขียวมิ้นต์', bg: '#6ee7b7', pin: '#10b981', text: '#1b1b22' },
    { id: 'purple', label: 'ม่วง', bg: '#c084fc', pin: '#a855f7', text: '#ffffff' },
    { id: 'orange', label: 'ส้ม', bg: '#fb923c', pin: '#f97316', text: '#1b1b22' }
  ];

  var OPTION_LISTS = {
    skinColor: SKIN_COLORS,
    hairStyle: HAIR_STYLES,
    hairColor: HAIR_COLORS,
    faceStyle: FACE_STYLES,
    outfitStyle: OUTFIT_STYLES,
    bgColor: BG_COLORS
  };

  var LEGACY_ALIAS = {
    hairStyle: {
      messy_nerd: 'messy',
      man_bun: 'bun',
      bob_shoulder: 'bob',
      bangs_short: 'bob'
    },
    faceStyle: {
      smile_grind: 'goofy',
      smirk_brows: 'smirk',
      plaster_smile: 'bandage'
    },
    outfitStyle: {
      tee_jacket: 'jacket',
      hawaii: 'hawaiian',
      tech_shop: 'mechanic',
      tie_shirt: 'office'
    }
  };

  function findById(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return list[0];
  }

  function resolveSkin(skinColorId) {
    if (typeof skinColorId === 'string' && /^#[0-9a-fA-F]{6}$/.test(skinColorId)) {
      return {
        id: 'custom',
        label: 'กำหนดเอง',
        fill: skinColorId,
        shade: computeCelShade(skinColorId)
      };
    }
    var found = findById(SKIN_COLORS, skinColorId || 'mascot');
    return {
      id: found.id,
      label: found.label,
      fill: found.fill,
      shade: found.shade || computeCelShade(found.fill)
    };
  }

  function normalizeAppearance(raw) {
    var ap = raw || {};
    var hs = (LEGACY_ALIAS.hairStyle[ap.hairStyle] || ap.hairStyle) || 'bald';
    var fs = (LEGACY_ALIAS.faceStyle[ap.faceStyle] || ap.faceStyle) || 'goofy';
    var os = (LEGACY_ALIAS.outfitStyle[ap.outfitStyle] || ap.outfitStyle) || 'jacket';
    return {
      skinColor: ap.skinColor || 'mascot',
      hairStyle: hs,
      hairColor: ap.hairColor || 'black',
      faceStyle: fs,
      outfitStyle: os,
      bgColor: ap.bgColor || 'blue'
    };
  }

  function getDefaultAppearance() {
    return {
      skinColor: 'mascot',
      hairStyle: 'bald',
      hairColor: 'black',
      faceStyle: 'goofy',
      outfitStyle: 'jacket',
      bgColor: 'blue'
    };
  }

  function getPondAppearance() {
    return {
      skinColor: 'mascot',
      hairStyle: 'cap_back',
      hairColor: 'black',
      faceStyle: 'smirk',
      outfitStyle: 'hawaiian',
      bgColor: 'pink'
    };
  }

  function pickRandom(list) {
    return list[Math.floor(Math.random() * list.length)].id;
  }

  function randomizeAppearance() {
    return {
      skinColor: pickRandom(SKIN_COLORS),
      hairStyle: pickRandom(HAIR_STYLES),
      hairColor: pickRandom(HAIR_COLORS),
      faceStyle: pickRandom(FACE_STYLES),
      outfitStyle: pickRandom(OUTFIT_STYLES),
      bgColor: pickRandom(BG_COLORS)
    };
  }

  function cycleOption(key, currentId, dir) {
    var list = OPTION_LISTS[key];
    if (!list || list.length === 0) return currentId;
    var mappedId =
      LEGACY_ALIAS[key] && LEGACY_ALIAS[key][currentId]
        ? LEGACY_ALIAS[key][currentId]
        : currentId;
    var idx = 0;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === mappedId) {
        idx = i;
        break;
      }
    }
    var nextIdx = (idx + (dir >= 0 ? 1 : -1) + list.length) % list.length;
    return list[nextIdx].id;
  }

  function getOptionLabel(key, id) {
    var list = OPTION_LISTS[key];
    if (!list) return '';
    var mappedId =
      LEGACY_ALIAS[key] && LEGACY_ALIAS[key][id] ? LEGACY_ALIAS[key][id] : id;
    return findById(list, mappedId).label;
  }

  function getBgTheme(bgColorId) {
    return findById(BG_COLORS, bgColorId || 'blue');
  }

  function getOutfitPalette(styleId) {
    if (styleId === 'hoodie') {
      return {
        torso: '#9c6b43',
        shade: '#784e2c',
        sleeve: '#9c6b43',
        pants: '#334155',
        accent: '#f6eedb'
      };
    }
    if (styleId === 'hawaiian') {
      return {
        torso: '#f4728c',
        shade: '#d94d6b',
        sleeve: '#f4728c',
        pants: '#1e3a5f',
        accent: '#fde047'
      };
    }
    if (styleId === 'mechanic') {
      return {
        torso: '#1e3a5f',
        shade: '#152945',
        sleeve: '#1e3a5f',
        pants: '#1f2937',
        accent: '#f6eedb'
      };
    }
    if (styleId === 'office') {
      return {
        torso: '#f8fafc',
        shade: '#dbe4f0',
        sleeve: '#f8fafc',
        pants: '#1f2937',
        accent: '#dc2626'
      };
    }
    // Default: jacket (light brown zip jacket over blue tee)
    return {
      torso: '#c69c6d',
      shade: '#a3784a',
      sleeve: '#c69c6d',
      pants: '#2f4b7c',
      accent: '#4fa8e8'
    };
  }

  // ===== Walk of Life Bean Head + Hair + Modular Goofy Face (in 120x120 local space) =====
  function renderBeanHeadOutlinePaths(hairStyle) {
    // 2-layer sticker outer edge for the cranium/back hair/cap
    var baseHead =
      '<circle cx="33" cy="57" r="5.5" />' +
      '<ellipse cx="62" cy="52" rx="28" ry="27" />';
    if (hairStyle === 'cap_back') {
      return (
        baseHead +
        '<path d="M36 42 C36 20, 88 20, 89 44 Z" />' +
        '<rect x="16" y="37" width="23" height="7.5" rx="3.8" transform="rotate(-8 27 40)" />'
      );
    }
    if (hairStyle === 'bun') {
      return (
        baseHead +
        '<circle cx="52" cy="18" r="10.5" />' +
        '<path d="M34 45 C34 22, 87 22, 89 45 Z" />'
      );
    }
    if (hairStyle === 'messy') {
      return (
        baseHead +
        '<path d="M32 48 L26 35 L36 33 L35 20 L49 26 L58 14 L67 25 L80 19 L81 31 L93 36 L88 48 Z" />'
      );
    }
    if (hairStyle === 'bob') {
      return (
        baseHead +
        '<path d="M31 46 C28 66, 29 82, 41 84 L82 84 C91 80, 93 64, 90 46 C89 21, 33 21, 31 46 Z" />'
      );
    }
    if (hairStyle === 'undercut') {
      return (
        baseHead +
        '<path d="M33 44 C32 21, 56 15, 78 21 C90 25, 92 38, 88 47 Z" />'
      );
    }
    return baseHead;
  }

  function renderBeanBackHair(hairStyle, hair) {
    if (hairStyle === 'bob') {
      return (
        '<path d="M31 46 C28 66, 29 82, 41 84 L82 84 C91 80, 93 64, 90 46 C89 21, 33 21, 31 46 Z" fill="' +
        hair.shade +
        '" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>'
      );
    }
    if (hairStyle === 'bun') {
      return (
        '<circle cx="52" cy="18" r="10.2" fill="' +
        hair.fill +
        '" stroke="#1b1b22" stroke-width="2.4"/>' +
        '<path d="M43 23 H61" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round"/>'
      );
    }
    return '';
  }

  function renderBeanFace(faceStyle) {
    // Signature Walk of Life asymmetric bug-eyes (left eye smaller than right eye, no nose)
    var leftEye =
      '<circle cx="53" cy="50" r="6.8" fill="#ffffff" stroke="#1b1b22" stroke-width="2.4"/>' +
      '<circle cx="55.2" cy="50.6" r="2.7" fill="#1b1b22"/>' +
      '<circle cx="56" cy="49.2" r="0.9" fill="#ffffff"/>';
    var rightEye =
      '<circle cx="74" cy="48.5" r="8.6" fill="#ffffff" stroke="#1b1b22" stroke-width="2.4"/>' +
      '<circle cx="71.6" cy="49.4" r="3.1" fill="#1b1b22"/>' +
      '<circle cx="72.6" cy="47.8" r="1.1" fill="#ffffff"/>';

    // Thick pink-lipped mouth (#e58aa4) open showing row of white teeth
    var goofyMouth =
      '<path d="M51 64 C56 61.5, 74 61.5, 79 64.5 C81.5 70.5, 76 76.5, 65 76.5 C54 76.5, 49.5 70.5, 51 64 Z" fill="#e58aa4" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M54.5 65.8 Q65 64 75.5 66.2 C75.5 72, 71 74, 65 74 C59 74, 54.5 71.5, 54.5 65.8 Z" fill="#3b0d1e" stroke="#1b1b22" stroke-width="1.8"/>' +
      '<path d="M55.8 66.2 Q65 65 74.2 66.4 L73.2 69.5 H56.8 Z" fill="#ffffff" stroke="#1b1b22" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<line x1="61.5" y1="65.8" x2="61.5" y2="69.4" stroke="#1b1b22" stroke-width="1.3"/>' +
      '<line x1="68.5" y1="65.8" x2="68.5" y2="69.4" stroke="#1b1b22" stroke-width="1.3"/>';

    var cockySmirkMouth =
      '<path d="M52 65.5 C58 63.5, 74 61, 80 63.5 C81.5 69, 75 74.5, 64.5 75 C54.5 75.2, 50.5 70.5, 52 65.5 Z" fill="#e58aa4" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M55.5 67 Q66 64.5 76.5 65.5 C76 70, 71 72.2, 65 72.4 C58.5 72.4, 55.5 70.5, 55.5 67 Z" fill="#ffffff" stroke="#1b1b22" stroke-width="1.6"/>' +
      '<line x1="62" y1="66" x2="62" y2="72" stroke="#1b1b22" stroke-width="1.3"/>' +
      '<line x1="69" y1="65.2" x2="69" y2="71.6" stroke="#1b1b22" stroke-width="1.3"/>';

    if (faceStyle === 'nerd_glasses') {
      return (
        leftEye +
        rightEye +
        '<circle cx="53" cy="50" r="9.6" fill="rgba(255,255,255,0.22)" stroke="#1b1b22" stroke-width="3"/>' +
        '<circle cx="74" cy="48.5" r="10.8" fill="rgba(255,255,255,0.22)" stroke="#1b1b22" stroke-width="3"/>' +
        '<line x1="62.2" y1="49" x2="64" y2="49" stroke="#1b1b22" stroke-width="3"/>' +
        goofyMouth
      );
    }

    if (faceStyle === 'sunglasses') {
      return (
        '<g transform="rotate(-4 64 49)">' +
        '<rect x="42" y="41" width="19.5" height="14.5" rx="4.5" fill="#18181b" stroke="#1b1b22" stroke-width="2.6"/>' +
        '<rect x="65" y="40.5" width="21.5" height="15.5" rx="4.5" fill="#18181b" stroke="#1b1b22" stroke-width="2.6"/>' +
        '<line x1="61" y1="45.5" x2="65.5" y2="45.5" stroke="#1b1b22" stroke-width="3.2"/>' +
        '<line x1="36" y1="47" x2="42.5" y2="46" stroke="#1b1b22" stroke-width="2.8" stroke-linecap="round"/>' +
        '<line x1="46" y1="44" x2="53" y2="52" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>' +
        '<line x1="69" y1="43.5" x2="77" y2="52" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>' +
        '</g>' +
        goofyMouth
      );
    }

    if (faceStyle === 'bandage') {
      return (
        leftEye +
        rightEye +
        goofyMouth +
        '<g transform="rotate(-14 44 62)">' +
        '<rect x="35" y="57.5" width="17" height="8" rx="2.6" fill="#fde68a" stroke="#1b1b22" stroke-width="2"/>' +
        '<line x1="40.5" y1="58" x2="40.5" y2="65" stroke="#d97706" stroke-width="1.4"/>' +
        '<line x1="46.5" y1="58" x2="46.5" y2="65" stroke="#d97706" stroke-width="1.4"/>' +
        '</g>'
      );
    }

    if (faceStyle === 'smirk') {
      return (
        '<path d="M46 40 Q53 43.5 59 41.5" fill="none" stroke="#1b1b22" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M68 38.5 Q75 34.5 82 39" fill="none" stroke="#1b1b22" stroke-width="3" stroke-linecap="round"/>' +
        leftEye +
        rightEye +
        cockySmirkMouth
      );
    }

    // Default: goofy
    return leftEye + rightEye + goofyMouth;
  }

  function renderBeanFrontHair(hairStyle, hair) {
    if (hairStyle === 'cap_back') {
      // Backwards blue baseball cap with front strap cutout & rear visor
      return (
        '<rect x="16" y="37" width="23" height="7.5" rx="3.8" transform="rotate(-8 27 40)" fill="#0284c7" stroke="#1b1b22" stroke-width="2.4"/>' +
        '<path d="M36 42 C36 19, 88 19, 89 43 C77 38, 48 38, 36 42 Z" fill="#38bdf8" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M58 40 C58 31, 74 31, 74 40 Z" fill="#f6eff6" stroke="#1b1b22" stroke-width="2.2"/>' +
        '<rect x="57" y="36.5" width="18" height="4.2" rx="2" fill="#0284c7" stroke="#1b1b22" stroke-width="2"/>' +
        '<path d="M45 26 Q62 21 79 26" fill="none" stroke="#bae6fd" stroke-width="2.2" stroke-linecap="round"/>'
      );
    }
    if (hairStyle === 'messy') {
      return (
        '<path d="M33 46 L26 35 L36 33 L35 20 L49 26 L58 14 L67 25 L80 19 L81 31 L93 36 L88 45 C80 35, 70 36, 65 41 C60 32, 52 33, 46 42 C41 36, 36 38, 33 46 Z" fill="' +
        hair.fill +
        '" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>'
      );
    }
    if (hairStyle === 'bun') {
      return (
        '<path d="M34 45 C34 22, 87 22, 89 45 C80 36, 69 34, 59 36 C49 33, 40 37, 34 45 Z" fill="' +
        hair.fill +
        '" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M44 27 Q62 23 78 28" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.4"/>'
      );
    }
    if (hairStyle === 'bob') {
      return (
        '<path d="M32 47 C32 22, 47 18, 62 18 C77 18, 90 24, 90 47 C83 36, 71 34, 59 37 C47 34, 38 38, 32 47 Z" fill="' +
        hair.fill +
        '" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>'
      );
    }
    if (hairStyle === 'undercut') {
      return (
        '<path d="M33 44 C32 22, 56 15, 78 21 C90 25, 92 37, 88 46 C81 35, 69 33, 56 36 C44 38, 38 37, 33 44 Z" fill="' +
        hair.fill +
        '" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M46 25 Q63 20 79 27" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.45"/>'
      );
    }
    // bald: subtle cel dome shine
    return '<path d="M51 30 Q62 25 74 30" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity="0.7"/>';
  }

  function renderBeanHeadGroup(ap, skin, hair) {
    return (
      '<g class="bean-head-group">' +
      renderBeanBackHair(ap.hairStyle, hair) +
      // Left ear & Right ear peeking slightly in 3/4 view
      '<circle cx="33" cy="57" r="5.5" fill="' +
      skin.shade +
      '" stroke="#1b1b22" stroke-width="2.4"/>' +
      '<circle cx="88" cy="55" r="5.2" fill="' +
      skin.fill +
      '" stroke="#1b1b22" stroke-width="2.4"/>' +
      // Main bean cranium seamlessly connecting down into neck/jaw
      '<ellipse cx="62" cy="52" rx="28" ry="27" fill="' +
      skin.fill +
      '" stroke="#1b1b22" stroke-width="2.4"/>' +
      // Signature bottom-left rosy-lavender Cel-shading curve
      '<path d="M36 53 C36 69, 50 78, 66 78 C77 78, 84 73, 87 67 C78 73, 56 73, 44 63 C39 59, 37 55, 36 53 Z" fill="' +
      skin.shade +
      '"/>' +
      renderBeanFace(ap.faceStyle) +
      renderBeanFrontHair(ap.hairStyle, hair) +
      '</g>'
    );
  }

  // ===== 3/4 Bust Portrait SVG (Lobby + Bottom-Left HUD + Topbar + Game Over) =====
  function renderBustOutfit(styleId) {
    var p = getOutfitPalette(styleId);
    if (styleId === 'hoodie') {
      return (
        '<path d="M25 120 C25 90, 41 78, 61 78 C81 78, 96 90, 96 120 Z" fill="' +
        p.torso +
        '" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M36 86 Q61 98 84 85 C81 78, 41 78, 36 86 Z" fill="' +
        p.shade +
        '" stroke="#1b1b22" stroke-width="2.2"/>' +
        '<line x1="53" y1="92" x2="52" y2="112" stroke="#f6eedb" stroke-width="2.5" stroke-linecap="round"/>' +
        '<line x1="71" y1="92" x2="72" y2="112" stroke="#f6eedb" stroke-width="2.5" stroke-linecap="round"/>'
      );
    }
    if (styleId === 'hawaiian') {
      return (
        '<path d="M26 120 C26 90, 42 79, 61 79 C80 79, 95 90, 95 120 Z" fill="' +
        p.torso +
        '" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M26 120 C26 96, 35 84, 46 81 L44 120 Z" fill="' +
        p.shade +
        '" opacity="0.65"/>' +
        '<polygon points="48,79 62,99 42,96" fill="#fde047" stroke="#1b1b22" stroke-width="2.1" stroke-linejoin="round"/>' +
        '<polygon points="74,79 62,99 81,95" fill="#fde047" stroke="#1b1b22" stroke-width="2.1" stroke-linejoin="round"/>' +
        '<path d="M35 106 Q42 100 48 107 Q42 112 35 106 Z" fill="#fef08a" stroke="#1b1b22" stroke-width="1.6"/>' +
        '<path d="M75 108 Q83 102 88 109 Q81 114 75 108 Z" fill="#86efac" stroke="#1b1b22" stroke-width="1.6"/>' +
        '<line x1="62" y1="99" x2="62" y2="120" stroke="#1b1b22" stroke-width="2.2"/>'
      );
    }
    if (styleId === 'mechanic') {
      return (
        '<path d="M26 120 C26 90, 42 79, 61 79 C80 79, 95 90, 95 120 Z" fill="' +
        p.torso +
        '" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<polygon points="48,79 62,92 75,79" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.1"/>' +
        '<rect x="69" y="96" width="16" height="12" rx="2" fill="#2563eb" stroke="#1b1b22" stroke-width="2"/>' +
        '<line x1="74" y1="93" x2="74" y2="99" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round"/>' +
        '<line x1="62" y1="92" x2="62" y2="120" stroke="#1b1b22" stroke-width="2.2"/>'
      );
    }
    if (styleId === 'office') {
      return (
        '<path d="M26 120 C26 90, 42 79, 61 79 C80 79, 95 90, 95 120 Z" fill="' +
        p.torso +
        '" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<polygon points="48,79 62,95 51,97" fill="#e2e8f0" stroke="#1b1b22" stroke-width="2"/>' +
        '<polygon points="75,79 62,95 73,97" fill="#e2e8f0" stroke="#1b1b22" stroke-width="2"/>' +
        '<polygon points="58,92 66,92 68,118 62,120 56,118" fill="#dc2626" stroke="#1b1b22" stroke-width="2.1" stroke-linejoin="round"/>'
      );
    }
    // Default: jacket (light brown open jacket over bright blue tee)
    return (
      '<path d="M25 120 C25 90, 42 79, 61 79 C80 79, 96 90, 96 120 Z" fill="' +
      p.torso +
      '" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M25 120 C25 97, 33 85, 44 82 L44 120 Z" fill="' +
      p.shade +
      '"/>' +
      '<path d="M51 79 L54 120 H71 L74 79 Z" fill="' +
      p.accent +
      '" stroke="#1b1b22" stroke-width="2.3" stroke-linejoin="round"/>' +
      '<polygon points="48,80 54,97 41,94" fill="' +
      p.shade +
      '" stroke="#1b1b22" stroke-width="2.1" stroke-linejoin="round"/>' +
      '<polygon points="76,80 71,97 83,94" fill="' +
      p.shade +
      '" stroke="#1b1b22" stroke-width="2.1" stroke-linejoin="round"/>'
    );
  }

  function renderCustomAvatarSVG(appearance, size) {
    var ap = normalizeAppearance(appearance);
    var px = Number(size) || 64;
    var skin = resolveSkin(ap.skinColor);
    var hair = findById(HAIR_COLORS, ap.hairColor);
    var bg = getBgTheme(ap.bgColor);

    return (
      '<svg class="custom-avatar-svg" width="' +
      px +
      '" height="' +
      px +
      '" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect width="120" height="120" fill="' +
      bg.bg +
      '"/>' +
      '<circle cx="60" cy="62" r="46" fill="rgba(255,255,255,0.22)"/>' +
      '<circle cx="19" cy="21" r="3" fill="#ffffff" opacity="0.6"/>' +
      '<circle cx="100" cy="23" r="3.5" fill="#ffffff" opacity="0.6"/>' +
      '<g class="sticker-back" fill="#1b1b22" stroke="#1b1b22" stroke-width="7.5" stroke-linejoin="round" stroke-linecap="round">' +
      '<path d="M25 120 C25 90, 41 78, 61 78 C81 78, 96 90, 96 120 Z" />' +
      renderBeanHeadOutlinePaths(ap.hairStyle) +
      '</g>' +
      renderBustOutfit(ap.outfitStyle) +
      renderBeanHeadGroup(ap, skin, hair) +
      '</svg>'
    );
  }

  // ===== Full-Body Bean Torso (3/4 view) =====
  function renderBeanFullTorso(styleId, cx, topY) {
    var p = getOutfitPalette(styleId);
    var w = 34;
    var h = 38;
    var x = cx - w / 2;
    var y = topY;

    var inner =
      '<rect x="' +
      x +
      '" y="' +
      y +
      '" width="' +
      w +
      '" height="' +
      h +
      '" rx="12" fill="' +
      p.torso +
      '" stroke="#1b1b22" stroke-width="2.4"/>' +
      '<path d="M' +
      (x + 2) +
      ' ' +
      (y + 8) +
      ' V' +
      (y + h - 8) +
      ' C' +
      (x + 2) +
      ' ' +
      (y + h - 2) +
      ', ' +
      (x + 12) +
      ' ' +
      (y + h - 2) +
      ', ' +
      (x + 12) +
      ' ' +
      (y + h - 2) +
      ' V' +
      (y + 4) +
      ' C' +
      (x + 5) +
      ' ' +
      (y + 4) +
      ', ' +
      (x + 2) +
      ' ' +
      (y + 6) +
      ', ' +
      (x + 2) +
      ' ' +
      (y + 8) +
      ' Z" fill="' +
      p.shade +
      '" opacity="0.65"/>';

    if (styleId === 'hawaiian') {
      inner +=
        '<polygon points="' +
        (cx - 4) +
        ',' +
        y +
        ' ' +
        (cx + 4) +
        ',' +
        (y + 12) +
        ' ' +
        (cx - 10) +
        ',' +
        (y + 11) +
        '" fill="#fde047" stroke="#1b1b22" stroke-width="1.9"/>' +
        '<polygon points="' +
        (cx + 12) +
        ',' +
        y +
        ' ' +
        (cx + 4) +
        ',' +
        (y + 12) +
        ' ' +
        (cx + 16) +
        ',' +
        (y + 10) +
        '" fill="#fde047" stroke="#1b1b22" stroke-width="1.9"/>' +
        '<circle cx="' +
        (cx - 6) +
        '" cy="' +
        (y + 24) +
        '" r="3.4" fill="#fef08a" stroke="#1b1b22" stroke-width="1.5"/>' +
        '<circle cx="' +
        (cx + 9) +
        '" cy="' +
        (y + 21) +
        '" r="3.2" fill="#86efac" stroke="#1b1b22" stroke-width="1.5"/>';
    } else if (styleId === 'hoodie') {
      inner +=
        '<path d="M' +
        (cx - 8) +
        ' ' +
        (y + 3) +
        ' Q' +
        (cx + 2) +
        ' ' +
        (y + 12) +
        ' ' +
        (cx + 11) +
        ' ' +
        (y + 3) +
        '" fill="none" stroke="#1b1b22" stroke-width="2.1"/>' +
        '<line x1="' +
        (cx - 2) +
        '" y1="' +
        (y + 9) +
        '" x2="' +
        (cx - 3) +
        '" y2="' +
        (y + 21) +
        '" stroke="#f6eedb" stroke-width="2.1" stroke-linecap="round"/>' +
        '<line x1="' +
        (cx + 6) +
        '" y1="' +
        (y + 9) +
        '" x2="' +
        (cx + 7) +
        '" y2="' +
        (y + 21) +
        '" stroke="#f6eedb" stroke-width="2.1" stroke-linecap="round"/>';
    } else if (styleId === 'mechanic') {
      inner +=
        '<rect x="' +
        (cx + 3) +
        '" y="' +
        (y + 11) +
        '" width="10" height="9" rx="1.8" fill="#2563eb" stroke="#1b1b22" stroke-width="1.8"/>' +
        '<line x1="' +
        (cx + 6) +
        '" y1="' +
        (y + 8) +
        '" x2="' +
        (cx + 6) +
        '" y2="' +
        (y + 12) +
        '" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round"/>';
    } else if (styleId === 'office') {
      inner +=
        '<polygon points="' +
        (cx + 1) +
        ',' +
        (y + 5) +
        ' ' +
        (cx + 7) +
        ',' +
        (y + 5) +
        ' ' +
        (cx + 8) +
        ',' +
        (y + 29) +
        ' ' +
        (cx + 4) +
        ',' +
        (y + 33) +
        ' ' +
        cx +
        ',' +
        (y + 29) +
        '" fill="#dc2626" stroke="#1b1b22" stroke-width="1.8" stroke-linejoin="round"/>';
    } else {
      // jacket: blue tee center strip
      inner +=
        '<rect x="' +
        (cx - 4) +
        '" y="' +
        (y + 1) +
        '" width="14" height="' +
        (h - 2) +
        '" rx="3" fill="' +
        p.accent +
        '" stroke="#1b1b22" stroke-width="2"/>';
    }

    return inner;
  }

  function renderFullBodyCharacterSVG(appearance, hasMotorbike, isMoving) {
    var ap = normalizeAppearance(appearance);
    var skin = resolveSkin(ap.skinColor);
    var hair = findById(HAIR_COLORS, ap.hairColor);
    var outfit = getOutfitPalette(ap.outfitStyle);
    var moveCls = isMoving ? ' is-moving' : '';

    var headInFull = function (tx, ty, scale) {
      return (
        '<g class="char-head-group">' +
        '<g transform="translate(' +
        tx +
        ', ' +
        ty +
        ') scale(' +
        scale +
        ')">' +
        '<g class="sticker-back" fill="#1b1b22" stroke="#1b1b22" stroke-width="7.5" stroke-linejoin="round" stroke-linecap="round">' +
        renderBeanHeadOutlinePaths(ap.hairStyle) +
        '</g>' +
        renderBeanHeadGroup(ap, skin, hair) +
        '</g>' +
        '</g>'
      );
    };

    var speedLines =
      '<g class="char-speed-lines">' +
      '<line x1="6" y1="68" x2="24" y2="68" stroke="#f6eedb" stroke-width="5.5" stroke-linecap="round"/>' +
      '<line x1="6" y1="68" x2="24" y2="68" stroke="#1b1b22" stroke-width="2.6" stroke-linecap="round"/>' +
      '<line x1="2" y1="88" x2="20" y2="88" stroke="#f6eedb" stroke-width="5" stroke-linecap="round"/>' +
      '<line x1="2" y1="88" x2="20" y2="88" stroke="#1b1b22" stroke-width="2.4" stroke-linecap="round"/>' +
      '<line x1="8" y1="108" x2="25" y2="108" stroke="#f6eedb" stroke-width="5" stroke-linecap="round"/>' +
      '<line x1="8" y1="108" x2="25" y2="108" stroke="#1b1b22" stroke-width="2.4" stroke-linecap="round"/>' +
      '</g>';

    if (hasMotorbike) {
      return (
        '<svg class="fullbody-char-svg is-motorbike' +
        moveCls +
        '" viewBox="0 0 156 164" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<ellipse class="char-shadow" cx="78" cy="152" rx="50" ry="7.5" fill="rgba(14,18,28,0.42)"/>' +
        speedLines +
        '<g class="char-body-wrap">' +
        // Exhaust smoke puffs attached behind muffler
        '<g class="moto-exhaust-group">' +
        '<circle class="moto-exhaust-puff puff-1" cx="12" cy="127" r="6" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.4"/>' +
        '<circle class="moto-exhaust-puff puff-2" cx="3" cy="119" r="4.5" fill="#e2e8f0" stroke="#1b1b22" stroke-width="2.2"/>' +
        '</g>' +
        // Outer sticker silhouette for scooter + rider torso
        '<g class="sticker-back" fill="#1b1b22" stroke="#1b1b22" stroke-width="7.5" stroke-linejoin="round" stroke-linecap="round">' +
        '<rect x="17" y="128" width="24" height="8" rx="4" />' +
        '<circle cx="42" cy="134" r="16" />' +
        '<circle cx="114" cy="134" r="16" />' +
        '<path d="M29 116 C32 100, 60 100, 74 109 L90 109 L101 80 L116 80 L122 124 L98 128 L33 128 Z" />' +
        '<path d="M107 62 L117 77" />' +
        '<rect x="44" y="69" width="34" height="38" rx="12" />' +
        '</g>' +
        // Muffler
        '<rect x="17" y="128" width="24" height="8" rx="4" fill="#94a3b8" stroke="#1b1b22" stroke-width="2.4"/>' +
        // Back Wheel
        '<g class="moto-wheel-b">' +
        '<circle cx="42" cy="134" r="16" fill="#27272a" stroke="#1b1b22" stroke-width="2.4"/>' +
        '<circle cx="42" cy="134" r="8" fill="#e2e8f0" stroke="#1b1b22" stroke-width="2.2"/>' +
        '<line x1="42" y1="126" x2="42" y2="142" stroke="#1b1b22" stroke-width="2"/>' +
        '<line x1="34" y1="134" x2="50" y2="134" stroke="#1b1b22" stroke-width="2"/>' +
        '</g>' +
        // Front Wheel
        '<g class="moto-wheel-f">' +
        '<circle cx="114" cy="134" r="16" fill="#27272a" stroke="#1b1b22" stroke-width="2.4"/>' +
        '<circle cx="114" cy="134" r="8" fill="#e2e8f0" stroke="#1b1b22" stroke-width="2.2"/>' +
        '<line x1="114" y1="126" x2="114" y2="142" stroke="#1b1b22" stroke-width="2"/>' +
        '<line x1="106" y1="134" x2="122" y2="134" stroke="#1b1b22" stroke-width="2"/>' +
        '</g>' +
        // Blue Comic Scooter Body + Windshield + Headlight
        '<path d="M29 116 C32 100, 60 100, 74 109 L90 109 L101 80 L116 80 L122 124 L98 128 L33 128 Z" fill="#38bdf8" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M33 120 L120 120 L118 126 L35 126 Z" fill="#0284c7" opacity="0.75"/>' +
        '<path d="M37 101 C48 95, 65 97, 73 106 L41 108 Z" fill="#27272a" stroke="#1b1b22" stroke-width="2.2"/>' +
        '<path d="M107 62 L117 77 L111 79 L102 66 Z" fill="#bae6fd" stroke="#1b1b22" stroke-width="2.2" stroke-linejoin="round" opacity="0.88"/>' +
        '<ellipse cx="119" cy="87" rx="5.2" ry="6.2" fill="#fde047" stroke="#1b1b22" stroke-width="2.2"/>' +
        '<path d="M96 78 L106 71 L114 73" fill="none" stroke="#1b1b22" stroke-width="3.2" stroke-linecap="round"/>' +
        // Rider Back Arm (bent rubber-hose)
        '<g class="char-arm-back">' +
        '<path d="M62 79 Q80 83 97 75" fill="none" stroke="#1b1b22" stroke-width="15" stroke-linecap="round"/>' +
        '<path d="M62 79 Q80 83 97 75" fill="none" stroke="' +
        outfit.shade +
        '" stroke-width="9.5" stroke-linecap="round"/>' +
        '</g>' +
        // Torso
        renderBeanFullTorso(ap.outfitStyle, 61, 69) +
        // Rider Front Leg + Oversized Sneaker
        '<g class="char-leg-front">' +
        '<path d="M63 102 Q72 114 66 126" fill="none" stroke="#1b1b22" stroke-width="17" stroke-linecap="round"/>' +
        '<path d="M63 102 Q72 114 66 126" fill="none" stroke="' +
        outfit.pants +
        '" stroke-width="11.2" stroke-linecap="round"/>' +
        '<path d="M57 121 H81 C85 121, 86 130, 81 132 H58 C55 132, 55 121, 57 121 Z" fill="#ef4444" stroke="#1b1b22" stroke-width="2.4"/>' +
        '<line x1="59" y1="129" x2="80" y2="129" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>' +
        '</g>' +
        // Rider Front Arm + Clenched Bean Fist on Handlebar
        '<g class="char-arm-front">' +
        '<path d="M62 81 Q81 86 101 75" fill="none" stroke="#1b1b22" stroke-width="15" stroke-linecap="round"/>' +
        '<path d="M62 81 Q81 86 101 75" fill="none" stroke="' +
        outfit.sleeve +
        '" stroke-width="9.5" stroke-linecap="round"/>' +
        '<circle cx="102" cy="75" r="6" fill="' +
        skin.fill +
        '" stroke="#1b1b22" stroke-width="2.3"/>' +
        '<path d="M99 76 Q102 79 105 76" fill="none" stroke="#1b1b22" stroke-width="1.6" stroke-linecap="round"/>' +
        '</g>' +
        headInFull(14, 0, 0.82) +
        '</g>' +
        '</svg>'
      );
    }

    return (
      '<svg class="fullbody-char-svg' +
      moveCls +
      '" viewBox="0 0 128 164" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      // Ground shadow lives OUTSIDE char-body-wrap so it stays planted on the asphalt
      '<ellipse class="char-shadow" cx="64" cy="153" rx="26" ry="6.8" fill="rgba(14,18,28,0.44)"/>' +
      speedLines +
      '<g class="char-body-wrap">' +
      // Back Arm (bent-elbow rubber-hose arm + clenched fist)
      '<g class="char-arm-back">' +
      '<path d="M44 82 Q33 95 39 108" fill="none" stroke="#1b1b22" stroke-width="16.5" stroke-linecap="round"/>' +
      '<circle cx="39" cy="109" r="6.2" fill="#1b1b22" stroke="#1b1b22" stroke-width="6.5"/>' +
      '<path d="M44 82 Q33 95 39 108" fill="none" stroke="' +
      outfit.shade +
      '" stroke-width="10.8" stroke-linecap="round"/>' +
      '<circle cx="39" cy="109" r="6.2" fill="' +
      skin.shade +
      '" stroke="#1b1b22" stroke-width="2.3"/>' +
      '<path d="M36 109.5 Q39.5 112.5 42.5 109.5" fill="none" stroke="#1b1b22" stroke-width="1.5" stroke-linecap="round"/>' +
      '</g>' +
      // Back Leg (bent knee rubber-hose + oversized white-soled comic sneaker)
      '<g class="char-leg-back">' +
      '<path d="M54 110 Q48 124 53 136" fill="none" stroke="#1b1b22" stroke-width="18.5" stroke-linecap="round"/>' +
      '<path d="M43 134 H68 C72 134, 73 144, 68 146 H44 C41 146, 41 134, 43 134 Z" fill="#1b1b22" stroke="#1b1b22" stroke-width="6.5"/>' +
      '<path d="M54 110 Q48 124 53 136" fill="none" stroke="' +
      outfit.pants +
      '" stroke-width="12.5" stroke-linecap="round"/>' +
      '<path d="M43 134 H68 C72 134, 73 144, 68 146 H44 C41 146, 41 134, 43 134 Z" fill="#ef4444" stroke="#1b1b22" stroke-width="2.4"/>' +
      '<path d="M59 135 Q65 135 67 140" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="45" y1="143" x2="67" y2="143" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>' +
      '</g>' +
      // Front Leg (bent knee rubber-hose + oversized white-soled comic sneaker)
      '<g class="char-leg-front">' +
      '<path d="M71 110 Q77 124 72 136" fill="none" stroke="#1b1b22" stroke-width="18.5" stroke-linecap="round"/>' +
      '<path d="M62 134 H87 C91 134, 92 144, 87 146 H63 C60 146, 60 134, 62 134 Z" fill="#1b1b22" stroke="#1b1b22" stroke-width="6.5"/>' +
      '<path d="M71 110 Q77 124 72 136" fill="none" stroke="' +
      outfit.pants +
      '" stroke-width="12.5" stroke-linecap="round"/>' +
      '<path d="M62 134 H87 C91 134, 92 144, 87 146 H63 C60 146, 60 134, 62 134 Z" fill="#38bdf8" stroke="#1b1b22" stroke-width="2.4"/>' +
      '<path d="M78 135 Q84 135 86 140" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>' +
      '<line x1="64" y1="143" x2="86" y2="143" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>' +
      '</g>' +
      // Torso Outer Sticker Border + Fill
      '<rect x="46" y="75" width="34" height="38" rx="12" fill="#1b1b22" stroke="#1b1b22" stroke-width="7.5"/>' +
      renderBeanFullTorso(ap.outfitStyle, 63, 75) +
      // Front Arm (bent-elbow rubber-hose arm + clenched fist)
      '<g class="char-arm-front">' +
      '<path d="M82 82 Q93 95 87 108" fill="none" stroke="#1b1b22" stroke-width="16.5" stroke-linecap="round"/>' +
      '<circle cx="87" cy="109" r="6.2" fill="#1b1b22" stroke="#1b1b22" stroke-width="6.5"/>' +
      '<path d="M82 82 Q93 95 87 108" fill="none" stroke="' +
      outfit.sleeve +
      '" stroke-width="10.8" stroke-linecap="round"/>' +
      '<circle cx="87" cy="109" r="6.2" fill="' +
      skin.fill +
      '" stroke="#1b1b22" stroke-width="2.3"/>' +
      '<path d="M84 109.5 Q87.5 112.5 90.5 109.5" fill="none" stroke="#1b1b22" stroke-width="1.5" stroke-linecap="round"/>' +
      '<path d="M82.5 109 C82.5 113, 87 114.5, 90.5 113 C88.5 114, 84.5 114, 82.5 109 Z" fill="' +
      skin.shade +
      '"/>' +
      '</g>' +
      // 3/4 Bean Head seamlessly joined to torso
      headInFull(11, 2, 0.86) +
      '</g>' +
      '</svg>'
    );
  }

  LifeGrind.Avatar = {
    OPTIONS: OPTION_LISTS,
    computeCelShade: computeCelShade,
    getDefaultAppearance: getDefaultAppearance,
    getPondAppearance: getPondAppearance,
    randomizeAppearance: randomizeAppearance,
    cycleOption: cycleOption,
    getOptionLabel: getOptionLabel,
    getBgTheme: getBgTheme,
    renderCustomAvatarSVG: renderCustomAvatarSVG,
    renderFullBodyCharacterSVG: renderFullBodyCharacterSVG
  };
  global.renderCustomAvatarSVG = renderCustomAvatarSVG;
  global.renderFullBodyCharacterSVG = renderFullBodyCharacterSVG;
})(typeof window !== 'undefined' ? window : globalThis);
