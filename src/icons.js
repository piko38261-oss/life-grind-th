(function (global) {
  'use strict';

  var LifeGrind = (global.LifeGrind = global.LifeGrind || {});

  // Hand-drawn comic SVG definitions on a 48x48 artboard
  // All shapes share thick ink outlines (#1b1b22), cel shading, and white specular highlights
  var ICONS = {
    // ===== ธนาคาร & หวย =====
    deposit_1k:
      '<rect x="6" y="18" width="36" height="20" rx="4" fill="#4eb85c" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="6" y="13" width="36" height="20" rx="4" fill="#8ce08a" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="11" y="17" width="26" height="12" rx="2" fill="#d3f9d8" stroke="#1b1b22" stroke-width="2"/>' +
      '<circle cx="24" cy="23" r="4.5" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M10 16 H20" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>',

    deposit_5k:
      '<path d="M18 12 L15 7 H33 L30 12 Z" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M17 13 C8 19, 7 35, 13 40 H35 C41 35, 40 19, 31 13 Z" fill="#e6a832" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M15 21 C13 26, 13 33, 16 36" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" fill="none"/>' +
      '<rect x="17" y="11" width="14" height="4" rx="2" fill="#ef4444" stroke="#1b1b22" stroke-width="2"/>' +
      '<text x="24" y="33" font-size="15" font-weight="900" text-anchor="middle" fill="#1b1b22">฿</text>',

    atm:
      '<rect x="9" y="6" width="30" height="36" rx="5" fill="#5cc6f2" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="14" y="11" width="20" height="12" rx="2.5" fill="#d0ebff" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M16 14 H24" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>' +
      '<rect x="14" y="27" width="12" height="9" rx="2" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<rect x="29" y="27" width="6" height="3" rx="1" fill="#1b1b22"/>' +
      '<rect x="28" y="33" width="7" height="5" rx="1" fill="#8ce08a" stroke="#1b1b22" stroke-width="1.8"/>',

    lottery:
      '<path d="M6 15 H42 V21 A3 3 0 0 0 42 27 V33 H6 V27 A3 3 0 0 0 6 21 Z" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<line x1="16" y1="15" x2="16" y2="33" stroke="#1b1b22" stroke-width="2" stroke-dasharray="3 3"/>' +
      '<path d="M29 19 L31 23 L35.5 23.5 L32 26.5 L33 31 L29 28.5 L25 31 L26 26.5 L22.5 23.5 L27 23 Z" fill="#f46b8e" stroke="#1b1b22" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M9 18 H13" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>',

    interest:
      '<circle cx="20" cy="28" r="11" fill="#f59e0b" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="29" cy="19" r="11" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M22 14 A8 8 0 0 1 32 12" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>' +
      '<path d="M26 23 L30 17 L34 19 L37 14" stroke="#16a34a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',

    bank:
      '<polygon points="24,6 6,16 42,16" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="9" y="16" width="30" height="4" fill="#f59e0b" stroke="#1b1b22" stroke-width="2"/>' +
      '<rect x="11" y="20" width="5" height="16" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.2"/>' +
      '<rect x="21.5" y="20" width="5" height="16" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.2"/>' +
      '<rect x="32" y="20" width="5" height="16" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.2"/>' +
      '<rect x="6" y="36" width="36" height="6" rx="2" fill="#d99b26" stroke="#1b1b22" stroke-width="2.5"/>',

    // ===== หมูกระทะ & ตลาดโต้รุ่ง =====
    mookata:
      '<path d="M16 12 C14 9, 18 7, 16 4 M24 11 C22 8, 26 6, 24 3 M32 12 C30 9, 34 7, 32 4" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" fill="none"/>' +
      '<path d="M8 29 C8 20, 40 20, 40 29 Z" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<ellipse cx="24" cy="29" rx="18" ry="6" fill="#f59e0b" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M12 31 L14 40 H34 L36 31" fill="#c94a1f" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<ellipse cx="21" cy="23" rx="4" ry="2.2" fill="#f46b8e" stroke="#1b1b22" stroke-width="1.6"/>' +
      '<ellipse cx="28" cy="25" rx="3.5" ry="2" fill="#fb923c" stroke="#1b1b22" stroke-width="1.6"/>',

    shrimp:
      '<path d="M35 16 C39 22, 36 34, 24 36 C16 37, 11 32, 11 26 C11 21, 16 18, 22 20 C27 21, 29 27, 24 29" fill="#ff7a3d" stroke="#1b1b22" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M11 26 L6 23 L7 29 Z" fill="#ef4444" stroke="#1b1b22" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="32" cy="19" r="1.8" fill="#1b1b22"/>' +
      '<path d="M36 15 Q42 10 43 16 M35 14 Q38 8 42 9" stroke="#1b1b22" stroke-width="2" stroke-linecap="round" fill="none"/>' +
      '<path d="M29 23 Q30 28 24 31" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>',

    noodle:
      '<path d="M18 11 C16 8, 20 6, 18 3 M26 11 C24 8, 28 6, 26 3" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" fill="none"/>' +
      '<line x1="28" y1="8" x2="41" y2="18" stroke="#8b5a2b" stroke-width="2.6" stroke-linecap="round"/>' +
      '<line x1="25" y1="11" x2="40" y2="21" stroke="#a47148" stroke-width="2.6" stroke-linecap="round"/>' +
      '<ellipse cx="24" cy="21" rx="16" ry="5" fill="#fde68a" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M8 21 C8 35, 15 41, 24 41 C33 41, 40 35, 40 21 Z" fill="#ef4444" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M13 27 Q16 34 22 36" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" fill="none"/>' +
      '<rect x="17" y="40" width="14" height="4" rx="1.5" fill="#f6eedb" stroke="#1b1b22" stroke-width="2"/>',

    lunchbox:
      '<rect x="8" y="16" width="32" height="24" rx="5" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="12" y="20" width="11" height="16" rx="2.5" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<rect x="25" y="20" width="11" height="7" rx="2" fill="#8ce08a" stroke="#1b1b22" stroke-width="2"/>' +
      '<rect x="25" y="29" width="11" height="7" rx="2" fill="#ff7a3d" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M8 16 L13 10 H35 L40 16 Z" fill="#ef4444" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M14 13 H22" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>',

    supply_box:
      '<polygon points="24,6 41,14 24,22 7,14" fill="#e6cfad" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<polygon points="7,14 24,22 24,41 7,33" fill="#c99b63" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<polygon points="41,14 24,22 24,41 41,33" fill="#b07d44" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<line x1="16" y1="10" x2="32" y2="18" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M11 19 V28" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>',

    // ===== ศูนย์จัดหางาน =====
    briefcase:
      '<path d="M18 14 V10 C18 8, 20 7, 24 7 C28 7, 30 8, 30 10 V14" fill="none" stroke="#1b1b22" stroke-width="2.8" stroke-linecap="round"/>' +
      '<rect x="7" y="14" width="34" height="25" rx="5" fill="#9c6644" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M7 22 Q24 27 41 22" fill="none" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="20" y="21" width="8" height="6" rx="1.5" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M11 17 H20" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>',

    waiter:
      '<ellipse cx="24" cy="27" rx="16" ry="7" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M11 26 C11 16, 37 16, 37 26 Z" fill="#cbd5e1" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="24" cy="14" r="3" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M16 20 Q20 18 24 19" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>' +
      '<path d="M14 34 L16 42 H32 L34 34" fill="#ef4444" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>',

    admin:
      '<path d="M7 10 H34 V28 H20 L12 34 V28 H7 Z" fill="#5cc6f2" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<circle cx="15" cy="19" r="2" fill="#1b1b22"/>' +
      '<circle cx="21" cy="19" r="2" fill="#1b1b22"/>' +
      '<circle cx="27" cy="19" r="2" fill="#1b1b22"/>' +
      '<rect x="23" y="24" width="18" height="15" rx="3" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<line x1="28" y1="24" x2="28" y2="39" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M10 13 H19" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>',

    office:
      '<rect x="10" y="7" width="28" height="35" rx="3" fill="#47768c" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="15" y="12" width="6" height="5" fill="#bae6fd" stroke="#1b1b22" stroke-width="1.8"/>' +
      '<rect x="27" y="12" width="6" height="5" fill="#bae6fd" stroke="#1b1b22" stroke-width="1.8"/>' +
      '<rect x="15" y="21" width="6" height="5" fill="#ffd24c" stroke="#1b1b22" stroke-width="1.8"/>' +
      '<rect x="27" y="21" width="6" height="5" fill="#bae6fd" stroke="#1b1b22" stroke-width="1.8"/>' +
      '<rect x="20" y="31" width="8" height="11" fill="#f6eedb" stroke="#1b1b22" stroke-width="2"/>',

    tech:
      '<rect x="6" y="10" width="36" height="24" rx="4" fill="#1e3a6d" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="10" y="14" width="28" height="16" rx="2" fill="#5cc6f2" stroke="#1b1b22" stroke-width="2"/>' +
      '<polygon points="26,15 19,23 24,23 22,29 29,21 24,21" fill="#ffd24c" stroke="#1b1b22" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M16 34 L14 40 H34 L32 34" fill="#cbd5e1" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>',

    crown:
      '<path d="M7 35 L5 14 L16 23 L24 10 L32 23 L43 14 L41 35 Z" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="8" y="35" width="32" height="6" rx="2" fill="#f59e0b" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="24" cy="26" r="3" fill="#f46b8e" stroke="#1b1b22" stroke-width="1.8"/>' +
      '<circle cx="5" cy="13" r="2.2" fill="#ffd24c" stroke="#1b1b22" stroke-width="1.8"/>' +
      '<circle cx="24" cy="9" r="2.5" fill="#ffd24c" stroke="#1b1b22" stroke-width="1.8"/>' +
      '<circle cx="43" cy="13" r="2.2" fill="#ffd24c" stroke="#1b1b22" stroke-width="1.8"/>',

    // ===== มหาวิทยาลัย =====
    book_blue:
      '<rect x="10" y="8" width="28" height="32" rx="4" fill="#3b82f6" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="10" y="8" width="7" height="32" rx="2" fill="#1d4ed8" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="21" y="14" width="13" height="8" rx="1.5" fill="#f6eedb" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M21 28 H33" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>',

    book_green:
      '<rect x="10" y="8" width="28" height="32" rx="4" fill="#2ecc71" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="10" y="8" width="7" height="32" rx="2" fill="#1e6b43" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="21" y="14" width="13" height="8" rx="1.5" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M21 28 H33" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>',

    book_red:
      '<rect x="10" y="8" width="28" height="32" rx="4" fill="#ef4444" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="10" y="8" width="7" height="32" rx="2" fill="#991b1b" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="21" y="14" width="13" height="8" rx="1.5" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M21 28 H33" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>',

    grad_cap:
      '<polygon points="24,9 4,19 24,29 44,19" fill="#1e3a6d" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M13 24 V34 C13 37, 35 37, 35 34 V24" fill="#2b4c8c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<line x1="40" y1="21" x2="40" y2="33" stroke="#ffd24c" stroke-width="2.8" stroke-linecap="round"/>' +
      '<circle cx="40" cy="34" r="2.8" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M16 17 L24 13" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>',

    // ===== หอพัก & ห้าง =====
    motorcycle:
      '<circle cx="12" cy="34" r="7" fill="#334155" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="12" cy="34" r="3" fill="#f6eedb" stroke="#1b1b22" stroke-width="1.8"/>' +
      '<circle cx="36" cy="34" r="7" fill="#334155" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="36" cy="34" r="3" fill="#f6eedb" stroke="#1b1b22" stroke-width="1.8"/>' +
      '<path d="M12 34 L18 22 H30 L34 15 H39" fill="none" stroke="#ef4444" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M15 24 H27 L34 33 H18 Z" fill="#ef4444" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="16" y="19" width="11" height="4" rx="2" fill="#1b1b22"/>' +
      '<circle cx="38" cy="21" r="3" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>',

    phone:
      '<rect x="14" y="5" width="20" height="38" rx="4.5" fill="#1b1b22" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="17" y="9" width="14" height="27" rx="2" fill="#5cc6f2" stroke="#1b1b22" stroke-width="1.8"/>' +
      '<circle cx="24" cy="39.5" r="1.8" fill="#f6eedb"/>' +
      '<path d="M20 13 L25 13 M19 17 L27 12" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>',

    suit:
      '<path d="M14 9 L8 18 L13 21 L14 40 H34 L35 21 L40 18 L34 9 L28 13 H20 Z" fill="#1e3a6d" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<polygon points="20,10 28,10 24,25" fill="#f6eedb" stroke="#1b1b22" stroke-width="2" stroke-linejoin="round"/>' +
      '<polygon points="24,13 21.5,19 24,27 26.5,19" fill="#ef4444" stroke="#1b1b22" stroke-width="1.8" stroke-linejoin="round"/>',

    pc:
      '<rect x="6" y="8" width="36" height="25" rx="4" fill="#475569" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="10" y="12" width="28" height="17" rx="2" fill="#5cc6f2" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M14 16 H23" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>' +
      '<rect x="20" y="33" width="8" height="5" fill="#cbd5e1" stroke="#1b1b22" stroke-width="2"/>' +
      '<rect x="14" y="38" width="20" height="4" rx="2" fill="#94a3b8" stroke="#1b1b22" stroke-width="2"/>',

    ac:
      '<rect x="5" y="11" width="38" height="17" rx="4" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="10" y="21" width="28" height="4" rx="1.5" fill="#5cc6f2" stroke="#1b1b22" stroke-width="1.8"/>' +
      '<circle cx="37" cy="16" r="2" fill="#2ecc71"/>' +
      '<path d="M14 31 C12 35, 16 37, 14 41 M24 31 C22 35, 26 37, 24 41 M34 31 C32 35, 36 37, 34 41" stroke="#5cc6f2" stroke-width="2.5" stroke-linecap="round" fill="none"/>',

    bed:
      '<rect x="6" y="14" width="6" height="24" rx="2" fill="#9c6644" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="36" y="21" width="6" height="17" rx="2" fill="#9c6644" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="12" y="21" width="24" height="12" rx="3" fill="#5cc6f2" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="13" y="17" width="10" height="6" rx="2.5" fill="#f6eedb" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M18 25 H32" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>',

    key:
      '<circle cx="16" cy="24" r="9" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="15" cy="24" r="3" fill="#f6eedb" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M25 22 H42 V29 H38 V26 H34 V30 H30 V26 H25 Z" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M13 18 A5 5 0 0 1 19 18" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>',

    mall:
      '<path d="M16 16 V12 C16 8, 32 8, 32 12 V16" fill="none" stroke="#1b1b22" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M9 16 H39 L41 40 H7 Z" fill="#f46b8e" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="15" y="23" width="18" height="11" rx="2" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M13 19 H22" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>',

    cinema:
      '<rect x="7" y="14" width="34" height="25" rx="4" fill="#ef4444" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M7 14 L14 8 H41 L34 14 Z" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="12" y="21" width="24" height="13" rx="2" fill="#f6eedb" stroke="#1b1b22" stroke-width="2"/>' +
      '<polygon points="21,24 21,31 28,27.5" fill="#1b1b22"/>',

    boba:
      '<line x1="26" y1="5" x2="23" y2="15" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="M13 15 H35 L32 41 H16 Z" fill="#e6cfad" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<ellipse cx="24" cy="15" rx="12" ry="3.5" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="20" cy="35" r="2.3" fill="#1b1b22"/>' +
      '<circle cx="25" cy="36" r="2.3" fill="#1b1b22"/>' +
      '<circle cx="29" cy="33" r="2.3" fill="#1b1b22"/>' +
      '<path d="M18 20 L19 29" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>',

    // ===== HUD & ปุ่มควบคุม & อีเวนต์ =====
    exit:
      '<rect x="14" y="7" width="24" height="34" rx="3" fill="#8ce08a" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M22 24 H6 M12 18 L6 24 L12 30" fill="none" stroke="#1b1b22" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="32" cy="24" r="2.2" fill="#1b1b22"/>',

    cash:
      '<rect x="6" y="13" width="36" height="22" rx="4" fill="#8ce08a" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="24" cy="24" r="6" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M10 17 H18" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>',

    food:
      '<path d="M19 14 C12 14, 9 22, 14 27 C17 30, 22 29, 25 26 L34 35 C36 37, 39 34, 37 32 L28 23 C30 19, 26 14, 19 14 Z" fill="#d97706" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<circle cx="38" cy="36" r="3" fill="#f6eedb" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M15 18 Q18 16 22 18" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>',

    happy:
      '<circle cx="24" cy="24" r="18" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="18" cy="20" r="2.4" fill="#1b1b22"/>' +
      '<circle cx="30" cy="20" r="2.4" fill="#1b1b22"/>' +
      '<path d="M15 27 C18 34, 30 34, 33 27" fill="none" stroke="#1b1b22" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M14 13 A11 11 0 0 1 24 10" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" fill="none"/>',

    clock:
      '<circle cx="24" cy="25" r="17" fill="#5cc6f2" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="24" cy="25" r="12.5" fill="#f6eedb" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M24 16 V25 L30 28" fill="none" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="21" y="5" width="6" height="4" rx="1" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>',

    lock:
      '<path d="M16 21 V15 C16 10, 32 10, 32 15 V21" fill="none" stroke="#1b1b22" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="11" y="20" width="26" height="21" rx="4" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="24" cy="29" r="3" fill="#1b1b22"/>' +
      '<line x1="24" y1="31" x2="24" y2="36" stroke="#1b1b22" stroke-width="2.5" stroke-linecap="round"/>',

    check:
      '<circle cx="24" cy="24" r="17" fill="#8ce08a" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M15 24 L21 30 L34 17" fill="none" stroke="#1b1b22" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>',

    cross:
      '<circle cx="24" cy="24" r="17" fill="#f46b8e" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M17 17 L31 31 M31 17 L17 31" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>',

    sound_on:
      '<polygon points="8,18 16,18 26,10 26,38 16,30 8,30" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M32 18 C36 21, 36 27, 32 30 M36 13 C42 19, 42 29, 36 35" fill="none" stroke="#1b1b22" stroke-width="2.6" stroke-linecap="round"/>',

    sound_off:
      '<polygon points="8,18 16,18 26,10 26,38 16,30 8,30" fill="#cbd5e1" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M32 18 L41 30 M41 18 L32 30" fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>',

    help:
      '<circle cx="24" cy="24" r="17" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M19 19 C19 14, 29 14, 29 19 C29 23, 24 23, 24 27" fill="none" stroke="#1b1b22" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="24" cy="33" r="2.2" fill="#1b1b22"/>',

    walk:
      '<path d="M14 29 L16 14 C16 10, 22 10, 22 14 L23 29 Z" fill="#5cc6f2" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M25 35 L27 20 C27 16, 33 16, 33 20 L34 35 Z" fill="#5cc6f2" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<ellipse cx="18" cy="33" rx="5" ry="2.8" fill="#1b1b22"/>' +
      '<ellipse cx="29" cy="39" rx="5" ry="2.8" fill="#1b1b22"/>',

    megaphone:
      '<polygon points="10,20 34,11 34,35 10,27" fill="#ef4444" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="14" y="28" width="6" height="10" rx="2" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.2"/>' +
      '<path d="M38 17 L43 15 M38 23 H44 M38 29 L43 31" stroke="#1b1b22" stroke-width="2.5" stroke-linecap="round"/>',

    next_week:
      '<polygon points="8,13 24,24 8,35" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<polygon points="22,13 38,24 22,35" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="37" y="13" width="5" height="22" rx="2" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.5"/>',

    trophy:
      '<path d="M14 10 H34 V20 C34 27, 29 31, 24 31 C19 31, 14 27, 14 20 Z" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M14 13 H8 C8 20, 11 23, 14 23 M34 13 H40 C40 20, 37 23, 34 23" fill="none" stroke="#1b1b22" stroke-width="2.5" stroke-linecap="round"/>' +
      '<rect x="21" y="31" width="6" height="6" fill="#f59e0b" stroke="#1b1b22" stroke-width="2"/>' +
      '<rect x="14" y="37" width="20" height="5" rx="2" fill="#d97706" stroke="#1b1b22" stroke-width="2.5"/>',

    warn:
      '<polygon points="24,7 43,39 5,39" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<line x1="24" y1="18" x2="24" y2="28" stroke="#1b1b22" stroke-width="3.2" stroke-linecap="round"/>' +
      '<circle cx="24" cy="34" r="2.2" fill="#1b1b22"/>',

    sparkle:
      '<path d="M24 5 L28 19 L42 24 L28 29 L24 43 L20 29 L6 24 L20 19 Z" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<circle cx="37" cy="11" r="2.5" fill="#f46b8e" stroke="#1b1b22" stroke-width="1.8"/>',

    notebook:
      '<rect x="11" y="7" width="28" height="34" rx="4" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<line x1="8" y1="14" x2="14" y2="14" stroke="#1b1b22" stroke-width="2.5" stroke-linecap="round"/>' +
      '<line x1="8" y1="24" x2="14" y2="24" stroke="#1b1b22" stroke-width="2.5" stroke-linecap="round"/>' +
      '<line x1="8" y1="34" x2="14" y2="34" stroke="#1b1b22" stroke-width="2.5" stroke-linecap="round"/>' +
      '<line x1="18" y1="17" x2="33" y2="17" stroke="#5cc6f2" stroke-width="2.5" stroke-linecap="round"/>' +
      '<line x1="18" y1="24" x2="33" y2="24" stroke="#f46b8e" stroke-width="2.5" stroke-linecap="round"/>' +
      '<line x1="18" y1="31" x2="28" y2="31" stroke="#8ce08a" stroke-width="2.5" stroke-linecap="round"/>',

    rocket:
      '<path d="M24 6 C32 14, 34 25, 29 34 H19 C14 25, 16 14, 24 6 Z" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<polygon points="16,27 9,35 17,34" fill="#ef4444" stroke="#1b1b22" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<polygon points="32,27 39,35 31,34" fill="#ef4444" stroke="#1b1b22" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<circle cx="24" cy="20" r="4" fill="#5cc6f2" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M21 35 L24 43 L27 35" fill="#ffd24c" stroke="#1b1b22" stroke-width="2" stroke-linejoin="round"/>',

    refresh:
      '<path d="M36 20 A13 13 0 1 0 35 31" fill="none" stroke="#5cc6f2" stroke-width="4" stroke-linecap="round"/>' +
      '<polygon points="39,12 39,23 28,20" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.2" stroke-linejoin="round"/>',

    bolt:
      '<polygon points="27,5 12,26 23,26 20,43 36,21 25,21" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>',

    rain:
      '<path d="M13 28 H36 C40 28, 42 21, 37 19 C36 12, 26 10, 22 16 C16 15, 11 20, 13 28 Z" fill="#cbd5e1" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<line x1="16" y1="33" x2="13" y2="40" stroke="#5cc6f2" stroke-width="3" stroke-linecap="round"/>' +
      '<line x1="24" y1="33" x2="21" y2="40" stroke="#5cc6f2" stroke-width="3" stroke-linecap="round"/>' +
      '<line x1="32" y1="33" x2="29" y2="40" stroke="#5cc6f2" stroke-width="3" stroke-linecap="round"/>',

    wifi:
      '<path d="M8 19 C17 11, 31 11, 40 19 M14 26 C20 20, 28 20, 34 26" fill="none" stroke="#5cc6f2" stroke-width="3.5" stroke-linecap="round"/>' +
      '<circle cx="24" cy="34" r="3.5" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.2"/>' +
      '<line x1="10" y1="38" x2="38" y2="10" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>',

    gift:
      '<rect x="9" y="19" width="30" height="21" rx="3" fill="#f46b8e" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="7" y="14" width="34" height="7" rx="2.5" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="21" y="14" width="6" height="26" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<circle cx="20" cy="11" r="3.5" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<circle cx="28" cy="11" r="3.5" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>',

    curry:
      '<path d="M8 23 H40 C40 35, 33 40, 24 40 C15 40, 8 35, 8 23 Z" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<ellipse cx="24" cy="23" rx="16" ry="5" fill="#2ecc71" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="20" cy="23" r="2.5" fill="#ef4444"/>' +
      '<circle cx="28" cy="22" r="2.2" fill="#ffd24c"/>',

    sandal:
      '<ellipse cx="24" cy="26" rx="11" ry="16" transform="rotate(-18 24 26)" fill="#5cc6f2" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M17 19 Q24 14 29 22" fill="none" stroke="#f6eedb" stroke-width="3" stroke-linecap="round"/>' +
      '<line x1="20" y1="26" x2="28" y2="23" stroke="#ef4444" stroke-width="2.5" stroke-dasharray="3 3"/>',

    skull:
      '<circle cx="24" cy="21" r="14" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="17" y="30" width="14" height="9" rx="3" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="18" cy="21" r="3.2" fill="#1b1b22"/>' +
      '<circle cx="30" cy="21" r="3.2" fill="#1b1b22"/>' +
      '<line x1="21" y1="34" x2="21" y2="39" stroke="#1b1b22" stroke-width="2"/>' +
      '<line x1="27" y1="34" x2="27" y2="39" stroke="#1b1b22" stroke-width="2"/>',

    npc:
      '<circle cx="24" cy="18" r="10" fill="#fed7aa" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M10 40 C10 30, 38 30, 38 40 Z" fill="#5cc6f2" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<circle cx="20" cy="17" r="1.8" fill="#1b1b22"/>' +
      '<circle cx="28" cy="17" r="1.8" fill="#1b1b22"/>' +
      '<path d="M20 22 Q24 25 28 22" fill="none" stroke="#1b1b22" stroke-width="2" stroke-linecap="round"/>',

    moon:
      '<path d="M30 8 C19 9, 12 18, 13 28 C15 37, 24 42, 34 39 C25 37, 21 29, 23 20 C24 14, 27 10, 30 8 Z" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>',

    sun:
      '<circle cx="24" cy="24" r="10" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M24 5 V10 M24 38 V43 M5 24 H10 M38 24 H43 M11 11 L15 15 M33 33 L37 37 M37 11 L33 15 M15 33 L11 37" stroke="#f59e0b" stroke-width="2.8" stroke-linecap="round"/>',

    card:
      '<rect x="11" y="7" width="26" height="34" rx="4" fill="#f46b8e" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="15" y="11" width="18" height="26" rx="2" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M24 18 L26 22 L30 23 L27 26 L28 30 L24 28 L20 30 L21 26 L18 23 L22 22 Z" fill="#f6eedb" stroke="#1b1b22" stroke-width="1.6"/>',

    trash:
      '<rect x="13" y="15" width="22" height="26" rx="3" fill="#cbd5e1" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="10" y="10" width="28" height="5" rx="2" fill="#94a3b8" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<line x1="20" y1="21" x2="20" y2="35" stroke="#1b1b22" stroke-width="2.2" stroke-linecap="round"/>' +
      '<line x1="28" y1="21" x2="28" y2="35" stroke="#1b1b22" stroke-width="2.2" stroke-linecap="round"/>',

    door:
      '<rect x="12" y="7" width="24" height="35" rx="3" fill="#9c6644" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="16" y="12" width="16" height="10" rx="2" fill="#d0ebff" stroke="#1b1b22" stroke-width="2"/>' +
      '<circle cx="31" cy="27" r="2.5" fill="#ffd24c" stroke="#1b1b22" stroke-width="1.8"/>',

    heart:
      '<path d="M24 41 C13 33, 6 25, 6 17 C6 11, 11 7, 16.5 7 C20 7, 22.8 9, 24 11.5 C25.2 9, 28 7, 31.5 7 C37 7, 42 11, 42 17 C42 25, 35 33, 24 41 Z" fill="#ef4444" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M12 15 C12 12, 14 11, 16 11" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>',

    hospital:
      '<rect x="7" y="10" width="34" height="31" rx="4" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="20" y="15" width="8" height="20" rx="1.5" fill="#ef4444" stroke="#1b1b22" stroke-width="2"/>' +
      '<rect x="14" y="21" width="20" height="8" rx="1.5" fill="#ef4444" stroke="#1b1b22" stroke-width="2"/>' +
      '<rect x="16" y="5" width="16" height="6" rx="2" fill="#5cc6f2" stroke="#1b1b22" stroke-width="2.2"/>',

    star_xp:
      '<path d="M24 5 L29.5 16.5 L42 18.2 L33 27 L35.2 39.5 L24 33.5 L12.8 39.5 L15 27 L6 18.2 L18.5 16.5 Z" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M19 16 L24 11" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>',

    quest:
      '<rect x="10" y="7" width="28" height="34" rx="4" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="17" cy="17" r="3" fill="#8ce08a" stroke="#1b1b22" stroke-width="1.8"/>' +
      '<line x1="23" y1="17" x2="33" y2="17" stroke="#1b1b22" stroke-width="2.5" stroke-linecap="round"/>' +
      '<circle cx="17" cy="26" r="3" fill="#5cc6f2" stroke="#1b1b22" stroke-width="1.8"/>' +
      '<line x1="23" y1="26" x2="33" y2="26" stroke="#1b1b22" stroke-width="2.5" stroke-linecap="round"/>' +
      '<line x1="15" y1="34" x2="31" y2="34" stroke="#1b1b22" stroke-width="2.5" stroke-linecap="round"/>',

    sunrise:
      '<path d="M12 31 A12 12 0 0 1 36 31 Z" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M24 9 V14 M11 16 L15 20 M37 16 L33 20 M7 27 H11 M37 27 H41" stroke="#f59e0b" stroke-width="2.6" stroke-linecap="round"/>' +
      '<line x1="6" y1="31" x2="42" y2="31" stroke="#1b1b22" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M12 37 H36" stroke="#fb923c" stroke-width="2.4" stroke-linecap="round"/>',

    sunset:
      '<path d="M12 31 A12 12 0 0 1 36 31 Z" fill="#ff7a3d" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M24 11 V15 M12 17 L15 21 M36 17 L33 21" stroke="#f46b8e" stroke-width="2.6" stroke-linecap="round"/>' +
      '<line x1="6" y1="31" x2="42" y2="31" stroke="#1b1b22" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M10 37 H38 M16 41 H32" stroke="#c94a1f" stroke-width="2.4" stroke-linecap="round"/>',

    traffic:
      '<path d="M21 8 H27 L34 36 H14 Z" fill="#ff7a3d" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<polygon points="18.5,18 29.5,18 30.8,24 17.2,24" fill="#f6eedb" stroke="#1b1b22" stroke-width="2"/>' +
      '<polygon points="16,28 32,28 33,33 15,33" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<rect x="9" y="36" width="30" height="6" rx="2.5" fill="#d6332c" stroke="#1b1b22" stroke-width="2.5"/>',

    energy:
      '<rect x="7" y="13" width="30" height="22" rx="5" fill="#bae6fd" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="37" y="19" width="5" height="10" rx="2" fill="#5cc6f2" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<polygon points="24,15 17,25 23,25 20,33 29,22 23,22" fill="#ffd24c" stroke="#1b1b22" stroke-width="2" stroke-linejoin="round"/>',

    play:
      '<polygon points="14,9 39,24 14,39" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<line x1="18" y1="15" x2="26" y2="20" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>',

    dice:
      '<rect x="8" y="8" width="32" height="32" rx="7" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="17" cy="17" r="2.8" fill="#1b1b22"/>' +
      '<circle cx="31" cy="17" r="2.8" fill="#1b1b22"/>' +
      '<circle cx="24" cy="24" r="2.8" fill="#ef4444"/>' +
      '<circle cx="17" cy="31" r="2.8" fill="#1b1b22"/>' +
      '<circle cx="31" cy="31" r="2.8" fill="#1b1b22"/>',

    inhaler:
      '<rect x="17" y="6" width="14" height="11" rx="4" fill="#f6eedb" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="14" y="17" width="20" height="24" rx="4" fill="#22c55e" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="17" y="23" width="14" height="10" rx="2" fill="#fde047" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M19 10 H24" stroke="#1b1b22" stroke-width="2" stroke-linecap="round"/>',

    star_gold:
      '<polygon points="24,5 29.6,16.6 42.4,18.4 33.1,27.3 35.4,40 24,33.9 12.6,40 14.9,27.3 5.6,18.4 18.4,16.6" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<polygon points="24,11 26.8,17.2 33.4,18.2 28.6,22.8 29.8,29.4 24,26.2 24,11" fill="#fef08a"/>',

    backpack:
      '<path d="M17 14 C17 7, 31 7, 31 14" fill="none" stroke="#1b1b22" stroke-width="3" stroke-linecap="round"/>' +
      '<rect x="10" y="13" width="28" height="28" rx="9" fill="#ef4444" stroke="#1b1b22" stroke-width="2.6"/>' +
      '<path d="M10 21 C18 24, 30 24, 38 21" fill="none" stroke="#1b1b22" stroke-width="2.4"/>' +
      '<rect x="15" y="26" width="18" height="11" rx="4" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.3"/>' +
      '<rect x="21" y="19" width="6" height="4" rx="1.5" fill="#f6eedb" stroke="#1b1b22" stroke-width="2"/>',

    coffee_can:
      '<rect x="15" y="10" width="18" height="29" rx="4" fill="#b45309" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="14" y="8" width="20" height="4.5" rx="2" fill="#e2e8f0" stroke="#1b1b22" stroke-width="2.2"/>' +
      '<rect x="15" y="19" width="18" height="11" fill="#fde047" stroke="#1b1b22" stroke-width="2"/>' +
      '<path d="M21 22 L25 22 L22.5 25 L26 25 L21.5 28" fill="none" stroke="#1b1b22" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',

    card_rain:
      '<rect x="9" y="6" width="30" height="36" rx="6" fill="#dbeafe" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M15 24 H33 C35.5 24, 36.5 20.5, 34 19 C34 15, 29 13.5, 26.5 16 C24.5 12.5, 18 13, 17 17.5 C13.5 18, 12.5 24, 15 24 Z" fill="#64748b" stroke="#1b1b22" stroke-width="2.2"/>' +
      '<polygon points="24,25 20,31 24.5,31 22,37 29,29.5 24.5,29.5" fill="#ffd24c" stroke="#1b1b22" stroke-width="1.8" stroke-linejoin="round"/>',

    card_double:
      '<rect x="9" y="6" width="30" height="36" rx="6" fill="#fef08a" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<rect x="13" y="10" width="22" height="28" rx="3" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<text x="24" y="29" text-anchor="middle" font-size="14" font-weight="900" fill="#1b1b22">x2</text>',

    card_lucky:
      '<rect x="9" y="6" width="30" height="36" rx="6" fill="#fbcfe8" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<polygon points="24,13 26.7,19.8 34,20.4 28.4,25.1 30.2,32.2 24,28.4 17.8,32.2 19.6,25.1 14,20.4 21.3,19.8" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.2" stroke-linejoin="round"/>',

    pet_cat:
      '<polygon points="14,22 13,10 21,16" fill="#fb923c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<polygon points="34,22 35,10 27,16" fill="#fb923c" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<ellipse cx="24" cy="27" rx="13" ry="11" fill="#fdba74" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M24 16 V21 M20 17 L21 20 M28 17 L27 20" stroke="#c2410c" stroke-width="2.2" stroke-linecap="round"/>' +
      '<circle cx="19.5" cy="25.5" r="2" fill="#1b1b22"/>' +
      '<circle cx="28.5" cy="25.5" r="2" fill="#1b1b22"/>' +
      '<polygon points="22.5,29 25.5,29 24,31" fill="#f43f5e"/>' +
      '<path d="M12 29 H7 M12 32 H8 M36 29 H41 M36 32 H40" stroke="#1b1b22" stroke-width="2" stroke-linecap="round"/>',

    pet_dog:
      '<ellipse cx="12" cy="25" rx="4.5" ry="9" fill="#92400e" stroke="#1b1b22" stroke-width="2.4"/>' +
      '<ellipse cx="36" cy="25" rx="4.5" ry="9" fill="#92400e" stroke="#1b1b22" stroke-width="2.4"/>' +
      '<ellipse cx="24" cy="25" rx="12" ry="11.5" fill="#fde68a" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<circle cx="20" cy="23.5" r="2.2" fill="#1b1b22"/>' +
      '<circle cx="28" cy="23.5" r="2.2" fill="#1b1b22"/>' +
      '<ellipse cx="24" cy="28" rx="3.2" ry="2.2" fill="#1b1b22"/>' +
      '<path d="M21 32 Q24 35 27 32" fill="none" stroke="#1b1b22" stroke-width="2.2" stroke-linecap="round"/>' +
      '<rect x="17" y="36" width="14" height="4.5" rx="2" fill="#ef4444" stroke="#1b1b22" stroke-width="2"/>',

    pet_beetle:
      '<path d="M24 14 V6 L20 9 M24 10 L28 8" fill="none" stroke="#1b1b22" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M15 22 L10 19 M14 28 L9 28 M16 34 L11 37 M33 22 L38 19 M34 28 L39 28 M32 34 L37 37" stroke="#1b1b22" stroke-width="2.4" stroke-linecap="round"/>' +
      '<ellipse cx="24" cy="27" rx="10" ry="12" fill="#7c2d12" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<path d="M15 23 C19 21, 29 21, 33 23" fill="none" stroke="#1b1b22" stroke-width="2.3"/>' +
      '<line x1="24" y1="22" x2="24" y2="39" stroke="#1b1b22" stroke-width="2"/>',

    pet_food:
      '<ellipse cx="24" cy="23" rx="12" ry="5" fill="#d97706" stroke="#1b1b22" stroke-width="2.4"/>' +
      '<circle cx="21" cy="21" r="2" fill="#92400e"/>' +
      '<circle cx="26" cy="20.5" r="2" fill="#92400e"/>' +
      '<circle cx="24" cy="23" r="2" fill="#92400e"/>' +
      '<path d="M10 24 L13 36 H35 L38 24 Z" fill="#38bdf8" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>',

    envelope:
      '<rect x="6" y="13" width="36" height="24" rx="4" fill="#fbcfe8" stroke="#1b1b22" stroke-width="2.5"/>' +
      '<polygon points="7,14 24,27 41,14" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<circle cx="24" cy="26" r="3.2" fill="#ef4444" stroke="#1b1b22" stroke-width="1.8"/>',

    flat_tire:
      '<path d="M9 36 H39 L36 25 C34 15, 14 15, 12 25 Z" fill="#334155" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<ellipse cx="24" cy="27" rx="7" ry="5" fill="#cbd5e1" stroke="#1b1b22" stroke-width="2.2"/>' +
      '<path d="M35 16 L42 10 M38 21 L44 19" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round"/>',

    spy_glass:
      '<circle cx="21" cy="21" r="12" fill="#bae6fd" stroke="#1b1b22" stroke-width="2.8"/>' +
      '<circle cx="21" cy="21" r="6" fill="#fef08a" stroke="#1b1b22" stroke-width="2"/>' +
      '<circle cx="21" cy="21" r="2.2" fill="#1b1b22"/>' +
      '<line x1="30" y1="30" x2="41" y2="41" stroke="#92400e" stroke-width="5" stroke-linecap="round"/>' +
      '<line x1="30" y1="30" x2="41" y2="41" stroke="#1b1b22" stroke-width="2" stroke-linecap="round"/>',

    shield_charm:
      '<path d="M24 6 L39 12 V23 C39 33, 32 39, 24 43 C16 39, 9 33, 9 23 V12 Z" fill="#38bdf8" stroke="#1b1b22" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M24 12 L33 16 V23 C33 29, 29 33, 24 36 C19 33, 15 29, 15 23 V16 Z" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<circle cx="24" cy="23" r="3" fill="#1b1b22"/>',

    reflect_mirror:
      '<rect x="11" y="7" width="26" height="34" rx="13" fill="#bae6fd" stroke="#1b1b22" stroke-width="2.6"/>' +
      '<path d="M16 28 L29 15 M22 15 H29 V22" fill="none" stroke="#1b1b22" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M32 31 L19 31 L24 36" fill="none" stroke="#2563eb" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',

    sale_tag:
      '<polygon points="9,24 23,10 39,10 39,26 25,40" fill="#c084fc" stroke="#1b1b22" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<circle cx="32" cy="17" r="3" fill="#ffd24c" stroke="#1b1b22" stroke-width="2"/>' +
      '<line x1="17" y1="29" x2="27" y2="19" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/>',

    piggy_bank:
      '<circle cx="24" cy="11" r="4.5" fill="#ffd24c" stroke="#1b1b22" stroke-width="2.2"/>' +
      '<rect x="19" y="16" width="10" height="3" rx="1.5" fill="#1b1b22"/>' +
      '<ellipse cx="24" cy="27" rx="14" ry="11" fill="#f9a8d4" stroke="#1b1b22" stroke-width="2.6"/>' +
      '<circle cx="37" cy="27" r="4" fill="#f472b6" stroke="#1b1b22" stroke-width="2.2"/>' +
      '<path d="M13 18 L17 15 L19 19 Z" fill="#f472b6" stroke="#1b1b22" stroke-width="2" stroke-linejoin="round"/>' +
      '<rect x="15" y="36" width="4.5" height="5" rx="1.5" fill="#f472b6" stroke="#1b1b22" stroke-width="2"/>' +
      '<rect x="28" y="36" width="4.5" height="5" rx="1.5" fill="#f472b6" stroke="#1b1b22" stroke-width="2"/>' +
      '<circle cx="30" cy="24" r="2" fill="#1b1b22"/>',

    activity_feed:
      '<rect x="8" y="9" width="32" height="30" rx="6" fill="#fffdf7" stroke="#1b1b22" stroke-width="2.6"/>' +
      '<line x1="14" y1="17" x2="34" y2="17" stroke="#1b1b22" stroke-width="2.8" stroke-linecap="round"/>' +
      '<line x1="14" y1="24" x2="34" y2="24" stroke="#2563eb" stroke-width="2.8" stroke-linecap="round"/>' +
      '<line x1="14" y1="31" x2="27" y2="31" stroke="#16a34a" stroke-width="2.8" stroke-linecap="round"/>',

    status_starving:
      '<circle cx="24" cy="25" r="15" fill="#fee2e2" stroke="#1b1b22" stroke-width="2.6"/>' +
      '<circle cx="24" cy="25" r="9.5" fill="#ffffff" stroke="#1b1b22" stroke-width="2"/>' +
      '<circle cx="35" cy="13" r="6" fill="#ef4444" stroke="#1b1b22" stroke-width="2.2"/>' +
      '<line x1="35" y1="10" x2="35" y2="13.5" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>' +
      '<circle cx="35" cy="16" r="1.2" fill="#ffffff"/>',

    status_torn:
      '<path d="M12 14 L18 11 C21 15, 27 15, 30 11 L36 14 L41 21 L35 25 L33 22 V38 H15 V22 L13 25 L7 21 Z" fill="#fca5a5" stroke="#1b1b22" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M23 19 L27 25 L21 30 L26 35" fill="none" stroke="#1b1b22" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',

    status_tired:
      '<circle cx="24" cy="24" r="15" fill="#ede9fe" stroke="#1b1b22" stroke-width="2.6"/>' +
      '<path d="M14 23 Q18 27 22 23" fill="none" stroke="#6d28d9" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M26 23 Q30 27 34 23" fill="none" stroke="#6d28d9" stroke-width="3" stroke-linecap="round"/>' +
      '<line x1="15" y1="21" x2="21" y2="21" stroke="#1b1b22" stroke-width="2.4" stroke-linecap="round"/>' +
      '<line x1="27" y1="21" x2="33" y2="21" stroke="#1b1b22" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M19 32 Q24 29 29 32" fill="none" stroke="#1b1b22" stroke-width="2.4" stroke-linecap="round"/>',

    status_backpain:
      '<circle cx="24" cy="24" r="15" fill="#ffedd5" stroke="#1b1b22" stroke-width="2.6"/>' +
      '<polygon points="27,10 16,25 24,25 21,38 33,22 25,22" fill="#f97316" stroke="#1b1b22" stroke-width="2.3" stroke-linejoin="round"/>',

    status_daydream:
      '<circle cx="24" cy="24" r="15" fill="#fce7f3" stroke="#1b1b22" stroke-width="2.6"/>' +
      '<path d="M24 35 C15 29, 13 22, 16 17 C19 13, 23 15, 24 18 C25 15, 29 13, 32 17 C35 22, 33 29, 24 35 Z" fill="#f43f5e" stroke="#1b1b22" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M24 18 L21 24 L26 27 L23 33" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',

    status_sandals:
      '<circle cx="24" cy="24" r="15" fill="#fef3c7" stroke="#1b1b22" stroke-width="2.6"/>' +
      '<ellipse cx="24" cy="25" rx="9" ry="13" transform="rotate(-18 24 25)" fill="#38bdf8" stroke="#1b1b22" stroke-width="2.4"/>' +
      '<path d="M18 20 Q23 14 27 21" fill="none" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round"/>' +
      '<line x1="25" y1="22" x2="29" y2="25" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M14 33 L19 30" stroke="#1b1b22" stroke-width="2" stroke-linecap="round"/>',

    status_phone:
      '<circle cx="24" cy="24" r="15" fill="#fee2e2" stroke="#1b1b22" stroke-width="2.6"/>' +
      '<rect x="16" y="10" width="16" height="28" rx="3" fill="#334155" stroke="#1b1b22" stroke-width="2.4"/>' +
      '<rect x="18.5" y="13.5" width="11" height="19" rx="1.5" fill="#cbd5e1" stroke="#1b1b22" stroke-width="1.6"/>' +
      '<path d="M20 17 L28 29 M28 17 L20 29" stroke="#dc2626" stroke-width="2.4" stroke-linecap="round"/>' +
      '<circle cx="24" cy="35" r="1.3" fill="#ffffff"/>',

    status_diarrhea:
      '<circle cx="24" cy="24" r="15" fill="#dcfce7" stroke="#1b1b22" stroke-width="2.6"/>' +
      '<ellipse cx="24" cy="25" rx="9.5" ry="9" fill="#fef08a" stroke="#1b1b22" stroke-width="2.3"/>' +
      '<path d="M18 23 Q21 27 24 23 Q27 27 30 23" fill="none" stroke="#15803d" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M18 29 Q24 26 30 29" fill="none" stroke="#dc2626" stroke-width="2.2" stroke-linecap="round"/>',

    status_boba:
      '<circle cx="24" cy="24" r="15" fill="#ffedd5" stroke="#1b1b22" stroke-width="2.6"/>' +
      '<line x1="26" y1="9" x2="24" y2="16" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M17 16 H31 L29 35 H19 Z" fill="#fed7aa" stroke="#1b1b22" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<circle cx="21.5" cy="30" r="1.7" fill="#1b1b22"/>' +
      '<circle cx="26.5" cy="30" r="1.7" fill="#1b1b22"/>' +
      '<circle cx="24" cy="26.5" r="1.7" fill="#1b1b22"/>'
  };

  function getComicIcon(iconKey, size) {
    var px = Number(size) || 24;
    var body = ICONS[iconKey] || ICONS.sparkle;
    var shadowCls = px >= 32 ? 'comic-svg-icon comic-svg-lg' : 'comic-svg-icon comic-svg-sm';
    return (
      '<svg class="' +
      shadowCls +
      '" width="' +
      px +
      '" height="' +
      px +
      '" viewBox="0 0 48 48" aria-hidden="true">' +
      body +
      '</svg>'
    );
  }

  function getAvatarFallbackSvg(actorKey) {
    var isPond = actorKey === 'pond' || actorKey === 'ai';
    var bg = isPond ? '#f46b8e' : '#5cc6f2';
    var shirt = isPond ? '#ffd24c' : '#2ecc71';
    var accessory = isPond
      ? '<rect x="17" y="23" width="12" height="7" rx="2" fill="#1b1b22"/>' +
        '<rect x="33" y="23" width="12" height="7" rx="2" fill="#1b1b22"/>' +
        '<line x1="29" y1="26" x2="33" y2="26" stroke="#1b1b22" stroke-width="2.5"/>'
      : '<circle cx="24" cy="27" r="2.3" fill="#1b1b22"/>' +
        '<circle cx="38" cy="27" r="2.3" fill="#1b1b22"/>';

    return (
      '<svg class="char-portrait-svg" viewBox="0 0 64 64" aria-hidden="true">' +
      '<rect width="64" height="64" fill="' + bg + '"/>' +
      '<path d="M12 64 C12 46, 52 46, 52 64 Z" fill="' + shirt + '" stroke="#1b1b22" stroke-width="3"/>' +
      '<circle cx="32" cy="28" r="15" fill="#fed7aa" stroke="#1b1b22" stroke-width="3"/>' +
      '<path d="M17 24 C18 11, 46 11, 47 24 C41 19, 24 19, 17 24 Z" fill="#1b1b22"/>' +
      accessory +
      '<path d="M25 35 Q32 40 39 34" fill="none" stroke="#1b1b22" stroke-width="2.6" stroke-linecap="round"/>' +
      '</svg>'
    );
  }

  function hydrate(root) {
    var scope = root || global.document;
    if (!scope || !scope.querySelectorAll) return;
    var nodes = scope.querySelectorAll('[data-comic-icon]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var key = el.getAttribute('data-comic-icon');
      var sz = Number(el.getAttribute('data-icon-size')) || 18;
      el.innerHTML = getComicIcon(key, sz);
    }
  }

  LifeGrind.Icons = {
    KEYS: Object.keys(ICONS),
    getComicIcon: getComicIcon,
    getAvatarFallbackSvg: getAvatarFallbackSvg,
    hydrate: hydrate
  };
  global.getComicIcon = getComicIcon;

  if (global.document && global.document.addEventListener) {
    global.document.addEventListener('DOMContentLoaded', function () {
      hydrate(global.document);
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
