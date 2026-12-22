/* მზის მდებარეობის გამოთვლა (Astronomical Almanac-ის დაბალი სიზუსტის ფორმულა, ცდომილება ~0.01°).
   ყველა კუთხე გრადუსებშია. გვერდი ამ ფაილიდან იღებს ყველა დროსა და მიმართულებას. */
const Sun = (() => {
  const R = Math.PI / 180;
  const sin = d => Math.sin(d * R), cos = d => Math.cos(d * R), tan = d => Math.tan(d * R);
  const asin = x => Math.asin(Math.max(-1, Math.min(1, x))) / R;
  const acos = x => Math.acos(Math.max(-1, Math.min(1, x))) / R;
  const mod = (a, n) => ((a % n) + n) % n;
  const DAY = 86400000;
  const HORIZON = -0.833;            // მზის ზედა კიდე + ატმოსფერული გარდატეხა

  // მზის ეკლიპტიკური და ეკვატორული კოორდინატები მოცემულ მომენტში (ms, UTC)
  function ecl(ms) {
    const n = ms / DAY + 2440587.5 - 2451545;
    const L = mod(280.460 + 0.9856474 * n, 360);
    const g = 357.528 + 0.9856003 * n;
    const lam = L + 1.915 * sin(g) + 0.020 * sin(2 * g);
    const eps = 23.439 - 0.0000004 * n;
    const ra = Math.atan2(cos(eps) * sin(lam), cos(lam)) / R;
    const dec = asin(sin(eps) * sin(lam));
    const eot = mod(L - 0.0057 - ra + 180, 360) - 180;   // დროის განტოლება, გრადუსებში
    return { lam: mod(lam, 360), eps, ra: mod(ra, 360), dec, eot };
  }

  const daysIn = y => (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)) / DAY;

  // ადგილის საათის სხვაობა UTC-სთან (საათებში) წლის ყოველი დღისთვის, ზაფხულის დროის ჩათვლით
  function offsets(tz, year) {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
    const out = [];
    for (let d = 0; d < daysIn(year); d++) {
      const ms = Date.UTC(year, 0, 1 + d, 12);
      const p = {};
      for (const x of f.formatToParts(new Date(ms))) p[x.type] = +x.value;
      out.push((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - ms) / 3600000);
    }
    return out;
  }

  // place = {lat, lon, off[]}; day = წლის დღე (0…), შეიძლება წილადიც; hour = ადგილობრივი საათი
  const offAt = (p, day) => p.off[Math.max(0, Math.min(p.off.length - 1, Math.floor(day)))];
  const msAt = (p, year, day, hour) => Date.UTC(year, 0, 1) + day * DAY + (hour - offAt(p, day)) * 3600000;

  function at(p, year, day, hour) {
    const s = ecl(msAt(p, year, day, hour));
    const H = (hour - offAt(p, day) - 12) * 15 + p.lon + s.eot;       // საათური კუთხე
    const alt = asin(sin(p.lat) * sin(s.dec) + cos(p.lat) * cos(s.dec) * cos(H));
    const az = mod(Math.atan2(-cos(s.dec) * sin(H), sin(s.dec) * cos(p.lat) - cos(s.dec) * sin(p.lat) * cos(H)) / R, 360);
    return { ...s, H, alt, az, gst: s.ra + H - p.lon };
  }

  // ერთი დღის მოვლენები: ამოსვლა, შუადღე, ჩასვლა
  function day(p, year, d) {
    const solve = side => {
      let h = 12 + offAt(p, d) - p.lon / 15, arg = 0;
      for (let i = 0; i < 6; i++) {
        const s = ecl(msAt(p, year, d, h));
        let H = 0;
        if (side) {
          arg = (sin(HORIZON) - sin(p.lat) * sin(s.dec)) / (cos(p.lat) * cos(s.dec));
          H = side * acos(arg);
        }
        h = 12 + offAt(p, d) + (H - p.lon - s.eot) / 15;
      }
      return { h, arg };
    };
    const noon = solve(0), r = solve(-1), t = solve(1);
    const polar = r.arg > 1 ? 'night' : r.arg < -1 ? 'day' : '';
    const n = at(p, year, d, noon.h);
    const out = { noon: noon.h, noonAlt: n.alt, noonAz: n.az, dec: n.dec, lam: n.lam, polar, len: polar ? (polar === 'day' ? 24 : 0) : t.h - r.h };
    if (!polar) {
      out.rise = r.h; out.set = t.h;
      out.riseAz = at(p, year, d, r.h).az; out.setAz = at(p, year, d, t.h).az;
    }
    return out;
  }

  // ბუნიობისა და მზებუდობის ზუსტი მომენტები (J. Meeus, Astronomical Algorithms, თავი 27)
  const K0 = [[2451623.80984, 365242.37404, 0.05169, -0.00411, -0.00057], [2451716.56767, 365241.62603, 0.00325, 0.00888, -0.00030],
    [2451810.21715, 365242.01767, -0.11575, 0.00337, 0.00078], [2451900.05952, 365242.74049, -0.06223, -0.00823, 0.00032]];
  const KT = [[485, 324.96, 1934.136], [203, 337.23, 32964.467], [199, 342.08, 20.186], [182, 27.85, 445267.112], [156, 73.14, 45036.886], [136, 171.52, 22518.443],
    [77, 222.54, 65928.934], [74, 296.72, 3034.906], [70, 243.58, 9037.513], [58, 119.81, 33718.147], [52, 297.17, 150.678], [50, 21.02, 2281.226],
    [45, 247.54, 29929.562], [44, 325.15, 31555.956], [29, 60.93, 4443.417], [18, 155.12, 67555.328], [17, 288.79, 4562.452], [16, 198.04, 62894.029],
    [14, 199.76, 31436.921], [12, 95.39, 14577.848], [12, 287.11, 31931.756], [12, 320.81, 34777.259], [9, 227.73, 1222.114], [8, 15.45, 16859.074]];
  function keyMoment(year, i) {
    const y = (year - 2000) / 1000, k = K0[i];
    const j = k[0] + y * (k[1] + y * (k[2] + y * (k[3] + y * k[4])));
    const T = (j - 2451545) / 36525, w = 35999.373 * T - 2.47;
    const dl = 1 + 0.0334 * cos(w) + 0.0007 * cos(2 * w);
    const S = KT.reduce((a, t) => a + t[0] * cos(t[1] + t[2] * T), 0);
    return (j + 0.00001 * S / dl - 2440587.5) * DAY - 70000;            // −70 წმ: ΔT
  }
  // იგივე, ადგილის კალენდრით: წლის დღის ნომერი (0 = 1 იანვარი)
  function keyDays(p, year) {
    const n = i => {
      const ms = keyMoment(year, i), d = (ms - Date.UTC(year, 0, 1)) / DAY;
      return Math.floor(d + offAt(p, d) / 24);
    };
    return { mar: n(0), jun: n(1), sep: n(2), dec: n(3) };
  }

  return { ecl, at, day, offsets, daysIn, keyDays, keyMoment, mod, sin, cos, tan, R, DAY };
})();
if (typeof module !== 'undefined') module.exports = Sun;
