/* LỊCH VIỆT PRO — GitHub Pages flat bundle (UTC+7 verified core) */
(function () {
'use strict';

// --- lunarEngine.js ---
/**
 * LỊCH VIỆT PRO — Core Vietnamese Lunar Calendar Engine (Pure JS)
 * Algorithm: Hồ Ngọc Đức (based on Jean Meeus's Astronomical Algorithms)
 * Timezone: HARDCODED to Vietnam Standard Time (UTC+7).
 *
 * ZERO React / React Native / device timezone dependencies.
 */
const VN_TIMEZONE = 7;
const PI = Math.PI;

/** Truncate to integer floor (matches Hồ Ngọc Đức INT function). */
function INT(d) {
  return Math.floor(d);
}

/**
 * Compute Julian Day Number (JDN) from solar date (dd, mm, yy).
 * Supports both Gregorian (after 15/10/1582) and Julian calendars.
 */
function jdFromDate(dd, mm, yy) {
  const a = INT((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd =
    dd +
    INT((153 * m + 2) / 5) +
    365 * y +
    INT(y / 4) -
    INT(y / 100) +
    INT(y / 400) -
    32045;
  if (jd < 2299161) {
    jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
  }
  return jd;
}

/** Convert Julian Day Number back to solar date { day, month, year }. */
function jdToDate(jd) {
  let a;
  let b;
  let c;
  if (jd > 2299160) {
    a = jd + 32044;
    b = INT((4 * a + 3) / 146097);
    c = a - INT((b * 146097) / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  const d = INT((4 * c + 3) / 1461);
  const e = c - INT((1461 * d) / 4);
  const m = INT((5 * e + 2) / 153);
  const day = e - INT((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * INT(m / 10);
  const year = b * 100 + d - 4800 + INT(m / 10);
  return { day, month, year };
}

/**
 * Compute time of the k-th New Moon after 1900-01-01 13:51 GMT (Julian Day, UTC).
 * Jean Meeus, Astronomical Algorithms, Ch. 49.
 */
function newMoon(k) {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  let deltat;
  if (T < -11) {
    deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
  } else {
    deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
  }
  return Jd1 + C1 - deltat;
}

/** Local day number (JDN) of the k-th New Moon in Vietnam time (UTC+7). */
function getNewMoonDay(k, timeZone = VN_TIMEZONE) {
  return INT(newMoon(k) + 0.5 + timeZone / 24);
}

/**
 * Sun's true longitude in radians [0, 2*PI) at a given Julian Day (UTC).
 * Jean Meeus, Astronomical Algorithms, Ch. 25.
 */
function sunLongitudeRad(jdn) {
  const T = (jdn - 2451545.0) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = L0 + DL;
  L = L * dr;
  L = L - PI * 2 * INT(L / (PI * 2));
  return L;
}

/** Major solar term index (0..11) at midnight of local day `dayNumber`. */
function getSunLongitude(dayNumber, timeZone = VN_TIMEZONE) {
  return INT((sunLongitudeRad(dayNumber - 0.5 - timeZone / 24) / PI) * 6);
}

/** Exact sun longitude in degrees [0, 360) for a given Julian Day (UTC). */
function sunLongitudeDeg(jdUtc) {
  const deg = (sunLongitudeRad(jdUtc) * 180) / PI;
  return ((deg % 360) + 360) % 360;
}

/** Find start day (JDN) of lunar month 11 containing Winter Solstice. */
function getLunarMonth11(yy, timeZone = VN_TIMEZONE) {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = INT(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  const sunLong = getSunLongitude(nm, timeZone);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

/** Find offset (1..14) of the leap month following lunar month 11 at JDN `a11`. */
function getLeapMonthOffset(a11, timeZone = VN_TIMEZONE) {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last = 0;
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

/**
 * Convert solar date (dd, mm, yy) to Vietnamese lunar date.
 * Always defaults to UTC+7 (VN_TIMEZONE).
 */
function convertSolar2Lunar(dd, mm, yy, timeZone = VN_TIMEZONE) {
  const dayNumber = jdFromDate(dd, mm, yy);
  let monthK = INT((dayNumber - 2415021.076998695) / 29.530588853) + 1;
  let monthStart = getNewMoonDay(monthK, timeZone);
  while (monthStart > dayNumber) {
    monthK -= 1;
    monthStart = getNewMoonDay(monthK, timeZone);
  }
  while (getNewMoonDay(monthK + 1, timeZone) <= dayNumber) {
    monthK += 1;
    monthStart = getNewMoonDay(monthK, timeZone);
  }
  let a11 = getLunarMonth11(yy, timeZone);
  let b11 = a11;
  let lunarYear;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, timeZone);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, timeZone);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let lunarLeap = false;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) {
        lunarLeap = true;
      }
    }
  }
  if (lunarMonth > 12) {
    lunarMonth = lunarMonth - 12;
  }
  if (lunarMonth >= 11 && diff < 4) {
    lunarYear -= 1;
  }

  // Compute actual length (29 or 30 days) of this lunar month
  const nextMonthStart = getNewMoonDay(
    INT((monthStart - 2415021.076998695) / 29.530588853 + 0.5) + 1,
    timeZone
  );
  const monthDays = nextMonthStart - monthStart;

  return {
    day: lunarDay,
    month: lunarMonth,
    year: lunarYear,
    isLeap: lunarLeap,
    jd: dayNumber,
    monthDays,
  };
}

/**
 * Find the leap month number (1..12) of a given lunar year, or 0 if none.
 */
function getLeapMonthOfYear(lunarYear, timeZone = VN_TIMEZONE) {
  // Check month 11 of (lunarYear - 1) and month 11 of lunarYear
  const a11Prev = getLunarMonth11(lunarYear - 1, timeZone);
  const b11Prev = getLunarMonth11(lunarYear, timeZone);
  if (b11Prev - a11Prev > 365) {
    const leapDiff = getLeapMonthOffset(a11Prev, timeZone);
    // leapDiff 1 -> month 12 of lunarYear-1 (skip for lunarYear); 2 -> month 1; ... 11 -> month 10
    const m = leapDiff + 10;
    if (m >= 1 && m <= 12 && leapDiff >= 2) {
      return m > 12 ? m - 12 : m;
    }
    if (leapDiff >= 3) {
      const month = leapDiff - 2;
      if (month >= 1 && month <= 10) return month;
    }
  }
  // Check exact conversion via a11 of lunarYear -> covers leap month 11 and 12 of lunarYear
  const a11Curr = getLunarMonth11(lunarYear, timeZone);
  const b11Curr = getLunarMonth11(lunarYear + 1, timeZone);
  if (b11Curr - a11Curr > 365) {
    const leapDiff = getLeapMonthOffset(a11Curr, timeZone);
    if (leapDiff === 1 || leapDiff === 2) {
      return leapDiff === 1 ? 11 : 12;
    }
  }
  // Verify accurately by scanning the start of lunar months in the lunar year
  const tet = convertLunar2Solar(1, 1, lunarYear, false, timeZone);
  if (tet) {
    let probeJd = tet.jd;
    for (let i = 0; i < 14; i++) {
      const sd = jdToDate(probeJd);
      const ln = convertSolar2Lunar(sd.day, sd.month, sd.year, timeZone);
      if (ln.year > lunarYear) break;
      if (ln.year === lunarYear && ln.isLeap) return ln.month;
      probeJd += ln.monthDays;
    }
  }
  return 0;
}

/**
 * Convert Vietnamese lunar date to solar date.
 * Returns `{ day, month, year, jd }` or `null` if invalid date/leap combination.
 */
function convertLunar2Solar(
  lunarDay,
  lunarMonth,
  lunarYear,
  lunarLeap = false,
  timeZone = VN_TIMEZONE
) {
  if (lunarMonth < 1 || lunarMonth > 12 || lunarDay < 1 || lunarDay > 30) {
    return null;
  }
  const leapFlag = lunarLeap ? 1 : 0;
  let a11;
  let b11;
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, timeZone);
    b11 = getLunarMonth11(lunarYear, timeZone);
  } else {
    a11 = getLunarMonth11(lunarYear, timeZone);
    b11 = getLunarMonth11(lunarYear + 1, timeZone);
  }
  const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  let off = lunarMonth - 11;
  if (off < 0) {
    off += 12;
  }
  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, timeZone);
    let leapMonth = leapOff - 2;
    if (leapMonth < 0) {
      leapMonth += 12;
    }
    if (leapFlag !== 0 && lunarMonth !== leapMonth) {
      return null;
    } else if (leapFlag !== 0 || off >= leapOff) {
      off += 1;
    }
  } else if (leapFlag !== 0) {
    return null;
  }
  const monthStart = getNewMoonDay(k + off, timeZone);
  const nextMonthStart = getNewMoonDay(k + off + 1, timeZone);
  const monthLength = nextMonthStart - monthStart;
  if (lunarDay > monthLength) {
    return null;
  }
  const jd = monthStart + lunarDay - 1;
  const solar = jdToDate(jd);
  return { ...solar, jd };
}

/**
 * Get the exact number of days (29 or 30) in a Vietnamese lunar month.
 * Returns 0 if the requested leap month does not exist in that year.
 */
function getLunarMonthLength(
  lunarMonth,
  lunarYear,
  lunarLeap = false,
  timeZone = VN_TIMEZONE
) {
  const first = convertLunar2Solar(1, lunarMonth, lunarYear, lunarLeap, timeZone);
  if (!first) return 0;
  const ln = convertSolar2Lunar(first.day, first.month, first.year, timeZone);
  return ln.monthDays;
}

/** Number of days in a Gregorian solar month (1..12). */
function getSolarMonthDays(month, year) {
  if (month === 2) {
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return isLeap ? 29 : 28;
  }
  if ([4, 6, 9, 11].includes(month)) return 30;
  return 31;
}

/** Weekday index: 0 = Chủ Nhật, 1 = Thứ Hai, ..., 6 = Thứ Bảy. */
function getWeekdayIndex(jd) {
  return (jd + 1) % 7;
}
const WEEKDAY_NAMES_VI = [
  'Chủ Nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
];
const WEEKDAY_SHORT_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

/** Current date-time components strictly in Vietnam timezone (UTC+7). */
function getNowInVietnam() {
  const vnMs = Date.now() + VN_TIMEZONE * 3600 * 1000;
  const d = new Date(vnMs);
  return {
    day: d.getUTCDate(),
    month: d.getUTCMonth() + 1,
    year: d.getUTCFullYear(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
  };
}

/** Add/subtract integer days to a solar date tuple safely. */
function addDays(day, month, year, delta) {
  const jd = jdFromDate(day, month, year) + delta;
  return { ...jdToDate(jd), jd };
}

/** Compare two solar tuples: -1 if a < b, 0 if equal, 1 if a > b. */
function compareSolar(a, b) {
  const ja = jdFromDate(a.day, a.month, a.year);
  const jb = jdFromDate(b.day, b.month, b.year);
  return ja < jb ? -1 : ja > jb ? 1 : 0;
}

/** Format dd/mm/yyyy with leading zeros. */
function formatSolarDate(day, month, year) {
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
}


// --- canChi.js ---
/**
 * LỊCH VIỆT PRO — Can Chi (Heavenly Stems & Earthly Branches), Ngũ Hành & Nạp Âm
 * Pure JS, zero React/RN dependencies.
 */
const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const CHI = [
  'Tý',
  'Sửu',
  'Dần',
  'Mão',
  'Thìn',
  'Tỵ',
  'Ngọ',
  'Mùi',
  'Thân',
  'Dậu',
  'Tuất',
  'Hợi',
];
const CON_GIAP = [
  'Chuột',
  'Trâu',
  'Hổ',
  'Mèo',
  'Rồng',
  'Rắn',
  'Ngựa',
  'Dê',
  'Khỉ',
  'Gà',
  'Chó',
  'Lợn',
];
const HOUR_RANGES = [
  '23:00–00:59',
  '01:00–02:59',
  '03:00–04:59',
  '05:00–06:59',
  '07:00–08:59',
  '09:00–10:59',
  '11:00–12:59',
  '13:00–14:59',
  '15:00–16:59',
  '17:00–18:59',
  '19:00–20:59',
  '21:00–22:59',
];

// 30 pairs of Lục Thập Hoa Giáp (index 0..59 mapped by Math.floor(sexagenary / 2))
const NAP_AM = [
  'Hải Trung Kim',
  'Lư Trung Hỏa',
  'Đại Lâm Mộc',
  'Lộ Bàng Thổ',
  'Kiếm Phong Kim',
  'Sơn Đầu Hỏa',
  'Giản Hạ Thủy',
  'Thành Đầu Thổ',
  'Bạch Lạp Kim',
  'Dương Liễu Mộc',
  'Tuyền Trung Thủy',
  'Ốc Thượng Thổ',
  'Tích Lịch Hỏa',
  'Tùng Bách Mộc',
  'Trường Lưu Thủy',
  'Sa Trung Kim',
  'Sơn Hạ Hỏa',
  'Bình Địa Mộc',
  'Bích Thượng Thổ',
  'Kim Bạch Kim',
  'Phú Đăng Hỏa',
  'Thiên Hà Thủy',
  'Đại Trạch Thổ',
  'Thoa Xuyến Kim',
  'Tang Đố Mộc',
  'Đại Khê Thủy',
  'Sa Trung Thổ',
  'Thiên Thượng Hỏa',
  'Thạch Lựu Mộc',
  'Đại Hải Thủy',
];
const NGU_HANH_CAN = ['Mộc', 'Mộc', 'Hỏa', 'Hỏa', 'Thổ', 'Thổ', 'Kim', 'Kim', 'Thủy', 'Thủy'];
const NGU_HANH_CHI = [
  'Thủy',
  'Thổ',
  'Mộc',
  'Mộc',
  'Thổ',
  'Hỏa',
  'Hỏa',
  'Thổ',
  'Kim',
  'Kim',
  'Thổ',
  'Thủy',
];

/** Positive modulo helper. */
function mod(n, m) {
  return ((n % m) + m) % m;
}

/** Get Can Chi of a lunar year. */
function getYearCanChi(lunarYear) {
  const canIndex = mod(lunarYear + 6, 10);
  const chiIndex = mod(lunarYear + 8, 12);
  return {
    canIndex,
    chiIndex,
    can: CAN[canIndex],
    chi: CHI[chiIndex],
    name: `${CAN[canIndex]} ${CHI[chiIndex]}`,
    conGiap: CON_GIAP[chiIndex],
    napAm: getNapAm(canIndex, chiIndex),
  };
}

/** Get Can Chi of a lunar month using Ngũ Hổ Độn rule. */
function getMonthCanChi(lunarMonth, lunarYear) {
  const yearCanIndex = mod(lunarYear + 6, 10);
  // Ngũ Hổ Độn: Giáp/Kỷ -> Bính Dần (2), Ất/Canh -> Mậu Dần (4), ...
  const canIndex = mod(yearCanIndex * 2 + lunarMonth + 1, 10);
  const chiIndex = mod(lunarMonth + 1, 12); // Month 1 = Dần (2)
  return {
    canIndex,
    chiIndex,
    can: CAN[canIndex],
    chi: CHI[chiIndex],
    name: `${CAN[canIndex]} ${CHI[chiIndex]}`,
    napAm: getNapAm(canIndex, chiIndex),
  };
}

/** Get Can Chi of a day from its Julian Day Number. */
function getDayCanChi(jd) {
  const canIndex = mod(jd + 9, 10);
  const chiIndex = mod(jd + 1, 12);
  return {
    canIndex,
    chiIndex,
    can: CAN[canIndex],
    chi: CHI[chiIndex],
    name: `${CAN[canIndex]} ${CHI[chiIndex]}`,
    napAm: getNapAm(canIndex, chiIndex),
    element: getElementFromNapAm(getNapAm(canIndex, chiIndex)),
  };
}

/**
 * Get earth-branch index (0=Tý .. 11=Hợi) for a given clock hour (0..23).
 */
function getHourChiIndex(hour) {
  const h = mod(Math.floor(hour), 24);
  if (h === 23 || h === 0) return 0; // Tý
  return Math.floor((h + 1) / 2);
}

/**
 * Get Can Chi of an hour using Ngũ Thử Độn rule.
 * If `changeDayAt23h` is true and clockHour === 23, uses jd + 1 for day stem.
 */
function getHourCanChi(jd, hour = 0, changeDayAt23h = true) {
  const effectiveJd = changeDayAt23h && hour === 23 ? jd + 1 : jd;
  const dayCanIndex = mod(effectiveJd + 9, 10);
  const chiIndex = getHourChiIndex(hour);
  // Ngũ Thử Độn: Giáp/Kỷ -> Giáp Tý (0), Ất/Canh -> Bính Tý (2), ...
  const canIndex = mod((dayCanIndex % 5) * 2 + chiIndex, 10);
  return {
    canIndex,
    chiIndex,
    can: CAN[canIndex],
    chi: CHI[chiIndex],
    name: `${CAN[canIndex]} ${CHI[chiIndex]}`,
    range: HOUR_RANGES[chiIndex],
  };
}

/** Get Lục Thập Hoa Giáp index (0..59) from canIndex & chiIndex. */
function getSexagenaryIndex(canIndex, chiIndex) {
  // Solve x ≡ canIndex (mod 10) and x ≡ chiIndex (mod 12)
  for (let i = 0; i < 60; i++) {
    if (i % 10 === mod(canIndex, 10) && i % 12 === mod(chiIndex, 12)) {
      return i;
    }
  }
  return 0;
}
function getNapAm(canIndex, chiIndex) {
  const idx = getSexagenaryIndex(canIndex, chiIndex);
  return NAP_AM[Math.floor(idx / 2)];
}
function getElementFromNapAm(napAm) {
  const parts = String(napAm || '').split(' ');
  return parts[parts.length - 1] || '';
}

/** Full Can Chi bundle for a given lunar date + jd + optional hour. */
function getFullCanChi(lunar, hour = 8, changeDayAt23h = true) {
  const effectiveJd = changeDayAt23h && hour === 23 ? lunar.jd + 1 : lunar.jd;
  return {
    year: getYearCanChi(lunar.year),
    month: getMonthCanChi(lunar.month, lunar.year),
    day: getDayCanChi(effectiveJd),
    hour: getHourCanChi(lunar.jd, hour, changeDayAt23h),
  };
}

/** Conflicting zodiac signs (Tứ hành xung / Lục xung) for a day's chiIndex. */
function getConflictingAges(dayChiIndex) {
  const opposite = mod(dayChiIndex + 6, 12);
  const triad1 = mod(dayChiIndex + 3, 12);
  const triad2 = mod(dayChiIndex + 9, 12);
  return {
    directClash: CHI[opposite],
    allClash: [CHI[opposite], CHI[triad1], CHI[triad2]],
  };
}

/**
 * Compute Vietnamese "tuổi mụ" (lunar age) from birth year and current year.
 */
function getTuoiMu(birthYear, currentYear) {
  if (!birthYear || !currentYear || birthYear > currentYear) return null;
  return currentYear - birthYear + 1;
}


// --- solarTerms.js ---
/**
 * LỊCH VIỆT PRO — 24 Solar Terms (Tiết Khí) calculated astronomically for UTC+7
 * Pure JS, zero React/RN dependencies.
 */

// Ordered starting from Xuân Phân (0° solar longitude) every 15°.
const SOLAR_TERMS_FROM_0 = [
  'Xuân phân', // 0°
  'Thanh minh', // 15°
  'Cốc vũ', // 30°
  'Lập hạ', // 45°
  'Tiểu mãn', // 60°
  'Mang chủng', // 75°
  'Hạ chí', // 90°
  'Tiểu thử', // 105°
  'Đại thử', // 120°
  'Lập thu', // 135°
  'Xử thử', // 150°
  'Bạch lộ', // 165°
  'Thu phân', // 180°
  'Hàn lộ', // 195°
  'Sương giáng', // 210°
  'Lập đông', // 225°
  'Tiểu tuyết', // 240°
  'Đại tuyết', // 255°
  'Đông chí', // 270°
  'Tiểu hàn', // 285°
  'Đại hàn', // 300°
  'Lập xuân', // 315°
  'Vũ thủy', // 330°
  'Kinh trập', // 345°
];
const SOLAR_TERM_DESC = {
  'Lập xuân': 'Bắt đầu mùa xuân, khí trời ấm dần.',
  'Vũ thủy': 'Thời tiết ẩm hơn, xuất hiện mưa xuân.',
  'Kinh trập': 'Sấm xuân rền vang, côn trùng thức giấc.',
  'Xuân phân': 'Ngày và đêm dài bằng nhau, giữa xuân.',
  'Thanh minh': 'Trời trong sáng, dịp tảo mộ truyền thống.',
  'Cốc vũ': 'Mưa rào mùa xuân nuôi dưỡng mùa màng.',
  'Lập hạ': 'Bắt đầu mùa hè, ngày dài hơn đêm.',
  'Tiểu mãn': 'Lúa chiêm bắt đầu chắc hạt.',
  'Mang chủng': 'Vào vụ thu hoạch và gieo cấy mới.',
  'Hạ chí': 'Ngày dài nhất trong năm.',
  'Tiểu thử': 'Bắt đầu đợt nắng nóng đầu hè.',
  'Đại thử': 'Cao điểm nắng nóng trong năm.',
  'Lập thu': 'Bắt đầu mùa thu, tiết trời dịu dần.',
  'Xử thử': 'Cái nóng mùa hè dần lui.',
  'Bạch lộ': 'Sương sớm bắt đầu đọng trắng.',
  'Thu phân': 'Ngày và đêm cân bằng, giữa thu.',
  'Hàn lộ': 'Sương thu trở lạnh hơn.',
  'Sương giáng': 'Tiết cuối thu, se lạnh rõ rệt.',
  'Lập đông': 'Bắt đầu mùa đông.',
  'Tiểu tuyết': 'Trời rét nhẹ, phương Bắc có tuyết đầu mùa.',
  'Đại tuyết': 'Thời tiết lạnh sâu.',
  'Đông chí': 'Đêm dài nhất trong năm.',
  'Tiểu hàn': 'Bắt đầu đợt rét đậm.',
  'Đại hàn': 'Tiết lạnh nhất của chu kỳ năm.',
};

/** Get the solar term active on solar date (dd, mm, yy) in Vietnam time (UTC+7). */
function getSolarTermForDate(dd, mm, yy, timeZone = VN_TIMEZONE) {
  const jdMidnightUtc = jdFromDate(dd, mm, yy) - 0.5 - timeZone / 24;
  const jdNoonUtc = jdMidnightUtc + 0.5;
  const degStart = sunLongitudeDeg(jdMidnightUtc);
  const degEnd = sunLongitudeDeg(jdMidnightUtc + 1);
  const idxStart = Math.floor(degStart / 15) % 24;
  const idxEnd = Math.floor(degEnd / 15) % 24;
  const isTransition = idxStart !== idxEnd;

  if (!isTransition) {
    const idx = Math.floor(sunLongitudeDeg(jdNoonUtc) / 15) % 24;
    const name = SOLAR_TERMS_FROM_0[idx];
    return {
      index: idx,
      name,
      description: SOLAR_TERM_DESC[name] || '',
      isTransitionDay: false,
      transitionTime: null,
    };
  }

  // Binary search exact crossing moment inside the Vietnam day
  const targetDeg = idxEnd * 15;
  let lo = jdMidnightUtc;
  let hi = jdMidnightUtc + 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    const d = sunLongitudeDeg(mid);
    const diff = ((d - targetDeg + 540) % 360) - 180;
    if (diff < 0) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const vnJd = (lo + hi) / 2 + 0.5 + timeZone / 24;
  const frac = vnJd - Math.floor(vnJd);
  const totalMinutes = Math.round(frac * 24 * 60) % (24 * 60);
  const hh = Math.floor(totalMinutes / 60);
  const min = totalMinutes % 60;
  const name = SOLAR_TERMS_FROM_0[idxEnd];

  return {
    index: idxEnd,
    name,
    description: SOLAR_TERM_DESC[name] || '',
    isTransitionDay: true,
    transitionTime: `${String(hh).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
  };
}

/** Find all 24 solar term transition dates in a solar year (UTC+7). */
function getYearSolarTerms(solarYear, timeZone = VN_TIMEZONE) {
  const results = [];
  const startJd = jdFromDate(1, 1, solarYear);
  const endJd = jdFromDate(31, 12, solarYear);
  for (let jd = startJd; jd <= endJd; jd++) {
    const d = jdToDate(jd);
    const term = getSolarTermForDate(d.day, d.month, d.year, timeZone);
    if (term.isTransitionDay) {
      results.push({
        ...d,
        jd,
        name: term.name,
        transitionTime: term.transitionTime,
        description: term.description,
      });
    }
  }
  return results;
}


// --- astrology.js ---
/**
 * LỊCH VIỆT PRO — Traditional Vietnamese Astrology (Hoàng/Hắc Đạo, 12 Trực, 28 Tú, Hướng xuất hành)
 * Note: Displayed with <ReferenceBadge /> ("Thông tin tham khảo theo quan niệm dân gian").
 * Pure JS, zero React/RN dependencies.
 */
const HOANG_DAO_STARS = [
  'Thanh Long',
  'Minh Đường',
  'Thiên Hình',
  'Chu Tước',
  'Kim Quỹ',
  'Thiên Đức',
  'Bạch Hổ',
  'Ngọc Đường',
  'Thiên Lao',
  'Huyền Vũ',
  'Tư Mệnh',
  'Câu Trận',
];

const GOOD_STAR_INDICES = new Set([0, 1, 4, 5, 7, 10]); // 6 Hoàng Đạo stars

// Starting Earth Branch index (0=Tý) of Thanh Long for each lunar month (1..12)
// Traditional rule: Tý/Ngọ (11,5)->Thân(8); Sửu/Mùi (12,6)->Tuất(10); Dần/Thân (1,7)->Tý(0);
// Mão/Dậu (2,8)->Dần(2); Thìn/Tuất (3,9)->Thìn(4); Tỵ/Hợi (4,10)->Ngọ(6)
const MONTH_THANH_LONG_START = [
  0, // month 1 (Dần) -> Tý
  2, // month 2 (Mão) -> Dần
  4, // month 3 (Thìn) -> Thìn
  6, // month 4 (Tỵ) -> Ngọ
  8, // month 5 (Ngọ) -> Thân
  10, // month 6 (Mùi) -> Tuất
  0, // month 7 (Thân) -> Tý
  2, // month 8 (Dậu) -> Dần
  4, // month 9 (Tuất) -> Thìn
  6, // month 10 (Hợi) -> Ngọ
  8, // month 11 (Tý) -> Thân
  10, // month 12 (Sửu) -> Tuất
];

// Starting hour branch (Thanh Long) for each day branch
// Tý/Ngọ->Thân(8), Sửu/Mùi->Tuất(10), Dần/Thân->Tý(0), Mão/Dậu->Dần(2), Thìn/Tuất->Thìn(4), Tỵ/Hợi->Ngọ(6)
const DAY_HOUR_THANH_LONG_OFFSET = [8, 10, 0, 2, 4, 6, 8, 10, 0, 2, 4, 6];
const TWELVE_TRUC = [
  { name: 'Kiến', quality: 'Bình', hint: 'Nên khai trương nhỏ, xuất hành; thận trọng động thổ lớn.' },
  { name: 'Trừ', quality: 'Tốt', hint: 'Tốt cho dọn dẹp, chữa bệnh, giải trừ việc cũ.' },
  { name: 'Mãn', quality: 'Tốt', hint: 'Thuận lợi cầu tài, khai trương, sum họp.' },
  { name: 'Bình', quality: 'Bình', hint: 'Ngày ôn hòa, thích hợp công việc thường nhật.' },
  { name: 'Định', quality: 'Tốt', hint: 'Thuận lợi ký kết, an cư, định ước.' },
  { name: 'Chấp', quality: 'Bình', hint: 'Thích hợp giữ gìn nề nếp, xây sửa nhỏ.' },
  { name: 'Phá', quality: 'Xấu', hint: 'Thận trọng cưới hỏi, khai trương; hợp tháo dỡ, sửa cũ.' },
  { name: 'Nguy', quality: 'Xấu', hint: 'Nên giữ an toàn, hạn chế mạo hiểm, đi xa.' },
  { name: 'Thành', quality: 'Tốt', hint: 'Rất tốt để hoàn thành việc lớn, nhập học, khai trương.' },
  { name: 'Thu', quality: 'Tốt', hint: 'Tốt cho thu hoạch, cất giữ, tích lũy.' },
  { name: 'Khai', quality: 'Tốt', hint: 'Thuận lợi mở đầu, khai trương, cưới hỏi.' },
  { name: 'Bế', quality: 'Xấu', hint: 'Hợp tu bổ, nghỉ ngơi; hạn chế khởi sự lớn.' },
];
const TWENTY_EIGHT_MANSIONS = [
  { name: 'Giác', quality: 'Tốt' },
  { name: 'Cang', quality: 'Xấu' },
  { name: 'Đê', quality: 'Xấu' },
  { name: 'Phòng', quality: 'Tốt' },
  { name: 'Tâm', quality: 'Xấu' },
  { name: 'Vĩ', quality: 'Tốt' },
  { name: 'Cơ', quality: 'Tốt' },
  { name: 'Đẩu', quality: 'Tốt' },
  { name: 'Ngưu', quality: 'Xấu' },
  { name: 'Nữ', quality: 'Xấu' },
  { name: 'Hư', quality: 'Xấu' },
  { name: 'Nguy', quality: 'Xấu' },
  { name: 'Thất', quality: 'Tốt' },
  { name: 'Bích', quality: 'Tốt' },
  { name: 'Khuê', quality: 'Xấu' },
  { name: 'Lâu', quality: 'Tốt' },
  { name: 'Vị', quality: 'Tốt' },
  { name: 'Mão', quality: 'Xấu' },
  { name: 'Tất', quality: 'Tốt' },
  { name: 'Chủy', quality: 'Xấu' },
  { name: 'Sâm', quality: 'Tốt' },
  { name: 'Tỉnh', quality: 'Tốt' },
  { name: 'Quỷ', quality: 'Xấu' },
  { name: 'Lưu', quality: 'Xấu' },
  { name: 'Tinh', quality: 'Xấu' },
  { name: 'Trương', quality: 'Tốt' },
  { name: 'Dực', quality: 'Xấu' },
  { name: 'Chẩn', quality: 'Tốt' },
];

// Directions by day's Heavenly Stem (Giáp..Quý)
const HY_THAN = [
  'Đông Bắc',
  'Tây Bắc',
  'Tây Nam',
  'Chính Nam',
  'Đông Nam',
  'Đông Bắc',
  'Tây Bắc',
  'Tây Nam',
  'Chính Nam',
  'Đông Nam',
];

const TAI_THAN = [
  'Đông Nam',
  'Đông Nam',
  'Chính Đông',
  'Chính Đông',
  'Chính Bắc',
  'Chính Nam',
  'Tây Nam',
  'Tây Nam',
  'Chính Tây',
  'Tây Bắc',
];

/** Determine whether a day is Hoàng Đạo, Hắc Đạo, or Bình thường. */
function getDayQuality(lunarMonth, jd) {
  const { chiIndex } = getDayCanChi(jd);
  const start = MONTH_THANH_LONG_START[mod(lunarMonth - 1, 12)];
  const starIdx = mod(chiIndex - start, 12);
  const isHoangDao = GOOD_STAR_INDICES.has(starIdx);
  return {
    starName: HOANG_DAO_STARS[starIdx],
    isHoangDao,
    label: isHoangDao ? 'Hoàng Đạo' : 'Hắc Đạo',
    type: isHoangDao ? 'good' : 'bad',
  };
}

/** Get 12 hours of the day with Hoàng Đạo / Hắc Đạo status. */
function getDayHoursInfo(jd) {
  const { chiIndex: dayChi } = getDayCanChi(jd);
  const start = DAY_HOUR_THANH_LONG_OFFSET[dayChi];
  return CHI.map((chiName, hourIdx) => {
    const starIdx = mod(hourIdx - start, 12);
    const isHoangDao = GOOD_STAR_INDICES.has(starIdx);
    return {
      chiIndex: hourIdx,
      chiName,
      range: HOUR_RANGES[hourIdx],
      starName: HOANG_DAO_STARS[starIdx],
      isHoangDao,
    };
  });
}

/** Get 12 Trực (Thập Nhị Kiến Trừ) for a day. */
function getDayTruc(lunarMonth, jd) {
  const { chiIndex: dayChi } = getDayCanChi(jd);
  const monthChi = mod(lunarMonth + 1, 12); // Month 1 = Dần (2)
  const trucIdx = mod(dayChi - monthChi, 12);
  return { index: trucIdx, ...TWELVE_TRUC[trucIdx] };
}

/** Get Nhị Thập Bát Tú mansion for a Julian Day Number. */
function getDayMansion(jd) {
  // Reference alignment: 2000-01-01 (JD 2451545) -> Khuê/Chẩn cycle anchored consistently
  const idx = mod(jd + 11, 28);
  return { index: idx, ...TWENTY_EIGHT_MANSIONS[idx] };
}

/** Travel directions (Hỷ thần & Tài thần) based on day's Heavenly Stem. */
function getTravelDirections(jd) {
  const { canIndex } = getDayCanChi(jd);
  return {
    hyThan: HY_THAN[canIndex],
    taiThan: TAI_THAN[canIndex],
  };
}

/** Convenience wrapper returning all traditional folk day details. */
function getDayAstrology(lunar) {
  const dayQuality = getDayQuality(lunar.month, lunar.jd);
  const truc = getDayTruc(lunar.month, lunar.jd);
  const mansion = getDayMansion(lunar.jd);
  const directions = getTravelDirections(lunar.jd);
  const hours = getDayHoursInfo(lunar.jd);
  const goodHours = hours.filter((h) => h.isHoangDao);
  return {
    dayQuality,
    truc,
    mansion,
    directions,
    hours,
    goodHours,
  };
}


// --- auspiciousRules.js ---
/**
 * LỊCH VIỆT PRO — Traditional Auspicious Day Reference (Xem ngày cưới & làm nhà)
 * IMPORTANT: Strictly informational reference based on traditional Vietnamese calendar customs.
 * Pure JS, zero React/RN dependencies.
 */



// Traditional Tam Nương days (3, 7, 13, 18, 22, 27 lunar)
const TAM_NUONG = new Set([3, 7, 13, 18, 22, 27]);
// Traditional Nguyệt Kỵ days (5, 14, 23 lunar)
const NGUYET_KY = new Set([5, 14, 23]);

// Traditional Kim Lâu check on tuổi mụ: remainder mod 9 in {1, 3, 6, 8}
function checkKimLau(birthYear, targetYear) {
  if (!birthYear || !targetYear || birthYear > targetYear) return null;
  const tuoiMu = targetYear - birthYear + 1;
  const rem = mod(tuoiMu, 9);
  const labels = {
    1: 'Kim Lâu Thân',
    3: 'Kim Lâu Thê',
    6: 'Kim Lâu Tử',
    8: 'Kim Lâu Lục Súc',
  };
  return {
    tuoiMu,
    isKimLau: Boolean(labels[rem]),
    detail: labels[rem] || 'Không phạm Kim Lâu (theo phép tính dân gian)',
  };
}

// Traditional Hoang Ốc 6-cycle (starting at age 10 = Nhất Cát)
const HOANG_OC_NAMES = [
  { name: 'Nhất Cát', good: true },
  { name: 'Nhì Nghi', good: true },
  { name: 'Tam Địa Sát', good: false },
  { name: 'Tứ Tấn Tài', good: true },
  { name: 'Ngũ Thọ Tử', good: false },
  { name: 'Lục Hoang Ốc', good: false },
];
function checkHoangOc(birthYear, targetYear) {
  if (!birthYear || !targetYear || birthYear > targetYear) return null;
  const tuoiMu = targetYear - birthYear + 1;
  const tens = Math.floor(tuoiMu / 10);
  const ones = tuoiMu % 10;
  const idx = mod(tens - 1 + ones, 6);
  const item = HOANG_OC_NAMES[idx];
  return {
    tuoiMu,
    name: item.name,
    isGood: item.good,
  };
}

// Traditional Tam Tai years by zodiac branch
const TAM_TAI_GROUPS = [
  { group: [8, 0, 4], bad: [2, 3, 4] }, // Thân, Tý, Thìn -> Dần, Mão, Thìn
  { group: [2, 6, 10], bad: [8, 9, 10] }, // Dần, Ngọ, Tuất -> Thân, Dậu, Tuất
  { group: [5, 9, 1], bad: [11, 0, 1] }, // Tỵ, Dậu, Sửu -> Hợi, Tý, Sửu
  { group: [11, 3, 7], bad: [5, 6, 7] }, // Hợi, Mão, Mùi -> Tỵ, Ngọ, Mùi
];
function checkTamTai(birthYear, targetYear) {
  if (!birthYear || !targetYear) return null;
  const bChi = getYearCanChi(birthYear).chiIndex;
  const tChi = getYearCanChi(targetYear).chiIndex;
  const match = TAM_TAI_GROUPS.find((g) => g.group.includes(bChi));
  const isTamTai = match ? match.bad.includes(tChi) : false;
  return {
    isTamTai,
    detail: isTamTai ? 'Năm nằm trong hạn Tam Tai (tham khảo)' : 'Không phạm Tam Tai (tham khảo)',
  };
}

/**
 * Score & filter candidate days inside a solar month for a specific purpose.
 * purpose: 'wedding' | 'groundbreaking' | 'move_in'
 */
function evaluateMonthDays(month, year, purpose = 'wedding', birthYear = null) {
  const totalDays = getSolarMonthDays(month, year);
  const results = [];
  const birthChi = birthYear ? getYearCanChi(birthYear).chiIndex : null;

  for (let day = 1; day <= totalDays; day++) {
    const lunar = convertSolar2Lunar(day, month, year);
    const dayCC = getDayCanChi(lunar.jd);
    const astro = getDayAstrology(lunar);
    const reasons = [];
    const cautions = [];
    let score = 50;

    if (astro.dayQuality.isHoangDao) {
      score += 25;
      reasons.push(`Ngày ${astro.dayQuality.starName} (Hoàng Đạo)`);
    } else {
      score -= 15;
      cautions.push(`Ngày ${astro.dayQuality.starName} (Hắc Đạo)`);
    }

    if (TAM_NUONG.has(lunar.day)) {
      score -= 22;
      cautions.push('Ngày Tam Nương (dân gian thường kiêng)');
    }
    if (NGUYET_KY.has(lunar.day)) {
      score -= 20;
      cautions.push('Ngày Nguyệt Kỵ (mùng 5, 14, 23)');
    }

    if (purpose === 'wedding') {
      if (['Khai', 'Thành', 'Định', 'Mãn'].includes(astro.truc.name)) {
        score += 18;
        reasons.push(`Trực ${astro.truc.name} thuận lợi hỷ sự`);
      } else if (['Phá', 'Nguy', 'Bế'].includes(astro.truc.name)) {
        score -= 15;
        cautions.push(`Trực ${astro.truc.name} ít được chọn cho cưới hỏi`);
      }
      if (astro.mansion.quality === 'Tốt') {
        score += 8;
        reasons.push(`Sao ${astro.mansion.name} (cát)`);
      }
    } else if (purpose === 'groundbreaking') {
      if (['Thành', 'Định', 'Khai', 'Mãn', 'Thu'].includes(astro.truc.name)) {
        score += 18;
        reasons.push(`Trực ${astro.truc.name} hợp khởi công, động thổ`);
      } else if (['Phá', 'Nguy', 'Bế'].includes(astro.truc.name)) {
        score -= 18;
        cautions.push(`Trực ${astro.truc.name} nên cân nhắc khi động thổ`);
      }
      if (astro.mansion.quality === 'Tốt') {
        score += 8;
        reasons.push(`Sao ${astro.mansion.name} (cát)`);
      }
    } else if (purpose === 'move_in') {
      if (['Định', 'Thành', 'Khai', 'Mãn', 'Trừ'].includes(astro.truc.name)) {
        score += 18;
        reasons.push(`Trực ${astro.truc.name} hợp nhập trạch, an cư`);
      } else if (['Phá', 'Nguy', 'Bế'].includes(astro.truc.name)) {
        score -= 16;
        cautions.push(`Trực ${astro.truc.name} ít dùng cho nhập trạch`);
      }
      if (astro.mansion.quality === 'Tốt') {
        score += 8;
        reasons.push(`Sao ${astro.mansion.name} (cát)`);
      }
    }

    if (birthChi !== null) {
      if (mod(dayCC.chiIndex + 6, 12) === birthChi) {
        score -= 25;
        cautions.push(`Ngày ${dayCC.chi} xung trực tiếp với tuổi`);
      } else {
        score += 6;
        reasons.push('Không lục xung trực tiếp với tuổi');
      }
    }

    score = Math.max(0, Math.min(100, score));
    let rating = 'Bình thường';
    if (score >= 78) rating = 'Rất tốt (tham khảo)';
    else if (score >= 62) rating = 'Khá tốt (tham khảo)';
    else if (score < 42) rating = 'Nên cân nhắc';

    results.push({
      solar: { day, month, year },
      weekday: WEEKDAY_NAMES_VI[getWeekdayIndex(lunar.jd)],
      lunar,
      dayCanChi: dayCC.name,
      score,
      rating,
      isRecommended: score >= 62,
      reasons,
      cautions,
      goodHours: astro.goodHours.slice(0, 4),
      directions: astro.directions,
    });
  }

  return results;
}


// --- recurrence.js ---
/**
 * LỊCH VIỆT PRO — Lunar/Solar Event Recurrence & Next-Occurrences Calculator
 * Explicitly handles:
 *  - Day 30 of a 29-day lunar month (`shortMonthRule`: 'prev_day' | 'next_day')
 *  - Leap months (`isLeapMonth`: true vs false; falls back to main month if year has no matching leap month)
 *  - Feb 29 solar birthdays on non-leap years (uses Feb 28 by default)
 *
 * Pure JS, zero React/RN dependencies.
 */

/**
 * Resolve a single event's solar date in a target year.
 * For lunar events, `targetYear` is the LUNAR year.
 * For solar events, `targetYear` is the SOLAR year.
 */
function resolveOccurrenceInYear(event, targetYear) {
  if (!event || !event.day || !event.month) return null;

  if (event.calendarType === 'solar') {
    const maxDay = getSolarMonthDays(event.month, targetYear);
    const day = Math.min(event.day, maxDay);
    return {
      day,
      month: event.month,
      year: targetYear,
      jd: jdFromDate(day, event.month, targetYear),
      adjustedNote: day !== event.day ? 'Năm không nhuận, tự điều chỉnh về ngày 28/02' : null,
    };
  }

  // Lunar event
  const wantLeap = Boolean(event.isLeapMonth);
  let useLeap = wantLeap;
  let adjustedNote = null;

  let monthLen = getLunarMonthLength(event.month, targetYear, useLeap);
  if (monthLen === 0 && wantLeap) {
    // Target lunar year does not have that leap month -> fall back to main month
    useLeap = false;
    monthLen = getLunarMonthLength(event.month, targetYear, false);
    adjustedNote = `Năm ${targetYear} không có tháng ${event.month} nhuận, hiển thị tháng chính`;
  }
  if (monthLen === 0) return null;

  if (event.day > monthLen) {
    // Day 30 in a 29-day lunar month
    const rule = event.shortMonthRule === 'next_day' ? 'next_day' : 'prev_day';
    const base29 = convertLunar2Solar(monthLen, event.month, targetYear, useLeap);
    if (!base29) return null;
    if (rule === 'next_day') {
      const next = addDays(base29.day, base29.month, base29.year, 1);
      return {
        ...next,
        lunarDay: 1,
        lunarMonth: event.month === 12 ? 1 : event.month + 1,
        lunarYear: event.month === 12 ? targetYear + 1 : targetYear,
        adjustedNote: `Tháng ${event.month} năm ${targetYear} chỉ có ${monthLen} ngày, tự chuyển sang mùng 1 tháng sau`,
      };
    }
    return {
      ...base29,
      lunarDay: monthLen,
      lunarMonth: event.month,
      lunarYear: targetYear,
      lunarLeap: useLeap,
      adjustedNote: adjustedNote || `Tháng ${event.month} năm ${targetYear} chỉ có ${monthLen} ngày, tự lùi về ngày ${monthLen}`,
    };
  }

  const solar = convertLunar2Solar(event.day, event.month, targetYear, useLeap);
  if (!solar) return null;
  return {
    ...solar,
    lunarDay: event.day,
    lunarMonth: event.month,
    lunarYear: targetYear,
    lunarLeap: useLeap,
    adjustedNote,
  };
}

/**
 * Get the next `count` upcoming solar occurrences on or after `fromSolar`.
 */
function getNextOccurrences(event, fromSolar, count = 3) {
  if (!event || !fromSolar) return [];
  const results = [];
  const isYearly = event.repeatYearly !== false;

  if (!isYearly && event.year) {
    const occ = resolveOccurrenceInYear(event, event.year);
    if (occ && compareSolar(occ, fromSolar) >= 0) {
      results.push({
        ...occ,
        daysUntil: occ.jd - jdFromDate(fromSolar.day, fromSolar.month, fromSolar.year),
      });
    }
    return results;
  }

  const fromJd = jdFromDate(fromSolar.day, fromSolar.month, fromSolar.year);
  const startYear =
    event.calendarType === 'lunar'
      ? convertSolar2Lunar(fromSolar.day, fromSolar.month, fromSolar.year).year - 1
      : fromSolar.year;

  for (let y = startYear; y <= startYear + count + 2 && results.length < count; y++) {
    const occ = resolveOccurrenceInYear(event, y);
    if (occ && occ.jd >= fromJd) {
      results.push({
        ...occ,
        targetYear: y,
        daysUntil: occ.jd - fromJd,
      });
    }
  }
  return results;
}

/** Compute next occurrence right away (shortcut). */
function getNextOccurrence(event, fromSolar) {
  return getNextOccurrences(event, fromSolar, 1)[0] || null;
}

/** Days remaining until the next Vietnamese Tết Nguyên Đán (01/01 Lunar). */
function getNextTetCountdown(fromSolar) {
  const fromJd = jdFromDate(fromSolar.day, fromSolar.month, fromSolar.year);
  const lunar = convertSolar2Lunar(fromSolar.day, fromSolar.month, fromSolar.year);
  let targetYear = lunar.year;
  let tetSolar = convertLunar2Solar(1, 1, targetYear, false);
  if (!tetSolar || tetSolar.jd < fromJd) {
    targetYear += 1;
    tetSolar = convertLunar2Solar(1, 1, targetYear, false);
  }
  return {
    lunarYear: targetYear,
    solar: tetSolar,
    daysUntil: tetSolar.jd - fromJd,
    isTetDay: tetSolar.jd === fromJd,
  };
}


// --- holidaysVn.js ---
/**
 * LỊCH VIỆT PRO — Vietnamese Holidays & Commemorations (Solar & Lunar)
 */
const SOLAR_HOLIDAYS = [
  { day: 1, month: 1, name: 'Tết Dương Lịch', type: 'national', desc: 'Ngày đầu năm mới theo dương lịch.' },
  { day: 3, month: 2, name: 'Ngày thành lập Đảng CSVN', type: 'commemoration', desc: 'Kỷ niệm 03/02/1930.' },
  { day: 14, month: 2, name: 'Lễ Tình Nhân (Valentine)', type: 'cultural', desc: 'Ngày trao gửi yêu thương.' },
  { day: 27, month: 2, name: 'Ngày Thầy thuốc Việt Nam', type: 'commemoration', desc: 'Tri ân đội ngũ y bác sĩ.' },
  { day: 8, month: 3, name: 'Quốc tế Phụ nữ', type: 'cultural', desc: 'Tôn vinh phụ nữ toàn cầu.' },
  { day: 26, month: 3, name: 'Ngày thành lập Đoàn TNCS HCM', type: 'commemoration', desc: 'Ngày hội tuổi trẻ Việt Nam.' },
  { day: 30, month: 4, name: 'Giải phóng miền Nam', type: 'national', desc: 'Ngày Thống nhất đất nước (30/04/1975).' },
  { day: 1, month: 5, name: 'Quốc tế Lao động', type: 'national', desc: 'Ngày hội của người lao động.' },
  { day: 19, month: 5, name: 'Ngày sinh Chủ tịch Hồ Chí Minh', type: 'commemoration', desc: 'Kỷ niệm 19/05/1890.' },
  { day: 1, month: 6, name: 'Quốc tế Thiếu nhi', type: 'cultural', desc: 'Ngày vui của trẻ em.' },
  { day: 28, month: 6, name: 'Ngày Gia đình Việt Nam', type: 'cultural', desc: 'Đề cao giá trị mái ấm gia đình.' },
  { day: 27, month: 7, name: 'Ngày Thương binh - Liệt sĩ', type: 'commemoration', desc: 'Tưởng nhớ, tri ân người có công.' },
  { day: 19, month: 8, name: 'Cách mạng Tháng Tám thành công', type: 'commemoration', desc: 'Kỷ niệm 19/08/1945.' },
  { day: 2, month: 9, name: 'Quốc khánh Việt Nam', type: 'national', desc: 'Kỷ niệm 02/09/1945.' },
  { day: 10, month: 10, name: 'Ngày Giải phóng Thủ đô', type: 'commemoration', desc: 'Kỷ niệm 10/10/1954.' },
  { day: 13, month: 10, name: 'Ngày Doanh nhân Việt Nam', type: 'commemoration', desc: 'Tôn vinh cộng đồng doanh nhân.' },
  { day: 20, month: 10, name: 'Ngày Phụ nữ Việt Nam', type: 'cultural', desc: 'Tôn vinh người phụ nữ Việt Nam.' },
  { day: 20, month: 11, name: 'Ngày Nhà giáo Việt Nam', type: 'cultural', desc: 'Tri ân thầy cô giáo.' },
  { day: 22, month: 12, name: 'Ngày thành lập QĐND Việt Nam', type: 'commemoration', desc: 'Ngày hội Quốc phòng toàn dân.' },
  { day: 24, month: 12, name: 'Đêm Giáng sinh (Noel)', type: 'cultural', desc: 'Lễ vọng Giáng sinh.' },
];
const LUNAR_HOLIDAYS = [
  { day: 1, month: 1, name: 'Tết Nguyên Đán (Mùng 1)', type: 'national', desc: 'Ngày đầu năm mới âm lịch — sum họp gia đình.' },
  { day: 2, month: 1, name: 'Mùng 2 Tết', type: 'national', desc: 'Tết mẹ, chúc Tết họ hàng.' },
  { day: 3, month: 1, name: 'Mùng 3 Tết', type: 'national', desc: 'Tết thầy, lễ hóa vàng truyền thống.' },
  { day: 15, month: 1, name: 'Tết Nguyên Tiêu (Rằm tháng Giêng)', type: 'traditional', desc: 'Lễ rằm đầu năm cầu bình an.' },
  { day: 3, month: 3, name: 'Tết Hàn Thực', type: 'traditional', desc: 'Làm bánh trôi, bánh chay dâng tổ tiên.' },
  { day: 10, month: 3, name: 'Giỗ Tổ Hùng Vương', type: 'national', desc: 'Uống nước nhớ nguồn, tri ân các Vua Hùng.' },
  { day: 15, month: 4, name: 'Lễ Phật Đản', type: 'traditional', desc: 'Kỷ niệm ngày Đức Phật đản sinh.' },
  { day: 5, month: 5, name: 'Tết Đoan Ngọ', type: 'traditional', desc: 'Tết diệt sâu bọ, ăn rượu nếp, trái cây.' },
  { day: 7, month: 7, name: 'Lễ Thất Tịch', type: 'cultural', desc: 'Ngày Ngưu Lang – Chức Nữ theo truyền thuyết.' },
  { day: 15, month: 7, name: 'Lễ Vu Lan (Rằm tháng Bảy)', type: 'traditional', desc: 'Mùa báo hiếu cha mẹ & xá tội vong nhân.' },
  { day: 15, month: 8, name: 'Tết Trung Thu', type: 'traditional', desc: 'Tết đoàn viên & phá cỗ trông trăng của thiếu nhi.' },
  { day: 9, month: 9, name: 'Tết Trùng Cửu', type: 'traditional', desc: 'Ngày hướng về sức khỏe và trường thọ.' },
  { day: 10, month: 10, name: 'Tết Cơm Mới (Thường Tân)', type: 'traditional', desc: 'Cúng gạo mới, tạ ơn đất trời mùa màng.' },
  { day: 23, month: 12, name: 'Ông Công Ông Táo', type: 'traditional', desc: 'Tiễn Táo quân về trời, dọn dẹp đón Tết.' },
];
function getHolidaysForDay(solar, lunar) {
  const result = [];
  for (const h of SOLAR_HOLIDAYS) {
    if (h.day === solar.day && h.month === solar.month) {
      result.push({ ...h, calendarType: 'solar' });
    }
  }
  if (!lunar.isLeap) {
    for (const h of LUNAR_HOLIDAYS) {
      if (h.day === lunar.day && h.month === lunar.month) {
        result.push({ ...h, calendarType: 'lunar' });
      }
    }
    if (lunar.day === 1 && lunar.month !== 1) {
      result.push({ day: 1, month: lunar.month, name: 'Mùng 1 Âm lịch', type: 'moon', desc: 'Ngày Sóc đầu tháng âm lịch.', calendarType: 'lunar' });
    }
    if (lunar.day === 15 && ![1, 4, 7, 8].includes(lunar.month)) {
      result.push({ day: 15, month: lunar.month, name: 'Ngày Rằm (15 Âm)', type: 'moon', desc: 'Ngày Vọng giữa tháng âm lịch.', calendarType: 'lunar' });
    }
  }
  return result;
}


// --- festivalsVn.js ---
/**
 * LỊCH VIỆT PRO — Traditional Vietnamese Festivals & Customs
 */
const FESTIVALS_VN = [
  {
    id: 'tet_nguyen_dan',
    name: 'Tết Nguyên Đán',
    timeLabel: '01–03 tháng Giêng (Âm lịch)',
    region: 'Toàn quốc',
    customs: 'Gói bánh chưng/bánh tét, dọn dẹp nhà cửa, cúng giao thừa, chúc Tết ông bà, lì xì đầu năm, hái lộc và xông đất.',
    meaning: 'Dịp lễ lớn nhất trong năm của người Việt — khép lại năm cũ, tri ân tổ tiên và cầu bình an, sung túc.',
  },
  {
    id: 'nguyen_tieu',
    name: 'Tết Nguyên Tiêu (Rằm tháng Giêng)',
    timeLabel: '15 tháng Giêng (Âm lịch)',
    region: 'Toàn quốc',
    customs: 'Cúng chay hoặc mặn tại gia, đi lễ chùa đầu năm, thả đèn hoa đăng tại một số địa phương.',
    meaning: '"Cả năm không bằng rằm tháng Giêng" — gửi gắm ước nguyện an lành, suôn sẻ cho cả năm.',
  },
  {
    id: 'chua_huong',
    name: 'Lễ hội Chùa Hương',
    timeLabel: 'Mùng 6 tháng Giêng – tháng 3 (Âm lịch)',
    region: 'Hà Nội',
    customs: 'Du xuân trên suối Yến, hành hương về động Hương Tích cầu bình an.',
    meaning: 'Một trong những lễ hội hành hương dài và nổi tiếng nhất miền Bắc.',
  },
  {
    id: 'hoi_lim',
    name: 'Hội Lim',
    timeLabel: '12–14 tháng Giêng (Âm lịch)',
    region: 'Bắc Ninh',
    customs: 'Hát quan họ trên thuyền, giao duyên, các trò chơi dân gian truyền thống.',
    meaning: 'Gìn giữ và tôn vinh di sản dân ca Quan họ Bắc Ninh.',
  },
  {
    id: 'gio_to',
    name: 'Giỗ Tổ Hùng Vương (Lễ hội Đền Hùng)',
    timeLabel: '10 tháng 3 (Âm lịch)',
    region: 'Phú Thọ & Toàn quốc',
    customs: 'Dâng hương tưởng nhớ các Vua Hùng, gói bánh chưng bánh giầy, các hoạt động văn hóa dân gian.',
    meaning: '"Dù ai đi ngược về xuôi / Nhớ ngày Giỗ Tổ mùng mười tháng ba" — biểu tượng đại đoàn kết dân tộc.',
  },
  {
    id: 'han_thuc',
    name: 'Tết Hàn Thực',
    timeLabel: '03 tháng 3 (Âm lịch)',
    region: 'Miền Bắc & Toàn quốc',
    customs: 'Nặn bánh trôi, bánh chay dâng lên bàn thờ tổ tiên.',
    meaning: 'Nét đẹp ẩm thực và lòng thành kính hướng về cội nguồn.',
  },
  {
    id: 'doan_ngo',
    name: 'Tết Đoan Ngọ',
    timeLabel: '05 tháng 5 (Âm lịch)',
    region: 'Toàn quốc',
    customs: 'Ăn rượu nếp (cơm rượu), trái cây chua, bánh ú tro vào buổi sáng; treo lá ngải cứu ở một số nơi.',
    meaning: 'Dịp chăm sóc sức khỏe khi thời tiết chuyển giao sang giữa mùa hè.',
  },
  {
    id: 'vu_lan',
    name: 'Lễ Vu Lan (Báo hiếu)',
    timeLabel: '15 tháng 7 (Âm lịch)',
    region: 'Toàn quốc',
    customs: 'Bông hồng cài áo, làm mâm cơm cúng gia tiên, đi chùa cầu an cho cha mẹ.',
    meaning: 'Nhắc nhở đạo lý hiếu kính, biết ơn công sinh thành dưỡng dục.',
  },
  {
    id: 'trung_thu',
    name: 'Tết Trung Thu',
    timeLabel: '15 tháng 8 (Âm lịch)',
    region: 'Toàn quốc',
    customs: 'Rước đèn ông sao, múa lân, bày mâm ngũ quả, thưởng thức bánh nướng, bánh dẻo.',
    meaning: 'Tết thiếu nhi và Tết đoàn viên dưới ánh trăng tròn tháng Tám.',
  },
  {
    id: 'ong_cong_ong_tao',
    name: 'Lễ Ông Công Ông Táo',
    timeLabel: '23 tháng Chạp (Âm lịch)',
    region: 'Toàn quốc',
    customs: 'Dọn sạch khu bếp, cúng mâm cơm tiễn Táo quân, phóng sinh cá chép đúng cách (giữ vệ sinh môi trường).',
    meaning: 'Bắt đầu không khí chuẩn bị đón Tết Nguyên Đán ấm cúng.',
  },
  {
    id: 'via_ba_chua_xu',
    name: 'Lễ hội Vía Bà Chúa Xứ Núi Sam',
    timeLabel: '23–27 tháng 4 (Âm lịch)',
    region: 'An Giang',
    customs: 'Nghi lễ rước tượng, lễ tắm Bà, hát bội và dâng hương cầu bình an.',
    meaning: 'Lễ hội tâm linh tiêu biểu của vùng Đồng bằng sông Cửu Long.',
  },
  {
    id: 'oc_om_boc',
    name: 'Lễ hội Ok Om Bok (Đua ghe Ngo)',
    timeLabel: 'Rằm tháng 10 (Âm lịch)',
    region: 'Nam Bộ (đồng bào Khmer)',
    customs: 'Cúng trăng, cốm dẹp, đua ghe Ngo sôi nổi và thả đèn nước.',
    meaning: 'Tạ ơn thần Mặt Trăng đã cho mùa màng bội thu, cầu mưa thuận gió hòa.',
  },
];


// --- quotesVn.js ---
/**
 * LỊCH VIỆT PRO — Curated Vietnamese Folk Proverbs & Quotes (Ca dao, tục ngữ, danh ngôn)
 */
const QUOTES_VN = [
  'Uống nước nhớ nguồn, ăn quả nhớ kẻ trồng cây.',
  'Có công mài sắt, có ngày nên kim.',
  'Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao.',
  'Đi một ngày đàng, học một sàng khôn.',
  'Lời nói chẳng mất tiền mua, lựa lời mà nói cho vừa lòng nhau.',
  'Công cha như núi Thái Sơn, nghĩa mẹ như nước trong nguồn chảy ra.',
  'Tốt gỗ hơn tốt nước sơn.',
  'Gần mực thì đen, gần đèn thì rạng.',
  'Lá lành đùm lá rách.',
  'Học, học nữa, học mãi.',
  'Thất bại là mẹ thành công.',
  'Không có việc gì khó, chỉ sợ lòng không bền.',
  'Tâm an thì vạn sự an.',
  'Đói cho sạch, rách cho thơm.',
  'Chị ngã em nâng.',
  'Mỗi ngày mới là một cơ hội để làm điều tử tế.',
  'Sống chậm lại một nhịp để trân trọng người bên cạnh.',
  'Bình an lớn nhất bắt đầu từ mái ấm gia đình.',
  'Gieo nhân lành, gặt quả ngọt.',
  'Hạnh phúc không nằm ở nơi xa, mà ở ngay khoảnh khắc hiện tại.',
  'Tiên học lễ, hậu học văn.',
  'Cần cù bù thông minh.',
  'Giữ lời hứa là giữ chữ tín với chính mình.',
  'Đoàn kết, đoàn kết, đại đoàn kết. Thành công, thành công, đại thành công.',
  'Biết đủ là giàu, biết ơn là hạnh phúc.',
  'Một nụ cười bằng mười thang thuốc bổ.',
  'Đường đi khó không khó vì ngăn sông cách núi, mà khó vì lòng người ngại núi e sông.',
  'Chậm mà chắc, bền mà xa.',
  'Yêu thương cho đi là yêu thương còn mãi.',
  'Mùa xuân không chỉ ở ngoài trời mà còn ở trong lòng người.',
];
function getQuoteForJd(jd) {
  const idx = ((jd % QUOTES_VN.length) + QUOTES_VN.length) % QUOTES_VN.length;
  return QUOTES_VN[idx];
}


// --- vanKhanVn.js ---
/**
 * LỊCH VIỆT PRO — Traditional Vietnamese Prayers Library (Văn khấn tham khảo theo dịp)
 */
const VAN_KHAN_LIST = [
  {
    id: 'mung_1_ram',
    category: 'Định kỳ',
    title: 'Văn khấn Mùng 1 & Ngày Rằm (Gia tiên)',
    occasion: 'Cúng Sóc (mùng 1) và Vọng (15 âm lịch) hằng tháng',
    content: `Nam mô A Di Đà Phật! (3 lần)

Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.
Con kính lạy Hoàng thiên Hậu thổ chư vị Tôn thần.
Con kính lạy các ngài Thần linh, Thổ địa, Táo quân cai quản trong xứ này.
Con kính lạy Tổ tiên nội ngoại họ [...].

Tín chủ con là: [...]
Ngụ tại: [...]

Hôm nay là ngày [...] tháng [...] năm [...] (Âm lịch).
Nhân ngày [Mùng 1 / Rằm], tín chủ con thành tâm sửa biện hương hoa, lễ vật, thắp nén tâm hương dâng lên trước án.

Kính mời chư vị Tôn thần, gia tiên tiền tổ nội ngoại giáng lâm án tiền, chứng giám lòng thành, thụ hưởng lễ vật.
Phù hộ độ trì cho toàn gia chúng con sức khỏe dồi dào, bình an, công việc thuận lợi, gia đạo hòa thuận, vạn sự cát lành.

Chúng con lễ bạc tâm thành, trước án kính lễ, cúi xin được phù hộ độ trì.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'ngay_gio',
    category: 'Gia tiên',
    title: 'Văn khấn Ngày Giỗ (Cát kỵ)',
    occasion: 'Lễ giỗ ông bà, cha mẹ, người thân trong gia đình',
    content: `Nam mô A Di Đà Phật! (3 lần)

Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.
Con kính lạy Đức Hoàng thiên Hậu thổ chư vị Tôn thần.
Con kính lạy các ngài Bản cảnh Thành hoàng, Bản xứ Thổ địa, Táo quân.
Con kính lạy Cao tằng Tổ khảo, Cao tằng Tổ tỷ, nội ngoại gia tiên.

Hôm nay là ngày [...] tháng [...] năm [...] (Âm lịch).
Chính ngày húy nhật của: [Ông/Bà/Cha/Mẹ... tên]

Tín chủ con cùng toàn thể con cháu trong gia đình thành tâm sắm sửa hương hoa, lễ vật, mâm cơm gia tiên kính dâng lên trước linh tọa.

Cúi xin hương linh [Ông/Bà/...] thương xót con cháu, giáng lâm chứng giám lòng thành, thụ hưởng lễ vật, phù hộ cho con cháu trong nhà mạnh khỏe, hiếu thuận, làm ăn tấn tới, gia đạo an khang.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'ong_tao',
    category: 'Lễ Tết',
    title: 'Văn khấn Ông Công Ông Táo (23 tháng Chạp)',
    occasion: 'Ngày 23 tháng 12 Âm lịch hằng năm',
    content: `Nam mô A Di Đà Phật! (3 lần)

Con kính lạy ngài Đông trù Tư mệnh Táo phủ Thần quân.

Tín chủ con là: [...]
Ngụ tại: [...]

Hôm nay, ngày 23 tháng Chạp năm [...] (Âm lịch), tín chủ chúng con thành tâm sắp sửa hương hoa, phẩm oản, xiêm hài áo mũ, kính dâng Tôn thần.
Cúi xin Tôn thần chứng giám lòng thành, thụ hưởng lễ vật, tâu trình việc hay việc tốt, che chở lỗi lầm, phù hộ độ trì cho gia đình chúng con sang năm mới bình an, sức khỏe, may mắn và hanh thông.

Cẩn cáo!
Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'giao_thua',
    category: 'Lễ Tết',
    title: 'Văn khấn Giao Thừa (trong nhà)',
    occasion: 'Thời khắc chuyển giao năm cũ sang năm mới',
    content: `Nam mô A Di Đà Phật! (3 lần)

Kính lạy Đức Đương niên Hành khiển, chư vị Tôn thần, Thổ công, Táo quân.
Kính lạy Tổ tiên nội ngoại gia tiên họ [...].

Hôm nay là phút giao thừa năm cũ [...] bước sang năm mới [...] (Âm lịch).
Toàn gia tín chủ chúng con thành tâm sửa biện hương hoa, lễ vật, trà quả kính dâng lên trước án.

Tiễn đưa năm cũ đi qua, đón mừng năm mới an khang, cúi xin chư vị Tôn thần và gia tiên tiền tổ chứng giám lòng thành, phù hộ cho gia đình chúng con một năm mới bình an, vạn sự cát tường, sức khỏe dồi dào, con cháu thảo hiền, công việc hanh thông.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'dong_tho',
    category: 'Làm nhà',
    title: 'Văn khấn Động thổ (tham khảo)',
    occasion: 'Khi khởi công xây dựng, sửa chữa nhà cửa',
    content: `Nam mô A Di Đà Phật! (3 lần)

Con lạy chín phương Trời, mười phương Chư Phật.
Con kính lạy Hoàng thiên Hậu thổ chư vị Tôn thần.
Con kính lạy các ngài Bản cảnh Thành hoàng, Thổ địa, Long mạch cai quản khu đất này.

Tín chủ con là: [...]
Hôm nay là ngày [...] tháng [...] năm [...] (Âm lịch).
Chúng con thành tâm chọn ngày lành, sắm sửa hương hoa lễ vật, xin phép động thổ xây dựng công trình tại địa chỉ: [...].

Kính xin chư vị Tôn thần chứng giám lòng thành, cho phép khởi công thuận lợi, đội thợ bình an, công trình bền vững, sau này gia đạo an cư lạc nghiệp.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'nhap_trach',
    category: 'Làm nhà',
    title: 'Văn khấn Nhập trạch (về nhà mới)',
    occasion: 'Lễ dọn về nhà mới, căn hộ mới',
    content: `Nam mô A Di Đà Phật! (3 lần)

Con kính lạy các ngài Thần linh, Thổ địa, Táo quân cai quản trong ngôi nhà này.
Con kính lạy Tổ tiên nội ngoại họ [...].

Tín chủ con là: [...] cùng toàn thể gia quyến.
Hôm nay là ngày [...] tháng [...] năm [...] (Âm lịch), gia đình chúng con làm lễ nhập trạch dọn về ngôi nhà mới tại: [...].

Chúng con thành tâm dâng lễ, kính xin chư vị Thần linh và Gia tiên chứng giám, cho phép gia đình được an cư tại nơi này; phù hộ sức khỏe dồi dào, gia đạo hòa thuận, tài lộc hanh thông, bình an bền lâu.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'khai_truong',
    category: 'Công việc',
    title: 'Văn khấn Khai trương cửa hàng / công ty',
    occasion: 'Ngày khai trương hoặc mở hàng đầu năm',
    content: `Nam mô A Di Đà Phật! (3 lần)

Con kính lạy Hoàng thiên Hậu thổ chư vị Tôn thần.
Con kính lạy các ngài Thổ địa, Tài thần cai quản trong khu vực này.

Tín chủ con là: [...]
Đại diện cửa hàng / đơn vị: [...] tại địa chỉ: [...].

Hôm nay là ngày [...] tháng [...] năm [...] (Âm lịch), chúng con thành tâm sắm sửa hương hoa, trà quả, kính làm lễ khai trương.
Cúi xin chư vị chứng giám, phù hộ cho việc kinh doanh chân chính thuận buồm xuôi gió, khách hàng tin yêu, công việc phát triển bền vững, bình an may mắn.

Nam mô A Di Đà Phật! (3 lần)`,
  },
  {
    id: 'vu_lan',
    category: 'Lễ Tết',
    title: 'Văn khấn Rằm tháng Bảy (Vu Lan)',
    occasion: 'Ngày 15 tháng 7 Âm lịch',
    content: `Nam mô A Di Đà Phật! (3 lần)

Con kính lạy chín phương Trời, mười phương Chư Phật.
Con kính lạy chư vị Tôn thần, Thổ địa, Táo quân.
Con kính lạy Tổ tiên nội ngoại gia tiên họ [...].

Hôm nay là ngày Rằm tháng Bảy năm [...] (Âm lịch), nhân mùa Vu Lan báo hiếu, tín chủ con thành tâm sửa lễ, tưởng nhớ công ơn sinh thành dưỡng dục của cha mẹ và tổ tiên.

Kính xin chư vị chứng giám lòng hiếu kính, cầu cho cha mẹ hiện tiền được trường thọ bình an; ông bà, tổ tiên quá vãng được an vui, siêu thoát; con cháu trong nhà biết yêu thương, thuận hòa.

Nam mô A Di Đà Phật! (3 lần)`,
  },
];


// --- provincesVn.js ---
/**
 * LỊCH VIỆT PRO — 63 Vietnam Provinces/Cities with approximate coordinates
 * Used as offline-friendly manual fallback when user declines GPS permission.
 */
const PROVINCES_VN = [
  { id: 'ha-noi', name: 'Hà Nội', region: 'Bắc', lat: 21.0285, lon: 105.8542 },
  { id: 'tp-hcm', name: 'TP. Hồ Chí Minh', region: 'Nam', lat: 10.8231, lon: 106.6297 },
  { id: 'da-nang', name: 'Đà Nẵng', region: 'Trung', lat: 16.0544, lon: 108.2022 },
  { id: 'hai-phong', name: 'Hải Phòng', region: 'Bắc', lat: 20.8449, lon: 106.6881 },
  { id: 'can-tho', name: 'Cần Thơ', region: 'Nam', lat: 10.0452, lon: 105.7469 },
  { id: 'an-giang', name: 'An Giang', region: 'Nam', lat: 10.3864, lon: 105.4352 },
  { id: 'ba-ria-vung-tau', name: 'Bà Rịa - Vũng Tàu', region: 'Nam', lat: 10.346, lon: 107.0843 },
  { id: 'bac-giang', name: 'Bắc Giang', region: 'Bắc', lat: 21.2731, lon: 106.1946 },
  { id: 'bac-kan', name: 'Bắc Kạn', region: 'Bắc', lat: 22.147, lon: 105.8348 },
  { id: 'bac-lieu', name: 'Bạc Liêu', region: 'Nam', lat: 9.2941, lon: 105.7278 },
  { id: 'bac-ninh', name: 'Bắc Ninh', region: 'Bắc', lat: 21.1861, lon: 106.0763 },
  { id: 'ben-tre', name: 'Bến Tre', region: 'Nam', lat: 10.2434, lon: 106.3756 },
  { id: 'binh-dinh', name: 'Bình Định', region: 'Trung', lat: 13.782, lon: 109.2197 },
  { id: 'binh-duong', name: 'Bình Dương', region: 'Nam', lat: 11.3254, lon: 106.477 },
  { id: 'binh-phuoc', name: 'Bình Phước', region: 'Nam', lat: 11.5349, lon: 106.8832 },
  { id: 'binh-thuan', name: 'Bình Thuận', region: 'Trung', lat: 10.9289, lon: 108.1021 },
  { id: 'ca-mau', name: 'Cà Mau', region: 'Nam', lat: 9.1768, lon: 105.1524 },
  { id: 'cao-bang', name: 'Cao Bằng', region: 'Bắc', lat: 22.6657, lon: 106.2579 },
  { id: 'dak-lak', name: 'Đắk Lắk', region: 'Trung', lat: 12.6667, lon: 108.05 },
  { id: 'dak-nong', name: 'Đắk Nông', region: 'Trung', lat: 12.0036, lon: 107.6876 },
  { id: 'dien-bien', name: 'Điện Biên', region: 'Bắc', lat: 21.386, lon: 103.023 },
  { id: 'dong-nai', name: 'Đồng Nai', region: 'Nam', lat: 10.9574, lon: 106.8427 },
  { id: 'dong-thap', name: 'Đồng Tháp', region: 'Nam', lat: 10.4596, lon: 105.6329 },
  { id: 'gia-lai', name: 'Gia Lai', region: 'Trung', lat: 13.9833, lon: 108.0 },
  { id: 'ha-giang', name: 'Hà Giang', region: 'Bắc', lat: 22.8233, lon: 104.9836 },
  { id: 'ha-nam', name: 'Hà Nam', region: 'Bắc', lat: 20.5411, lon: 105.9139 },
  { id: 'ha-tinh', name: 'Hà Tĩnh', region: 'Trung', lat: 18.3428, lon: 105.9057 },
  { id: 'hai-duong', name: 'Hải Dương', region: 'Bắc', lat: 20.9373, lon: 106.3146 },
  { id: 'hau-giang', name: 'Hậu Giang', region: 'Nam', lat: 9.7845, lon: 105.4701 },
  { id: 'hoa-binh', name: 'Hòa Bình', region: 'Bắc', lat: 20.8172, lon: 105.3376 },
  { id: 'hung-yen', name: 'Hưng Yên', region: 'Bắc', lat: 20.6464, lon: 106.0511 },
  { id: 'khanh-hoa', name: 'Khánh Hòa (Nha Trang)', region: 'Trung', lat: 12.2388, lon: 109.1967 },
  { id: 'kien-giang', name: 'Kiên Giang', region: 'Nam', lat: 10.0125, lon: 105.0809 },
  { id: 'kon-tum', name: 'Kon Tum', region: 'Trung', lat: 14.3497, lon: 108.0005 },
  { id: 'lai-chau', name: 'Lai Châu', region: 'Bắc', lat: 22.3964, lon: 103.4582 },
  { id: 'lam-dong', name: 'Lâm Đồng (Đà Lạt)', region: 'Trung', lat: 11.9404, lon: 108.4583 },
  { id: 'lang-son', name: 'Lạng Sơn', region: 'Bắc', lat: 21.8537, lon: 106.7615 },
  { id: 'lao-cai', name: 'Lào Cai', region: 'Bắc', lat: 22.4856, lon: 103.9707 },
  { id: 'long-an', name: 'Long An', region: 'Nam', lat: 10.533, lon: 106.4133 },
  { id: 'nam-dinh', name: 'Nam Định', region: 'Bắc', lat: 20.4388, lon: 106.1621 },
  { id: 'nghe-an', name: 'Nghệ An (Vinh)', region: 'Trung', lat: 18.6796, lon: 105.6813 },
  { id: 'ninh-binh', name: 'Ninh Bình', region: 'Bắc', lat: 20.2506, lon: 105.9745 },
  { id: 'ninh-thuan', name: 'Ninh Thuận', region: 'Trung', lat: 11.5643, lon: 108.9886 },
  { id: 'phu-tho', name: 'Phú Thọ', region: 'Bắc', lat: 21.3227, lon: 105.402 },
  { id: 'phu-yen', name: 'Phú Yên', region: 'Trung', lat: 13.0955, lon: 109.3209 },
  { id: 'quang-binh', name: 'Quảng Bình', region: 'Trung', lat: 17.4689, lon: 106.6223 },
  { id: 'quang-nam', name: 'Quảng Nam', region: 'Trung', lat: 15.5736, lon: 108.474 },
  { id: 'quang-ngai', name: 'Quảng Ngãi', region: 'Trung', lat: 15.1205, lon: 108.7923 },
  { id: 'quang-ninh', name: 'Quảng Ninh (Hạ Long)', region: 'Bắc', lat: 20.9599, lon: 107.0425 },
  { id: 'quang-tri', name: 'Quảng Trị', region: 'Trung', lat: 16.8163, lon: 107.1003 },
  { id: 'soc-trang', name: 'Sóc Trăng', region: 'Nam', lat: 9.6025, lon: 105.9739 },
  { id: 'son-la', name: 'Sơn La', region: 'Bắc', lat: 21.3256, lon: 103.9188 },
  { id: 'tay-ninh', name: 'Tây Ninh', region: 'Nam', lat: 11.31, lon: 106.0983 },
  { id: 'thai-binh', name: 'Thái Bình', region: 'Bắc', lat: 20.4463, lon: 106.3366 },
  { id: 'thai-nguyen', name: 'Thái Nguyên', region: 'Bắc', lat: 21.5672, lon: 105.8252 },
  { id: 'thanh-hoa', name: 'Thanh Hóa', region: 'Trung', lat: 19.8067, lon: 105.7852 },
  { id: 'thua-thien-hue', name: 'Thừa Thiên Huế', region: 'Trung', lat: 16.4637, lon: 107.5909 },
  { id: 'tien-giang', name: 'Tiền Giang', region: 'Nam', lat: 10.36, lon: 106.36 },
  { id: 'tra-vinh', name: 'Trà Vinh', region: 'Nam', lat: 9.9347, lon: 106.3453 },
  { id: 'tuyen-quang', name: 'Tuyên Quang', region: 'Bắc', lat: 21.8236, lon: 105.2142 },
  { id: 'vinh-long', name: 'Vĩnh Long', region: 'Nam', lat: 10.2537, lon: 105.9722 },
  { id: 'vinh-phuc', name: 'Vĩnh Phúc', region: 'Bắc', lat: 21.3089, lon: 105.6049 },
  { id: 'yen-bai', name: 'Yên Bái', region: 'Bắc', lat: 21.7229, lon: 104.9113 },
];
const DEFAULT_PROVINCE = PROVINCES_VN[0];


// --- app.js ---






const KEYS = {
  settings: 'lichviet_web_settings_v1',
  events: 'lichviet_web_events_v1',
  notes: 'lichviet_web_notes_v1',
  weather: 'lichviet_web_weather_v1',
};

const DEFAULT_SETTINGS = {
  theme: 'light',
  largeText: false,
  weekStartsMonday: true,
  changeDayAt23h: true,
  seasonalEffects: true,
  provinceId: DEFAULT_PROVINCE.id,
};

function safeJsonParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatLunarFull(lunar, yearName) {
  return `${lunar.day} tháng ${lunar.month}${lunar.isLeap ? ' nhuận' : ''} năm ${yearName}`;
}

function getTodayVn() {
  const n = getNowInVietnam();
  return { day: n.day, month: n.month, year: n.year, hour: n.hour };
}

const state = {
  route: 'today',
  settings: { ...DEFAULT_SETTINGS, ...safeJsonParse(localStorage.getItem(KEYS.settings), {}) },
  events: safeJsonParse(localStorage.getItem(KEYS.events), []),
  notes: safeJsonParse(localStorage.getItem(KEYS.notes), []),
  selected: (() => {
    const t = getTodayVn();
    return { day: t.day, month: t.month, year: t.year };
  })(),
  monthView: (() => {
    const t = getTodayVn();
    return { month: t.month, year: t.year };
  })(),
  convert: (() => {
    const t = getTodayVn();
    return { mode: 'solar_to_lunar', day: String(t.day), month: String(t.month), year: String(t.year), isLeap: false };
  })(),
  eventsTab: 'gio',
  utilSub: 'weather',
  auspicious: (() => {
    const t = getTodayVn();
    return { purpose: 'wedding', month: t.month, year: t.year, birthYear: '' };
  })(),
  festivalTab: 'festivals',
  prayerQuery: '',
  prayerActiveId: null,
  prayerSize: 17,
  weather: safeJsonParse(localStorage.getItem(KEYS.weather), null),
  weatherLoading: false,
  weatherError: '',
};

const ICONS = {
  today: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/><circle cx="12" cy="15.5" r="1.6" fill="currentColor" stroke="none"/></svg>',
  month: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18M8 14h2M14 14h2M8 17.5h2M14 17.5h2"/></svg>',
  convert: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8h13l-3.5-3.5M17 16H4l3.5 3.5"/></svg>',
  events: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 20a2 2 0 0 1-3.4 0"/></svg>',
  utils: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/></svg>',
  moon: '<svg class="ui-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>',
  sun: '<svg class="ui-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  clock: '<svg class="ui-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  info: '<svg class="ui-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  spark: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3M12 18v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M3 12h3M18 12h3"/><circle cx="12" cy="12" r="3.2"/></svg>',
  flame: '<svg class="ui-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2 3.5 5 5.5 5 9a5 5 0 0 1-10 0c0-2 1-4 2.5-5.5C9.5 8 10 9 11 9.5 11 7 11.2 4.8 12 3Z"/></svg>',
  gift: '<svg class="ui-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7M12 8v13"/></svg>',
  note: '<svg class="ui-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
  book: '<svg class="ui-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></svg>',
  cloud: '<svg class="ui-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H7a4 4 0 0 1-.8-7.9A5.5 5.5 0 0 1 17 10a3.5 3.5 0 0 1 .5 9Z"/></svg>',
  rings: '<svg class="ui-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9.5" cy="13" r="5"/><circle cx="14.5" cy="11" r="5"/></svg>',
  lantern: '<svg class="ui-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="6" width="10" height="12" rx="4"/><path d="M9 3h6M9 21h6M12 3v3M12 18v3"/></svg>',
  sliders: '<svg class="ui-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
  download: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 17v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"/></svg>',
  share: '<svg class="ui-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0-12L8 7m4-4 4 4"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
  plusBox: '<svg class="ui-ico sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
};

const NAV_ITEMS = [
  { id: 'today', icon: ICONS.today, label: 'Hôm nay' },
  { id: 'month', icon: ICONS.month, label: 'Lịch tháng' },
  { id: 'convert', icon: ICONS.convert, label: 'Đổi ngày' },
  { id: 'events', icon: ICONS.events, label: 'Nhắc nhớ' },
  { id: 'utils', icon: ICONS.utils, label: 'Tiện ích' },
];

const root = document.getElementById('app-root');
const toastEl = document.getElementById('toast');
let toastTimer = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

function saveSettings() {
  localStorage.setItem(KEYS.settings, JSON.stringify(state.settings));
  applyPrefs();
}

function saveEvents() {
  localStorage.setItem(KEYS.events, JSON.stringify(state.events));
}

function saveNotes() {
  localStorage.setItem(KEYS.notes, JSON.stringify(state.notes));
}

function applyPrefs() {
  document.documentElement.setAttribute('data-theme', state.settings.theme === 'dark' ? 'dark' : 'light');
  document.documentElement.setAttribute('data-large', state.settings.largeText ? 'true' : 'false');
  const isDark = state.settings.theme === 'dark';
  const fLabel = state.settings.largeText ? 'A-' : 'A+';
  const sideTheme = document.getElementById('btn-theme-side');
  const mobTheme = document.getElementById('btn-theme-mob');
  const sideFont = document.getElementById('btn-font-side');
  const mobFont = document.getElementById('btn-font-mob');
  if (sideTheme) sideTheme.innerHTML = `${isDark ? ICONS.sun : ICONS.moon} <span>${isDark ? 'Sáng' : 'Tối'}</span>`;
  if (mobTheme) mobTheme.innerHTML = isDark ? ICONS.sun : ICONS.moon;
  if (sideFont) sideFont.textContent = fLabel;
  if (mobFont) mobFont.textContent = fLabel;
}

function renderNav() {
  const side = document.getElementById('sidebar-nav');
  const bot = document.getElementById('bottom-nav');
  side.innerHTML = NAV_ITEMS.map(
    (it) => `<button type="button" class="nav-btn ${state.route === it.id ? 'active' : ''}" data-route="${it.id}"><span>${it.icon}</span><span>${it.label}</span></button>`
  ).join('');
  bot.innerHTML = NAV_ITEMS.map(
    (it) => `<button type="button" class="${state.route === it.id ? 'active' : ''}" data-route="${it.id}"><span class="nav-ico">${it.icon}</span><span>${it.label}</span></button>`
  ).join('');

  document.querySelectorAll('[data-route]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.route = btn.dataset.route;
      if (state.route === 'utils' && state.utilSub === 'weather' && !state.weather && !state.weatherLoading) {
        loadWeather();
      }
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  });
}

function seasonPetalsHtml(lunarMonth) {
  if (!state.settings.seasonalEffects) return '';
  if (lunarMonth !== 12 && lunarMonth !== 1 && lunarMonth !== 8) return '';
  return `<svg aria-hidden="true" viewBox="0 0 120 120" style="position:absolute;top:0;right:0;width:88px;height:88px;opacity:0.09;color:var(--primary);pointer-events:none;" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="96" cy="24" r="32"/><circle cx="96" cy="24" r="22"/><circle cx="96" cy="24" r="12"/><path d="M64 24h64M96 -8v64"/></svg>`;
}

function renderToday() {
  const nowVn = getTodayVn();
  const sel = state.selected;
  const isToday = sel.day === nowVn.day && sel.month === nowVn.month && sel.year === nowVn.year;
  const lunar = convertSolar2Lunar(sel.day, sel.month, sel.year);
  const canChi = getFullCanChi(lunar, nowVn.hour, state.settings.changeDayAt23h);
  const solarTerm = getSolarTermForDate(sel.day, sel.month, sel.year);
  const astro = getDayAstrology(lunar);
  const conflicts = getConflictingAges(canChi.day.chiIndex);
  const holidays = getHolidaysForDay(sel, lunar);
  const quote = getQuoteForJd(lunar.jd);
  const weekday = WEEKDAY_NAMES_VI[getWeekdayIndex(lunar.jd)];
  const isRed = weekday === 'Chủ Nhật' || holidays.some((h) => h.type === 'national');
  const tet = getNextTetCountdown(nowVn);
  const currentChi = isToday ? getHourChiIndex(nowVn.hour) : -1;

  const upcoming = state.events
    .map((e) => ({ event: e, next: getNextOccurrence(e, nowVn) }))
    .filter((x) => x.next && x.next.daysUntil <= 30)
    .sort((a, b) => a.next.daysUntil - b.next.daysUntil)
    .slice(0, 3);

  root.innerHTML = `
    <div class="nav-bar-row">
      <button class="circle-btn" id="day-prev" type="button" aria-label="Ngày trước">‹</button>
      <div style="text-align:center;">
        <div class="num" style="font-weight:700;">${pad2(sel.day)}/${pad2(sel.month)}/${sel.year}</div>
        ${!isToday ? `<button type="button" class="btn btn-soft btn-sm" id="day-today" style="margin-top:4px;">Về hôm nay</button>` : `<div class="page-sub">Hôm nay · UTC+7</div>`}
      </div>
      <button class="circle-btn" id="day-next" type="button" aria-label="Ngày sau">›</button>
    </div>

    <section class="bloc-card">
      <div class="bloc-head">
        <span class="num">THÁNG ${pad2(sel.month)} · NĂM ${sel.year}</span>
        <span class="bloc-badge">${escapeHtml(astro.dayQuality.label)}</span>
      </div>
      <div class="bloc-body">
        ${seasonPetalsHtml(lunar.month, sel.month)}
        <div class="bloc-weekday ${isRed ? 'red' : ''}">${escapeHtml(weekday)}</div>
        <div class="bloc-day num ${isRed ? 'red' : ''}">${pad2(sel.day)}</div>
        ${holidays.length ? `<div class="tag-row">${holidays.map((h) => `<span class="chip">${escapeHtml(h.name)}</span>`).join('')}</div>` : ''}
        <p class="quote">“${escapeHtml(quote)}”</p>
      </div>
      <div class="bloc-foot">
        <div>
          <div class="bloc-foot-label">Âm lịch (UTC+7)</div>
          <div class="bloc-lunar-big num">${pad2(lunar.day)}/${pad2(lunar.month)}${lunar.isLeap ? ' N' : ''}</div>
          <div style="font-size:0.82rem;color:var(--text-sec);">Năm ${escapeHtml(canChi.year.name)}</div>
        </div>
        <div class="bloc-divider"></div>
        <div class="bloc-foot-right">
          <div class="bloc-foot-label">Can Chi</div>
          <div style="font-weight:700;">Ngày ${escapeHtml(canChi.day.name)}</div>
          <div style="font-size:0.82rem;color:var(--text-sec);">Tháng ${escapeHtml(canChi.month.name)} · ${escapeHtml(solarTerm.name)}</div>
        </div>
      </div>
    </section>

    <section class="countdown">
      <div class="countdown-ico">${ICONS.spark}</div>
      <div style="flex:1;">
        <div style="font-weight:700;color:var(--text);font-size:0.94rem;">${tet.isTetDay ? `Chúc mừng năm mới ${tet.lunarYear}` : `Đếm ngược Tết Nguyên Đán ${tet.lunarYear}`}</div>
        <div class="page-sub num">Mùng 1 Tết: ${pad2(tet.solar.day)}/${pad2(tet.solar.month)}/${tet.solar.year}</div>
      </div>
      <div class="countdown-box">
        <div class="countdown-num num">${tet.daysUntil}</div>
        <div style="font-size:0.68rem;opacity:0.9;">ngày</div>
      </div>
    </section>

    ${!isStandaloneApp() ? `
    <section class="install-cta-banner">
      <div class="install-cta-ico">${ICONS.download}</div>
      <div style="flex:1;min-width:0;">
        <div style="font-weight:600;color:var(--text);font-size:0.88rem;">Thêm ra màn hình chính</div>
        <div class="page-sub" style="font-size:0.76rem;">Mở nhanh toàn màn hình trên iPhone & Android</div>
      </div>
      <button class="btn btn-outline btn-sm" id="btn-install-banner" type="button">Cài đặt</button>
    </section>` : ''}

    ${upcoming.length ? `
    <section class="card">
      <div class="page-head" style="margin-bottom:8px;">
        <strong>Sắp tới trong 30 ngày</strong>
        <button class="btn btn-soft btn-sm" type="button" id="go-events">Xem tất cả</button>
      </div>
      ${upcoming.map(({ event, next }) => `
        <div class="info-row">
          <span>${event.category === 'gio' ? ICONS.flame : ICONS.gift} ${escapeHtml(event.title)}</span>
          <span class="info-val primary-text num">${pad2(next.day)}/${pad2(next.month)} (${next.daysUntil === 0 ? 'Hôm nay' : `còn ${next.daysUntil} ngày`})</span>
        </div>
      `).join('')}
    </section>` : ''}

    <section class="card">
      <h2 style="font-size:1.05rem;margin-bottom:6px;">Thông tin chi tiết trong ngày</h2>
      <div class="info-row"><span class="info-label">Tiết khí</span><span class="info-val">${escapeHtml(solarTerm.name)}${solarTerm.isTransitionDay ? ` (giao lúc ${solarTerm.transitionTime})` : ''}</span></div>
      <div class="info-row"><span class="info-label">Nạp âm ngày</span><span class="info-val">${escapeHtml(canChi.day.napAm)}</span></div>
      <div class="info-row"><span class="info-label">Trực / Sao</span><span class="info-val">Trực ${escapeHtml(astro.truc.name)} (${escapeHtml(astro.truc.quality)}) · Sao ${escapeHtml(astro.mansion.name)}</span></div>
      <div class="info-row"><span class="info-label">Tuổi xung</span><span class="info-val">${escapeHtml(conflicts.allClash.join(', '))}</span></div>
      <div class="info-row"><span class="info-label">Hướng xuất hành</span><span class="info-val good-text">Hỷ: ${escapeHtml(astro.directions.hyThan)} · Tài: ${escapeHtml(astro.directions.taiThan)}</span></div>
      <div class="page-sub" style="margin-top:8px;">Gợi ý trực ${escapeHtml(astro.truc.name)}: ${escapeHtml(astro.truc.hint)}</div>
    </section>

    <section class="card">
      <h2 style="font-size:1rem;display:flex;align-items:center;gap:6px;">${ICONS.clock}<span>Giờ Hoàng Đạo & Hắc Đạo</span></h2>
      <div class="hours-grid">
        ${astro.hours.map((h) => `
          <div class="hour-cell ${h.isHoangDao ? 'good' : 'bad'} ${h.chiIndex === currentChi ? 'now' : ''}">
            <div class="hour-top"><span>${escapeHtml(h.chiName)}</span><span class="dot ${h.isHoangDao ? 'good' : 'bad'}"></span></div>
            <div class="num" style="font-size:0.74rem;color:var(--text-sec);">${h.range}</div>
            <div class="${h.isHoangDao ? 'good-text' : ''}" style="font-size:0.74rem;font-weight:600;">${h.isHoangDao ? 'Hoàng đạo' : 'Hắc đạo'}</div>
          </div>
        `).join('')}
      </div>
      <div class="ref-badge">${ICONS.info}<span>Thông tin tham khảo theo truyền thống / quan niệm dân gian</span></div>
    </section>
  `;

  document.getElementById('day-prev').onclick = () => shiftSelected(-1);
  document.getElementById('day-next').onclick = () => shiftSelected(1);
  const tBtn = document.getElementById('day-today');
  if (tBtn) tBtn.onclick = () => { state.selected = { day: nowVn.day, month: nowVn.month, year: nowVn.year }; render(); };
  const goEvt = document.getElementById('go-events');
  if (goEvt) goEvt.onclick = () => { state.route = 'events'; render(); };
  const instBanner = document.getElementById('btn-install-banner');
  if (instBanner) instBanner.onclick = openInstallPrompt;
}

function shiftSelected(delta) {
  const next = addDays(state.selected.day, state.selected.month, state.selected.year, delta);
  state.selected = { day: next.day, month: next.month, year: next.year };
  render();
}

function renderMonth() {
  const nowVn = getTodayVn();
  const { month, year } = state.monthView;
  const total = getSolarMonthDays(month, year);
  const firstWd = getWeekdayIndex(jdFromDate(1, month, year));
  const leading = state.settings.weekStartsMonday ? (firstWd + 6) % 7 : firstWd;
  const headers = state.settings.weekStartsMonday
    ? ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
    : ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  const eventKeys = new Set();
  const monthStart = { day: 1, month, year };
  for (const e of state.events) {
    const occ = getNextOccurrence(e, monthStart);
    if (occ && occ.year === year && occ.month === month) {
      eventKeys.add(`${occ.year}-${pad2(occ.month)}-${pad2(occ.day)}`);
    }
  }

  let cellsHtml = '<div></div>'.repeat(leading);
  for (let d = 1; d <= total; d++) {
    const lunar = convertSolar2Lunar(d, month, year);
    const wd = getWeekdayIndex(lunar.jd);
    const q = getDayQuality(lunar.month, lunar.jd);
    const key = `${year}-${pad2(month)}-${pad2(d)}`;
    const isToday = d === nowVn.day && month === nowVn.month && year === nowVn.year;
    const isSel = d === state.selected.day && month === state.selected.month && year === state.selected.year;
    const isSpecial = lunar.day === 1 || lunar.day === 15;
    cellsHtml += `
      <button type="button" class="day-cell ${wd === 0 ? 'sun' : ''} ${isToday ? 'today' : ''} ${isSel ? 'selected' : ''}" data-day="${d}">
        <span class="day-solar num">${d}</span>
        <span class="day-lunar num ${isSpecial ? 'special' : ''}">${lunar.day === 1 ? `1/${lunar.month}${lunar.isLeap ? 'N' : ''}` : lunar.day}</span>
        <span class="day-dots">
          <span class="dot ${q.isHoangDao ? 'good' : ''}" style="${q.isHoangDao ? '' : 'background:var(--border-strong);'}"></span>
          ${eventKeys.has(key) ? '<span class="dot event"></span>' : ''}
        </span>
      </button>
    `;
  }

  const sel = state.selected;
  const selLunar = convertSolar2Lunar(sel.day, sel.month, sel.year);
  const selCC = getFullCanChi(selLunar, 8, state.settings.changeDayAt23h);
  const selTerm = getSolarTermForDate(sel.day, sel.month, sel.year);
  const selAstro = getDayAstrology(selLunar);
  const selHol = getHolidaysForDay(sel, selLunar);
  const selEvents = state.events.filter((e) => {
    const occ = getNextOccurrence(e, sel);
    return occ && occ.daysUntil === 0;
  });

  root.innerHTML = `
    <div class="nav-bar-row">
      <button class="circle-btn" id="m-prev" type="button" aria-label="Tháng trước">‹</button>
      <div style="text-align:center;">
        <div class="page-title num" style="font-size:1.25rem;">Tháng ${pad2(month)} / ${year}</div>
        <button class="btn btn-soft btn-sm" id="m-today" type="button" style="margin-top:4px;">Về hôm nay</button>
      </div>
      <button class="circle-btn" id="m-next" type="button" aria-label="Tháng sau">›</button>
    </div>

    <section class="card">
      <div class="month-headers">${headers.map((h) => `<div class="${h === 'CN' ? 'sun' : ''}">${h}</div>`).join('')}</div>
      <div class="month-grid">${cellsHtml}</div>
      <div class="legend">
        <span><span class="dot good"></span> Hoàng đạo</span>
        <span><span class="dot event"></span> Có sự kiện</span>
        <span><strong class="primary-text">1/x</strong> Mùng 1 / Rằm</span>
      </div>
    </section>

    <section class="card">
      <div class="page-head">
        <div>
          <div style="font-weight:700;" class="num">${WEEKDAY_NAMES_VI[getWeekdayIndex(selLunar.jd)]}, ${pad2(sel.day)}/${pad2(sel.month)}/${sel.year}</div>
          <div class="primary-text" style="font-weight:600;font-size:0.9rem;">Âm lịch: ${escapeHtml(formatLunarFull(selLunar, selCC.year.name))}</div>
        </div>
        <span class="chip" style="background:${selAstro.dayQuality.isHoangDao ? 'var(--good-soft)' : 'var(--bad-soft)'};color:${selAstro.dayQuality.isHoangDao ? 'var(--good)' : 'var(--bad)'};">${escapeHtml(selAstro.dayQuality.label)}</span>
      </div>
      <div class="page-sub" style="margin-top:8px;">Ngày ${escapeHtml(selCC.day.name)} · Tháng ${escapeHtml(selCC.month.name)} · Tiết ${escapeHtml(selTerm.name)} · Trực ${escapeHtml(selAstro.truc.name)}</div>
      ${selHol.map((h) => `<div class="preview-box" style="margin-top:8px;background:var(--primary-soft);color:var(--primary);font-weight:600;">${escapeHtml(h.name)}</div>`).join('')}
      ${selEvents.map((e) => `<div class="preview-box" style="margin-top:8px;display:flex;align-items:center;gap:6px;">${e.category === 'gio' ? ICONS.flame : ICONS.gift}<span>${escapeHtml(e.title)}</span></div>`).join('')}
    </section>
  `;

  document.getElementById('m-prev').onclick = () => shiftMonth(-1);
  document.getElementById('m-next').onclick = () => shiftMonth(1);
  document.getElementById('m-today').onclick = () => {
    state.monthView = { month: nowVn.month, year: nowVn.year };
    state.selected = { day: nowVn.day, month: nowVn.month, year: nowVn.year };
    render();
  };
  root.querySelectorAll('[data-day]').forEach((btn) => {
    btn.onclick = () => {
      state.selected = { day: Number(btn.dataset.day), month, year };
      render();
    };
  });
}

function shiftMonth(delta) {
  let m = state.monthView.month + delta;
  let y = state.monthView.year;
  if (m < 1) { m = 12; y--; }
  if (m > 12) { m = 1; y++; }
  state.monthView = { month: m, year: y };
  render();
}

function computeConvertResult() {
  const c = state.convert;
  const d = parseInt(c.day, 10);
  const m = parseInt(c.month, 10);
  const y = parseInt(c.year, 10);
  if (!Number.isInteger(d) || !Number.isInteger(m) || !Number.isInteger(y)) return { error: 'Vui lòng nhập đủ ngày, tháng, năm.' };
  if (y < 1900 || y > 2100) return { error: 'Hỗ trợ chuẩn xác nhất từ năm 1900 đến 2100.' };
  if (m < 1 || m > 12) return { error: 'Tháng phải từ 1 đến 12.' };

  if (c.mode === 'solar_to_lunar') {
    const max = getSolarMonthDays(m, y);
    if (d < 1 || d > max) return { error: `Tháng ${m}/${y} dương lịch chỉ có ${max} ngày.` };
    const lunar = convertSolar2Lunar(d, m, y);
    return { solar: { day: d, month: m, year: y }, lunar, canChi: getFullCanChi(lunar, 8, true), term: getSolarTermForDate(d, m, y), astro: getDayAstrology(lunar) };
  }
  const leapM = getLeapMonthOfYear(y);
  if (c.isLeap && leapM !== m) {
    return { error: leapM === 0 ? `Năm âm lịch ${y} không có tháng nhuận.` : `Năm âm lịch ${y} chỉ nhuận tháng ${leapM}.` };
  }
  const len = getLunarMonthLength(m, y, c.isLeap);
  if (d < 1 || d > len) return { error: `Tháng ${m}${c.isLeap ? ' nhuận' : ''} năm ${y} chỉ có ${len} ngày.` };
  const solar = convertLunar2Solar(d, m, y, c.isLeap);
  const lunar = convertSolar2Lunar(solar.day, solar.month, solar.year);
  return { solar, lunar, canChi: getFullCanChi(lunar, 8, true), term: getSolarTermForDate(solar.day, solar.month, solar.year), astro: getDayAstrology(lunar) };
}

function renderConvert() {
  const c = state.convert;
  const res = computeConvertResult();
  root.innerHTML = `
    <div>
      <h1 class="page-title">Đổi ngày Âm ↔ Dương</h1>
      <p class="page-sub">Thuật toán Hồ Ngọc Đức — chuẩn Việt Nam (UTC+7)</p>
    </div>

    <div class="seg">
      <button type="button" class="${c.mode === 'solar_to_lunar' ? 'active' : ''}" data-cmode="solar_to_lunar">Dương → Âm</button>
      <button type="button" class="${c.mode === 'lunar_to_solar' ? 'active' : ''}" data-cmode="lunar_to_solar">Âm → Dương</button>
    </div>

    <section class="card">
      <div class="form-grid">
        <div class="field"><label for="c-day">Ngày</label><input id="c-day" class="input num" type="number" min="1" max="31" value="${escapeHtml(c.day)}" /></div>
        <div class="field"><label for="c-month">Tháng</label><input id="c-month" class="input num" type="number" min="1" max="12" value="${escapeHtml(c.month)}" /></div>
        <div class="field"><label for="c-year">Năm</label><input id="c-year" class="input num" type="number" min="1900" max="2100" value="${escapeHtml(c.year)}" /></div>
      </div>
      ${c.mode === 'lunar_to_solar' ? `<div class="switch-row" style="margin-top:8px;"><label for="c-leap">Là tháng nhuận</label><input id="c-leap" type="checkbox" ${c.isLeap ? 'checked' : ''} style="width:20px;height:20px;" /></div>` : ''}
      <div class="btn-row" style="margin-top:12px;">
        <button class="btn btn-outline btn-sm" type="button" id="preset-today">Hôm nay</button>
        <button class="btn btn-outline btn-sm" type="button" id="preset-1985">Tết 1985 (VN)</button>
        <button class="btn btn-outline btn-sm" type="button" id="preset-2007">Tết 2007 (VN)</button>
        <button class="btn btn-outline btn-sm" type="button" id="preset-2030">Tết 2030 (VN)</button>
      </div>
    </section>

    ${res.error ? `<section class="card" style="background:var(--warn-soft);border-color:var(--warn);color:var(--warn);font-weight:600;">${escapeHtml(res.error)}</section>` : `
    <section class="card">
      <div class="bloc-foot-label">Dương lịch</div>
      <div class="page-title num" style="font-size:1.3rem;margin-bottom:12px;">${WEEKDAY_NAMES_VI[getWeekdayIndex(res.lunar.jd)]}, ${pad2(res.solar.day)}/${pad2(res.solar.month)}/${res.solar.year}</div>
      <div class="bloc-foot-label">Âm lịch Việt Nam (UTC+7)</div>
      <div class="page-title primary-text" style="font-size:1.3rem;margin-bottom:6px;">${escapeHtml(formatLunarFull(res.lunar, res.canChi.year.name))}</div>
      <div class="page-sub">Ngày ${escapeHtml(res.canChi.day.name)} · Tháng ${escapeHtml(res.canChi.month.name)} · Tiết ${escapeHtml(res.term.name)} · ${escapeHtml(res.astro.dayQuality.label)}</div>
      <button class="btn btn-primary" type="button" id="btn-copy-conv" style="margin-top:14px;width:100%;">Sao chép kết quả</button>
    </section>`}
  `;

  root.querySelectorAll('[data-cmode]').forEach((b) => {
    b.onclick = () => { state.convert.mode = b.dataset.cmode; render(); };
  });
  ['day', 'month', 'year'].forEach((k) => {
    const el = document.getElementById(`c-${k}`);
    el.onchange = () => { state.convert[k] = el.value; render(); };
  });
  const leapEl = document.getElementById('c-leap');
  if (leapEl) leapEl.onchange = () => { state.convert.isLeap = leapEl.checked; render(); };

  const applyPreset = (d, m, y) => {
    state.convert = { mode: 'solar_to_lunar', day: String(d), month: String(m), year: String(y), isLeap: false };
    render();
  };
  document.getElementById('preset-today').onclick = () => { const t = getTodayVn(); applyPreset(t.day, t.month, t.year); };
  document.getElementById('preset-1985').onclick = () => applyPreset(21, 1, 1985);
  document.getElementById('preset-2007').onclick = () => applyPreset(17, 2, 2007);
  document.getElementById('preset-2030').onclick = () => applyPreset(2, 2, 2030);

  const copyBtn = document.getElementById('btn-copy-conv');
  if (copyBtn && !res.error) {
    copyBtn.onclick = async () => {
      const txt = `Dương lịch: ${WEEKDAY_NAMES_VI[getWeekdayIndex(res.lunar.jd)]}, ${pad2(res.solar.day)}/${pad2(res.solar.month)}/${res.solar.year}\nÂm lịch (UTC+7): ${formatLunarFull(res.lunar, res.canChi.year.name)}\nNgày ${res.canChi.day.name} · Tháng ${res.canChi.month.name} · Tiết ${res.term.name}`;
      await navigator.clipboard?.writeText(txt).catch(() => {});
      showToast('Đã sao chép kết quả đổi ngày');
    };
  }
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportIcs() {
  if (!state.events.length) {
    showToast('Chưa có ngày giỗ hoặc sinh nhật để xuất.');
    return;
  }
  const today = getTodayVn();
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LichVietPro//NguyenDucNgoc//VI',
    'CALSCALE:GREGORIAN',
    'X-WR-TIMEZONE:Asia/Ho_Chi_Minh',
  ];
  for (const e of state.events) {
    for (const occ of getNextOccurrences(e, today, 5)) {
      const end = addDays(occ.day, occ.month, occ.year, 1);
      const prefix = e.category === 'gio' ? '[Giỗ] ' : '[Sinh nhật] ';
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${e.id}-${occ.year}-${occ.month}-${occ.day}@lichviet.pro`);
      lines.push(`DTSTART;VALUE=DATE:${occ.year}${pad2(occ.month)}${pad2(occ.day)}`);
      lines.push(`DTEND;VALUE=DATE:${end.year}${pad2(end.month)}${pad2(end.day)}`);
      lines.push(`SUMMARY:${(prefix + e.title).replace(/[,;]/g, ' ')}`);
      lines.push('END:VEVENT');
    }
  }
  lines.push('END:VCALENDAR');
  downloadFile('lich-viet-pro.ics', lines.join('\r\n'), 'text/calendar;charset=utf-8');
  showToast('Đã tải xuống file lịch .ics (5 năm tới)');
}

function renderEvents() {
  const nowVn = getTodayVn();
  const tab = state.eventsTab;
  const list = state.events
    .filter((e) => e.category === (tab === 'gio' ? 'gio' : 'birthday'))
    .map((e) => ({ e, next: getNextOccurrence(e, nowVn) }))
    .sort((a, b) => (a.next?.daysUntil ?? 9999) - (b.next?.daysUntil ?? 9999));

  root.innerHTML = `
    <div class="page-head">
      <div>
        <h1 class="page-title">Ngày giỗ, Sinh nhật & Ghi chú</h1>
        <p class="page-sub">Lưu riêng tư ngay trên trình duyệt (localStorage) · xuất được .ics</p>
      </div>
      <div class="btn-row">
        <button class="btn btn-outline btn-sm" type="button" id="btn-ics">Xuất .ics</button>
        <button class="btn btn-outline btn-sm" type="button" id="btn-json">Sao lưu JSON</button>
      </div>
    </div>

    <div class="seg">
      <button type="button" class="${tab === 'gio' ? 'active' : ''}" data-etab="gio">Ngày giỗ</button>
      <button type="button" class="${tab === 'birthday' ? 'active' : ''}" data-etab="birthday">Sinh nhật</button>
      <button type="button" class="${tab === 'note' ? 'active' : ''}" data-etab="note">Ghi chú</button>
    </div>

    ${tab === 'note' ? `
      <form class="card" id="note-form" style="display:flex;flex-direction:column;gap:10px;">
        <div class="field"><label for="n-title">Ghi chú / Công việc mới</label><input class="input" id="n-title" required placeholder="VD: Mua hoa cúng Rằm" /></div>
        <div class="field"><label for="n-body">Nội dung</label><textarea class="textarea" id="n-body" placeholder="Chi tiết thêm..."></textarea></div>
        <button class="btn btn-primary" type="submit">Lưu ghi chú</button>
      </form>
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${state.notes.length ? state.notes.map((n) => `
          <div class="item-card">
            <input type="checkbox" data-toggle-note="${n.id}" ${n.isDone ? 'checked' : ''} style="width:20px;height:20px;" />
            <div class="item-body">
              <div class="item-title ${n.isDone ? 'done-text' : ''}">${escapeHtml(n.title)}</div>
              ${n.content ? `<div class="item-sub">${escapeHtml(n.content)}</div>` : ''}
            </div>
            <button class="btn btn-outline btn-sm" type="button" data-del-note="${n.id}">Xóa</button>
          </div>
        `).join('') : '<div class="card empty-state">Chưa có ghi chú nào.</div>'}
      </div>
    ` : `
      <form class="card" id="evt-form" style="display:flex;flex-direction:column;gap:10px;">
        <div class="field"><label for="e-title">${tab === 'gio' ? 'Tên ngày giỗ' : 'Tên người thân / bạn bè'}</label><input class="input" id="e-title" required placeholder="${tab === 'gio' ? 'VD: Giỗ Ông Nội' : 'VD: Sinh nhật Mẹ'}" /></div>
        <div class="form-grid">
          <div class="field"><label for="e-cal">Loại lịch</label><select class="select" id="e-cal"><option value="lunar" ${tab === 'gio' ? 'selected' : ''}>Âm lịch</option><option value="solar" ${tab === 'birthday' ? 'selected' : ''}>Dương lịch</option></select></div>
          <div class="field"><label for="e-day">Ngày</label><input class="input num" id="e-day" type="number" min="1" max="31" value="15" required /></div>
          <div class="field"><label for="e-month">Tháng</label><input class="input num" id="e-month" type="number" min="1" max="12" value="7" required /></div>
        </div>
        <div class="form-grid" style="grid-template-columns:1fr 1fr;">
          <div class="field"><label for="e-year">Năm sinh/mất (tùy chọn)</label><input class="input num" id="e-year" type="number" min="1900" max="2100" placeholder="VD: 1965" /></div>
          <div class="field"><label for="e-short">Nếu ngày 30 gặp tháng thiếu</label><select class="select" id="e-short"><option value="prev_day">Lùi về 29</option><option value="next_day">Sang mùng 1</option></select></div>
        </div>
        <button class="btn btn-primary" type="submit">Thêm ${tab === 'gio' ? 'ngày giỗ' : 'sinh nhật'}</button>
      </form>
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${list.length ? list.map(({ e, next }) => {
          const tuoi = tab === 'birthday' && e.year ? getTuoiMu(e.year, next?.year || nowVn.year) : null;
          return `
            <div class="item-card">
              <div class="item-icon">${tab === 'gio' ? ICONS.flame : ICONS.gift}</div>
              <div class="item-body">
                <div class="item-title">${escapeHtml(e.title)}</div>
                <div class="item-sub num">${e.calendarType === 'lunar' ? 'Âm lịch' : 'Dương lịch'}: ${pad2(e.day)}/${pad2(e.month)}${tuoi ? ` · ${tuoi} tuổi mụ` : ''}</div>
                ${next ? `<div class="primary-text num" style="font-size:0.82rem;font-weight:700;">Kỳ tới: ${pad2(next.day)}/${pad2(next.month)}/${next.year} (${next.daysUntil === 0 ? 'Hôm nay' : `còn ${next.daysUntil} ngày`})</div>` : ''}
                ${next?.adjustedNote ? `<div class="warn-text" style="font-size:0.76rem;">${escapeHtml(next.adjustedNote)}</div>` : ''}
              </div>
              <button class="btn btn-outline btn-sm" type="button" data-del-evt="${e.id}">Xóa</button>
            </div>
          `;
        }).join('') : `<div class="card empty-state">Chưa có ${tab === 'gio' ? 'ngày giỗ' : 'sinh nhật'} nào.</div>`}
      </div>
    `}
  `;

  root.querySelectorAll('[data-etab]').forEach((b) => { b.onclick = () => { state.eventsTab = b.dataset.etab; render(); }; });
  document.getElementById('btn-ics').onclick = exportIcs;
  document.getElementById('btn-json').onclick = () => {
    downloadFile('lich-viet-pro-backup.json', JSON.stringify({ app: 'LichVietPro', events: state.events, notes: state.notes }, null, 2), 'application/json');
    showToast('Đã tải xuống file sao lưu JSON');
  };

  const nForm = document.getElementById('note-form');
  if (nForm) {
    nForm.onsubmit = (ev) => {
      ev.preventDefault();
      const title = document.getElementById('n-title').value.trim();
      const content = document.getElementById('n-body').value.trim();
      if (!title) return;
      state.notes.unshift({ id: `n_${Date.now()}`, title, content, isDone: false });
      saveNotes();
      showToast('Đã lưu ghi chú');
      render();
    };
  }
  const eForm = document.getElementById('evt-form');
  if (eForm) {
    eForm.onsubmit = (ev) => {
      ev.preventDefault();
      const title = document.getElementById('e-title').value.trim();
      const calendarType = document.getElementById('e-cal').value;
      const day = parseInt(document.getElementById('e-day').value, 10);
      const month = parseInt(document.getElementById('e-month').value, 10);
      const yearRaw = document.getElementById('e-year').value.trim();
      const shortMonthRule = document.getElementById('e-short').value;
      if (!title || !day || !month) return;
      state.events.push({
        id: `e_${Date.now()}`,
        title,
        category: tab,
        calendarType,
        day,
        month,
        year: yearRaw ? parseInt(yearRaw, 10) : null,
        isLeapMonth: false,
        repeatYearly: true,
        shortMonthRule,
      });
      saveEvents();
      showToast('Đã lưu thành công');
      render();
    };
  }
  root.querySelectorAll('[data-del-evt]').forEach((b) => {
    b.onclick = () => {
      state.events = state.events.filter((x) => x.id !== b.dataset.delEvt);
      saveEvents();
      render();
    };
  });
  root.querySelectorAll('[data-toggle-note]').forEach((c) => {
    c.onchange = () => {
      const target = state.notes.find((x) => x.id === c.dataset.toggleNote);
      if (target) target.isDone = c.checked;
      saveNotes();
      render();
    };
  });
  root.querySelectorAll('[data-del-note]').forEach((b) => {
    b.onclick = () => {
      state.notes = state.notes.filter((x) => x.id !== b.dataset.delNote);
      saveNotes();
      render();
    };
  });
}

const WMO = {
  0: 'Trời quang',
  1: 'Ít mây',
  2: 'Có mây',
  3: 'Nhiều mây',
  45: 'Sương mù',
  51: 'Mưa phùn',
  61: 'Mưa nhỏ',
  63: 'Mưa vừa',
  65: 'Mưa to',
  80: 'Mưa rào',
  95: 'Dông sét',
};

async function loadWeather() {
  const prov = PROVINCES_VN.find((p) => p.id === state.settings.provinceId) || DEFAULT_PROVINCE;
  state.weatherLoading = true;
  state.weatherError = '';
  render();
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${prov.lat}&longitude=${prov.lon}` +
      '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&timezone=Asia%2FBangkok&forecast_days=7';
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const json = await res.json();
    state.weather = {
      name: prov.name,
      at: new Date().toLocaleString('vi-VN'),
      current: {
        temp: Math.round(json.current.temperature_2m),
        feels: Math.round(json.current.apparent_temperature),
        humidity: Math.round(json.current.relative_humidity_2m),
        wind: Math.round(json.current.wind_speed_10m),
        code: json.current.weather_code,
      },
      daily: json.daily.time.map((date, i) => ({
        date,
        code: json.daily.weather_code[i],
        min: Math.round(json.daily.temperature_2m_min[i]),
        max: Math.round(json.daily.temperature_2m_max[i]),
        rain: json.daily.precipitation_probability_max[i],
      })),
      offline: false,
    };
    localStorage.setItem(KEYS.weather, JSON.stringify(state.weather));
  } catch {
    if (state.weather) {
      state.weather.offline = true;
    } else {
      state.weatherError = 'Không tải được thời tiết (có thể đang mất mạng).';
    }
  } finally {
    state.weatherLoading = false;
    render();
  }
}

function renderUtils() {
  const sub = state.utilSub;
  let body = '';

  if (sub === 'weather') {
    const w = state.weather;
    body = `
      <section class="card">
        <div class="field">
          <label for="prov-sel">Chọn tỉnh / thành phố (63 tỉnh thành VN)</label>
          <select id="prov-sel" class="select">
            ${PROVINCES_VN.map((p) => `<option value="${p.id}" ${p.id === state.settings.provinceId ? 'selected' : ''}>${escapeHtml(p.name)} (${p.region})</option>`).join('')}
          </select>
        </div>
        <button class="btn btn-primary btn-sm" id="btn-w-refresh" type="button" style="margin-top:10px;">Cập nhật dự báo</button>
      </section>
      ${state.weatherLoading ? '<div class="card empty-state">Đang tải dự báo thời tiết…</div>' :
        state.weatherError ? `<div class="card" style="background:var(--warn-soft);color:var(--warn);">${escapeHtml(state.weatherError)}</div>` :
        w ? `
        <section class="card weather-hero">
          <div class="page-sub">${escapeHtml(w.name)}${w.offline ? ' · (bản lưu offline)' : ''}</div>
          <div class="weather-temp num">${w.current.temp}°C</div>
          <div style="font-weight:700;margin-top:4px;">${WMO[w.current.code] || 'Nhiều mây'}</div>
          <div class="page-sub" style="margin-top:8px;">Cảm giác ${w.current.feels}°C · Độ ẩm ${w.current.humidity}% · Gió ${w.current.wind} km/h</div>
          <div class="page-sub" style="font-size:0.74rem;margin-top:4px;">Cập nhật: ${escapeHtml(w.at)}</div>
        </section>
        <section class="card">
          <h2 style="font-size:1rem;margin-bottom:6px;">Dự báo 7 ngày tới</h2>
          ${w.daily.map((d) => `
            <div class="weather-day">
              <span class="num">${d.date.slice(8, 10)}/${d.date.slice(5, 7)}</span>
              <span>${WMO[d.code] || 'Nhiều mây'}</span>
              <span class="good-text num" style="text-align:right;">${d.rain}%</span>
              <span class="num" style="text-align:right;font-weight:700;">${d.min}°/${d.max}°</span>
            </div>
          `).join('')}
        </section>` : '<div class="card empty-state">Nhấn “Cập nhật dự báo” để xem thời tiết.</div>'}
    `;
  } else if (sub === 'auspicious') {
    const a = state.auspicious;
    const by = parseInt(a.birthYear, 10);
    const validBy = Number.isInteger(by) && by >= 1920 && by <= a.year ? by : null;
    const kl = validBy ? checkKimLau(validBy, a.year) : null;
    const ho = validBy ? checkHoangOc(validBy, a.year) : null;
    const tt = validBy ? checkTamTai(validBy, a.year) : null;
    const days = evaluateMonthDays(a.month, a.year, a.purpose, validBy)
      .filter((d) => d.isRecommended)
      .sort((x, y) => y.score - x.score);

    body = `
      <div class="ref-badge" style="margin-top:0;">${ICONS.info}<span>Gợi ý tham khảo theo lịch pháp truyền thống Việt Nam.</span></div>
      <section class="card" style="display:flex;flex-direction:column;gap:10px;">
        <div class="form-grid">
          <div class="field"><label for="a-purp">Mục đích</label><select class="select" id="a-purp"><option value="wedding" ${a.purpose === 'wedding' ? 'selected' : ''}>Cưới hỏi</option><option value="groundbreaking" ${a.purpose === 'groundbreaking' ? 'selected' : ''}>Động thổ</option><option value="move_in" ${a.purpose === 'move_in' ? 'selected' : ''}>Nhập trạch</option></select></div>
          <div class="field"><label for="a-month">Tháng</label><input class="input num" id="a-month" type="number" min="1" max="12" value="${a.month}" /></div>
          <div class="field"><label for="a-year">Năm</label><input class="input num" id="a-year" type="number" min="1900" max="2100" value="${a.year}" /></div>
        </div>
        <div class="field"><label for="a-by">Năm sinh (tùy chọn)</label><input class="input num" id="a-by" type="number" min="1920" max="2026" placeholder="VD: 1995" value="${escapeHtml(a.birthYear)}" /></div>
        ${validBy ? `<div class="preview-box"><strong>Tham khảo năm ${a.year} (${kl.tuoiMu} tuổi mụ):</strong><br/>• Kim Lâu: ${escapeHtml(kl.detail)}<br/>• Hoang Ốc: ${escapeHtml(ho.name)} (${ho.isGood ? 'tốt' : 'cân nhắc'})<br/>• Tam Tai: ${escapeHtml(tt.detail)}</div>` : ''}
      </section>
      ${days.map((d) => `
        <div class="card">
          <div class="page-head">
            <div>
              <strong class="num">${escapeHtml(d.weekday)}, ${pad2(d.solar.day)}/${pad2(d.solar.month)}/${d.solar.year}</strong>
              <div class="primary-text num" style="font-size:0.84rem;font-weight:600;">Âm lịch ${pad2(d.lunar.day)}/${pad2(d.lunar.month)} · Ngày ${escapeHtml(d.dayCanChi)}</div>
            </div>
            <span class="chip" style="background:var(--good-soft);color:var(--good);">${d.score} điểm</span>
          </div>
          <div class="page-sub" style="margin-top:6px;">${escapeHtml(d.reasons.join(' · '))}</div>
          <div class="page-sub" style="margin-top:4px;">Giờ đẹp: ${d.goodHours.map((h) => `${h.chiName} (${h.range.slice(0, 5)})`).join(', ')}</div>
        </div>
      `).join('')}
    `;
  } else if (sub === 'festivals') {
    const ftab = state.festivalTab;
    body = `
      <div class="seg">
        <button type="button" class="${ftab === 'festivals' ? 'active' : ''}" data-ftab="festivals">Lễ hội VN</button>
        <button type="button" class="${ftab === 'lunar' ? 'active' : ''}" data-ftab="lunar">Lễ Âm</button>
        <button type="button" class="${ftab === 'solar' ? 'active' : ''}" data-ftab="solar">Lễ Dương</button>
      </div>
      ${ftab === 'festivals'
        ? FESTIVALS_VN.map((f) => `
            <div class="card">
              <div style="font-weight:700;color:var(--primary);">${escapeHtml(f.name)}</div>
              <div style="font-size:0.8rem;color:var(--accent);font-weight:700;margin:2px 0 6px;">${escapeHtml(f.timeLabel)} · ${escapeHtml(f.region)}</div>
              <div style="font-size:0.88rem;"><strong>Phong tục:</strong> ${escapeHtml(f.customs)}</div>
              <div class="page-sub" style="margin-top:4px;"><strong>Ý nghĩa:</strong> ${escapeHtml(f.meaning)}</div>
            </div>
          `).join('')
        : (ftab === 'lunar' ? LUNAR_HOLIDAYS : SOLAR_HOLIDAYS).map((h) => `
            <div class="item-card">
              <div class="chip num" style="min-width:62px;text-align:center;">${pad2(h.day)}/${pad2(h.month)}</div>
              <div class="item-body"><div class="item-title">${escapeHtml(h.name)}</div><div class="item-sub">${escapeHtml(h.desc)}</div></div>
            </div>
          `).join('')}
    `;
  } else if (sub === 'prayer') {
    const active = VAN_KHAN_LIST.find((x) => x.id === state.prayerActiveId);
    if (active) {
      body = `
        <section class="card">
          <div class="page-head">
            <button class="btn btn-outline btn-sm" id="p-back" type="button">← Danh sách</button>
            <div class="btn-row">
              <button class="btn btn-outline btn-sm" id="p-minus" type="button">A-</button>
              <button class="btn btn-outline btn-sm" id="p-plus" type="button">A+</button>
            </div>
          </div>
          <h2 class="page-title" style="font-size:1.25rem;margin-top:12px;">${escapeHtml(active.title)}</h2>
          <div class="page-sub">${escapeHtml(active.occasion)}</div>
          <div class="prayer-text" style="font-size:${state.prayerSize}px;">${escapeHtml(active.content)}</div>
          <div class="ref-badge">${ICONS.info}<span>Văn khấn tham khảo theo nghi lễ truyền thống Việt Nam.</span></div>
        </section>
      `;
    } else {
      const q = state.prayerQuery.trim().toLowerCase();
      const items = q
        ? VAN_KHAN_LIST.filter((x) => (x.title + x.category + x.occasion).toLowerCase().includes(q))
        : VAN_KHAN_LIST;
      body = `
        <input class="input" id="p-search" placeholder="Tìm văn khấn (giỗ, mùng 1, giao thừa, động thổ...)" value="${escapeHtml(state.prayerQuery)}" />
        ${items.map((p) => `
          <button type="button" class="item-card" data-prayer="${p.id}" style="width:100%;text-align:left;cursor:pointer;">
            <div class="item-icon">${ICONS.book}</div>
            <div class="item-body">
              <div class="item-title">${escapeHtml(p.title)}</div>
              <div class="item-sub">${escapeHtml(p.category)} · ${escapeHtml(p.occasion)}</div>
            </div>
          </button>
        `).join('')}
      `;
    }
  } else if (sub === 'settings') {
    body = `
      <section class="card">
        <div class="switch-row"><span>Giao diện tối (Dark Mode)</span><input type="checkbox" id="s-dark" ${state.settings.theme === 'dark' ? 'checked' : ''} style="width:20px;height:20px;" /></div>
        <div class="switch-row"><span>Chế độ chữ lớn</span><input type="checkbox" id="s-large" ${state.settings.largeText ? 'checked' : ''} style="width:20px;height:20px;" /></div>
        <div class="switch-row"><span>Tuần bắt đầu từ Thứ Hai</span><input type="checkbox" id="s-mon" ${state.settings.weekStartsMonday ? 'checked' : ''} style="width:20px;height:20px;" /></div>
        <div class="switch-row"><span>Đổi ngày Can Chi từ 23:00 (giờ Tý)</span><input type="checkbox" id="s-23h" ${state.settings.changeDayAt23h ? 'checked' : ''} style="width:20px;height:20px;" /></div>
        <div class="switch-row"><span>Hiệu ứng mùa lễ hội</span><input type="checkbox" id="s-fx" ${state.settings.seasonalEffects ? 'checked' : ''} style="width:20px;height:20px;" /></div>
      </section>
      <section class="card">
        <div style="font-weight:700;margin-bottom:4px;">Thêm ra màn hình chính (như app thật)</div>
        <div class="page-sub" style="margin-bottom:10px;">Cài phím tắt toàn màn hình trên iPhone (Safari) hoặc Android (Chrome) để mở nhanh và dùng offline.</div>
        <button class="btn btn-primary btn-sm" id="btn-install-settings" type="button">${ICONS.download}<span>Thêm ra màn hình chính</span></button>
      </section>
      <section class="card">
        <div style="font-weight:700;margin-bottom:4px;">Lịch Việt Pro Web (GitHub Pages)</div>
        <div class="page-sub">Phát triển bởi Nguyễn Đức Ngọc · Bản quyền © 2026</div>
        <div class="page-sub" style="margin-top:6px;">Miễn phí · Tính toán trực tiếp trên trình duyệt theo giờ Việt Nam (UTC+7) · Hoạt động offline sau lần mở đầu tiên.</div>
      </section>
    `;
  }

  root.innerHTML = `
    <h1 class="page-title">Tiện ích</h1>
    <div class="btn-row">
      ${[
        ['weather', 'Thời tiết'],
        ['auspicious', 'Xem ngày'],
        ['festivals', 'Lễ hội'],
        ['prayer', 'Văn khấn'],
        ['settings', 'Cài đặt'],
      ].map(([k, l]) => `<button type="button" class="btn ${sub === k ? 'btn-primary' : 'btn-outline'} btn-sm" data-usub="${k}">${l}</button>`).join('')}
    </div>
    ${body}
  `;

  root.querySelectorAll('[data-usub]').forEach((b) => {
    b.onclick = () => {
      state.utilSub = b.dataset.usub;
      if (state.utilSub === 'weather' && !state.weather && !state.weatherLoading) loadWeather();
      else render();
    };
  });

  if (sub === 'weather') {
    const sel = document.getElementById('prov-sel');
    if (sel) sel.onchange = () => { state.settings.provinceId = sel.value; saveSettings(); loadWeather(); };
    const rf = document.getElementById('btn-w-refresh');
    if (rf) rf.onclick = loadWeather;
  }
  if (sub === 'auspicious') {
    const p = document.getElementById('a-purp');
    const m = document.getElementById('a-month');
    const y = document.getElementById('a-year');
    const by = document.getElementById('a-by');
    if (p) p.onchange = () => { state.auspicious.purpose = p.value; render(); };
    if (m) m.onchange = () => { state.auspicious.month = Math.min(12, Math.max(1, parseInt(m.value, 10) || 1)); render(); };
    if (y) y.onchange = () => { state.auspicious.year = Math.min(2100, Math.max(1900, parseInt(y.value, 10) || 2026)); render(); };
    if (by) by.onchange = () => { state.auspicious.birthYear = by.value; render(); };
  }
  if (sub === 'festivals') {
    root.querySelectorAll('[data-ftab]').forEach((b) => { b.onclick = () => { state.festivalTab = b.dataset.ftab; render(); }; });
  }
  if (sub === 'prayer') {
    const ps = document.getElementById('p-search');
    if (ps) {
      ps.oninput = () => {
        const pos = ps.selectionStart ?? ps.value.length;
        state.prayerQuery = ps.value;
        render();
        const nextEl = document.getElementById('p-search');
        if (nextEl) {
          nextEl.focus();
          try { nextEl.setSelectionRange(pos, pos); } catch {}
        }
      };
    }
    root.querySelectorAll('[data-prayer]').forEach((b) => { b.onclick = () => { state.prayerActiveId = b.dataset.prayer; render(); }; });
    const pb = document.getElementById('p-back');
    if (pb) pb.onclick = () => { state.prayerActiveId = null; render(); };
    const pm = document.getElementById('p-minus');
    if (pm) pm.onclick = () => { state.prayerSize = Math.max(13, state.prayerSize - 2); render(); };
    const pp = document.getElementById('p-plus');
    if (pp) pp.onclick = () => { state.prayerSize = Math.min(28, state.prayerSize + 2); render(); };
  }
  if (sub === 'settings') {
    const bind = (id, key, map = (v) => v) => {
      const el = document.getElementById(id);
      if (el) el.onchange = () => { state.settings[key] = map(el.checked); saveSettings(); render(); };
    };
    bind('s-dark', 'theme', (v) => (v ? 'dark' : 'light'));
    bind('s-large', 'largeText');
    bind('s-mon', 'weekStartsMonday');
    bind('s-23h', 'changeDayAt23h');
    bind('s-fx', 'seasonalEffects');
    const instSet = document.getElementById('btn-install-settings');
    if (instSet) instSet.onclick = openInstallPrompt;
  }
}

function render() {
  renderNav();
  if (state.route === 'today') renderToday();
  else if (state.route === 'month') renderMonth();
  else if (state.route === 'convert') renderConvert();
  else if (state.route === 'events') renderEvents();
  else renderUtils();
}

// Header quick toggles
function toggleTheme() {
  state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
  saveSettings();
}
function toggleFont() {
  state.settings.largeText = !state.settings.largeText;
  saveSettings();
}
document.getElementById('btn-theme-side').onclick = toggleTheme;
document.getElementById('btn-theme-mob').onclick = toggleTheme;
document.getElementById('btn-font-side').onclick = toggleFont;
document.getElementById('btn-font-mob').onclick = toggleFont;

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (state.route === 'today') {
    if (e.key === 'ArrowLeft') shiftSelected(-1);
    else if (e.key === 'ArrowRight') shiftSelected(1);
    else if (e.key.toLowerCase() === 't') {
      const n = getTodayVn();
      state.selected = { day: n.day, month: n.month, year: n.year };
      render();
    }
  } else if (state.route === 'month') {
    if (e.key === 'ArrowLeft') shiftMonth(-1);
    else if (e.key === 'ArrowRight') shiftMonth(1);
  }
});

// --- Install / Add-to-Home-Screen (iPhone Safari + Android Chrome) ---
let deferredInstallPrompt = null;

function isStandaloneApp() {
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator.standalone === true
  );
}

function detectPlatform() {
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isInApp = /Zalo|FBAN|FBAV|Instagram|Line|MicroMessenger|Messenger/i.test(ua);
  const isSafari = isIOS && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua) && !isInApp;
  const isAndroid = /Android/i.test(ua);
  return { isIOS, isSafari, isInApp, isAndroid };
}

function updateInstallButtons() {
  const hide = isStandaloneApp();
  ['btn-install-side', 'btn-install-mob'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = hide ? 'none' : '';
  });
}

function openInstallPrompt() {
  const modal = document.getElementById('install-modal');
  const body = document.getElementById('install-body');
  const actionBtn = document.getElementById('install-action');
  if (!modal || !body || !actionBtn) return;

  if (isStandaloneApp()) {
    showToast('Lịch Việt Pro đã được thêm ra màn hình chính!');
    return;
  }

  const p = detectPlatform();
  actionBtn.textContent = 'Đã hiểu';
  actionBtn.onclick = closeInstallModal;

  if (deferredInstallPrompt) {
    body.innerHTML = `
      <div>Nhấn nút <strong>Cài đặt ngay</strong> bên dưới để thêm biểu tượng <strong>Lịch Việt Pro</strong> ra màn hình chính và dùng offline toàn màn hình.</div>
    `;
    actionBtn.textContent = 'Cài đặt ngay';
    actionBtn.onclick = async () => {
      try {
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        closeInstallModal();
        updateInstallButtons();
      } catch {
        closeInstallModal();
      }
    };
  } else if (p.isIOS) {
    body.innerHTML = `
      ${!p.isSafari ? `<div class="install-warn">Bạn đang mở trong trình duyệt khác / ứng dụng chat. Hãy bấm <strong>Sao chép link</strong> rồi mở bằng <strong>Safari</strong> để thêm icon ra màn hình chính iPhone.</div>` : ''}
      <div class="install-step"><span class="step-num">1</span><div>Chạm nút <strong>Chia sẻ</strong> (${ICONS.share} ô vuông có mũi tên lên) ở thanh dưới cùng của <strong>Safari</strong>.</div></div>
      <div class="install-step"><span class="step-num">2</span><div>Cuộn xuống chọn <strong>Thêm vào MH chính</strong> (<em>Add to Home Screen</em>) ${ICONS.plusBox}.</div></div>
      <div class="install-step"><span class="step-num">3</span><div>Nhấn <strong>Thêm</strong> (<em>Add</em>) ở góc trên phải. Biểu tượng <strong>Lịch Việt Pro</strong> sẽ xuất hiện và mở toàn màn hình như app thật.</div></div>
    `;
  } else if (p.isAndroid) {
    body.innerHTML = `
      ${p.isInApp ? `<div class="install-warn">Bạn đang mở trong trình duyệt của ứng dụng chat. Hãy mở bằng <strong>Chrome</strong> để cài shortcut đẹp nhất.</div>` : ''}
      <div class="install-step"><span class="step-num">1</span><div>Chạm biểu tượng menu <strong>⋮</strong> ở góc trên phải trình duyệt <strong>Chrome</strong>.</div></div>
      <div class="install-step"><span class="step-num">2</span><div>Chọn <strong>Cài đặt ứng dụng</strong> hoặc <strong>Thêm vào màn hình chính</strong>.</div></div>
      <div class="install-step"><span class="step-num">3</span><div>Xác nhận <strong>Thêm / Cài đặt</strong> để mở Lịch Việt Pro toàn màn hình như app!</div></div>
    `;
  } else {
    body.innerHTML = `
      <div class="install-step"><span class="step-num">1</span><div>Trên máy tính (Chrome/Edge): nhấn biểu tượng <strong>Cài đặt</strong> ở bên phải thanh địa chỉ.</div></div>
      <div class="install-step"><span class="step-num">2</span><div>Trên <strong>iPhone</strong>: mở link này bằng <strong>Safari</strong> → nhấn <strong>Chia sẻ</strong> ${ICONS.share} → <strong>Thêm vào MH chính</strong>.</div></div>
    `;
  }

  modal.hidden = false;
}

function closeInstallModal() {
  const modal = document.getElementById('install-modal');
  if (modal) modal.hidden = true;
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  updateInstallButtons();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  updateInstallButtons();
  showToast('Đã cài Lịch Việt Pro ra màn hình chính!');
});

document.getElementById('btn-install-side')?.addEventListener('click', openInstallPrompt);
document.getElementById('btn-install-mob')?.addEventListener('click', openInstallPrompt);
document.getElementById('install-close')?.addEventListener('click', closeInstallModal);
document.getElementById('install-modal')?.addEventListener('click', (e) => {
  if (e.target.id === 'install-modal') closeInstallModal();
});
document.getElementById('install-copy')?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    showToast('Đã sao chép link Lịch Việt Pro');
  } catch {
    showToast('Không sao chép được — hãy copy link trên thanh địa chỉ');
  }
});

// Register offline Service Worker (works under github.io/<repo>/ subpath)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

applyPrefs();
updateInstallButtons();
render();

})();