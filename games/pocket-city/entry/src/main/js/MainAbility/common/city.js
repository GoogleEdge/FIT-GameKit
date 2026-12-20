import grid from './grid.js';
var get = grid.get,
  put = grid.set;
var names =
  '草地 林地 平原 河流 海岸 海洋 山地 矿藏 道路 主干路 高速路 桥梁 住宅区 木屋 叠墅 洋房 公寓 云邸 商业区 便利店 餐馆 商街 写字楼 购物城 工业区 作坊 仓库 纺织厂 机械厂 芯片厂 风机 光伏站 燃煤厂 生物电厂 聚光塔 水塔 泵站 净水厂 污水厂 淡化厂 小学 中学 职校 大学 科学院 诊所 急救站 医院 医学院 医疗城 警亭 派出所 警局 巡防署 指挥部 消防点 消防站 消防局 救援站 救援中心 巴士站 电车站 地铁站 火车站 枢纽 花园 球场 公园 植物园 湿地 回收站 转运站 处理厂 再生厂 生态园 商厦 矿业园 体育场 港口 机场 钟楼 展览馆 剧院 博物馆 星塔 拆除 平整'.split(
    ' ',
  );
var floor = Math.floor,
  min = Math.min,
  max = Math.max;
function clamp(n) {
  return max(0, min(100, floor(n)));
}
function group(t) {
  return floor((t - 30) / 5);
}
function road(t) {
  return t >= 8 && t < 12;
}
function level(t) {
  return (t - 12) % 6;
}
function price(t) {
  return t >= 85
    ? [8, 45][t - 85]
    : t < 12
      ? [12, 31, 65, 90][t - 8]
      : t < 30
        ? 18
        : 100 + (group(t) + 1) * 28 + ((t % 5) + 1) * ((t % 5) + 1) * 44;
}
function unlock(s, t) {
  return s.mode !== 1 || t < 30 || t >= 85 || s.rank >= (group(t) >= 9 ? 2 : 0) + (t % 5);
}
function rand(s) {
  s.r = (s.r * 16807) % 2147483647;
  return s.r % 1000;
}
function create(o, defer) {
  var s = {
    v: 2,
    seed: o.seed,
    r: o.seed + 1,
    mode: o.mode,
    land: o.land,
    d: o.d,
    goal: o.goal,
    events: o.events,
    harm: o.harm,
    offline: o.offline,
    name: o.name,
    day: 0,
    pop: 0,
    cash: [15000, 9500, 6400, 4200][o.d] + o.bonus,
    loan: 0,
    tax: [8, 8, 8],
    budget: [100, 100, 100, 100, 100, 100, 100, 100, 100],
    mood: 65,
    rank: 0,
    boom: 0,
    log: [],
    hist: [],
    guide: o.guide ? 1 : 0,
    won: false,
  };
  var city = { s: s, a: [], row: 0 };
  if (!defer) terrain(city, 64);
  return city;
}
// Generate consecutive rows so seeded random draws keep their original order.
function terrain(city, count) {
  var s = city.s,
    a = city.a,
    end = min(city.row + count, 64),
    i,
    x,
    y,
    u,
    b;
  for (y = city.row; y < end; y++) {
    var edge = s.land === 1 || s.land === 2 ? floor(4 * Math.sin((y + s.seed) / 7)) : 0;
    for (x = 0; x < 64; x++) {
      i = y * 64 + x;
      u = rand(s);
      b = u < 155 ? 1 : u < 175 ? 7 : u < 550 ? 2 : 0;

      if (s.land === 1 && Math.abs(x - 19 - edge) <= 1) b = 3;
      if (s.land === 2 && x > 43 + edge) b = x === 44 + edge ? 4 : 5;
      if (s.land === 3 && Math.abs(x - 32) > 9 && u < 550) b = 6;
      if (s.mode === 2 && s.goal === 3 && (x < 22 || x > 41 || y < 22 || y > 41)) b = 5;
      if (Math.abs(x - 32) < 8 && Math.abs(y - 32) < 5) b = 0;
      grid.append(a, i, b * 101);
    }
  }
  city.row = end;
  if (end < 64) return false;
  if (s.mode === 2) {
    s.guide = 0;
    s.pop = 84;
    for (x = 26; x < 39; x++) {
      i = 2048 + x;
      put(a, i, 8);
      put(a, i - 64, s.goal === 2 ? 17 : 16);
      put(
        a,
        i + 64,
        x === 26 ? 32 : x === 27 ? 37 : x < 31 ? 21 : s.goal === 1 ? 29 : s.goal === 2 ? 28 : 26,
      );
    }
    if (s.goal === 2) s.pop = 180;
    if (s.goal === 0) {
      s.loan = 4800;
      s.cash = 500;
    }
  }
  return true;
}
function plan(c, t, p, q) {
  if (t < 8 || t > 86 || p < 0 || q < 0 || p >= 4096 || q >= 4096) return { err: '地块越界' };
  var a = c.a,
    s = c.s,
    x = p % 64,
    y = floor(p / 64),
    X = q % 64,
    Y = floor(q / 64),
    ids = [],
    cost = 0,
    i,
    j,
    k,
    b,
    h;
  if (!unlock(s, t)) return { err: '生涯等级不足' };
  for (i = min(y, Y); i <= max(y, Y); i++)
    for (j = min(x, X); j <= max(x, X); j++) {
      if (road(t) && i !== y && j !== X) continue;
      k = i * 64 + j;
      h = get(a, k) % 100;
      b = floor(get(a, k) / 100) % 10;
      if (
        t === 85
          ? h < 8
          : t === 86
            ? h >= 8 || !b
            : t === 11
              ? (b !== 3 && b !== 5) || h >= 8
              : (h >= 8 && !(road(h) && road(t) && h !== 11)) || b === 3 || b === 5 || b === 6
      )
        return { err: '位置无效 ' + j + ',' + i };
      if (
        t === 78 &&
        (j === 63 || get(a, k + 1) % 100 !== 5) &&
        (j === 0 || get(a, k - 1) % 100 !== 5) &&
        get(a, k + 64) % 100 !== 5 &&
        get(a, k - 64) % 100 !== 5
      )
        return { err: '港口需紧邻海洋' };
      ids.push(k);
      cost += price(t) + (t === 86 ? (b === 5 ? 350 : b === 6 ? 125 : 0) : b === 1 && h < 8 ? 12 : 0);
      if (ids.length > 128) return { err: '单次最多128格' };
    }
  cost = s.mode === 3 ? 0 : floor((cost * (8 + s.d * 2)) / 10);
  return { ids: ids, cost: cost, t: t, err: cost > s.cash && s.mode !== 3 ? '余额不足' : '' };
}
function apply(c, p) {
  if (!p || p.err || p.used || c.work) return false;
  p.used = true;
  var s = c.s,
    a = c.a,
    old = [],
    t = p.t;
  for (var j = 0; j < p.ids.length; j++) {
    var i = p.ids[j],
      b = floor(get(a, i) / 100) % 10;
    old.push(get(a, i) % 1000);
    put(a, i, t === 86 ? 0 : b * 100 + (t === 85 ? b : t));
  }
  c.undo = { old: old, ids: p.ids, cost: p.cost, guide: s.guide };
  s.cash -= p.cost;
  if (s.guide && s.guide < 6 && [0, 8, 30, 35, 12, 24][s.guide] === t) s.guide++;
  c.dirty = true;
  return true;
}
function undo(c) {
  var u = c.undo;
  if (!u || c.work) return false;
  for (var j = 0; j < u.ids.length; j++) put(c.a, u.ids[j], u.old[j]);
  c.s.cash += u.cost;
  c.s.guide = u.guide;
  c.undo = null;
  c.dirty = true;
  return true;
}
function near(i, k) {
  return k === 0
    ? i - 64
    : k === 1
      ? i + 64
      : k === 2
        ? i % 64
          ? i - 1
          : -1
        : i % 64 === 63
          ? -1
          : i + 1;
}
// Each road component supplies only its own frontage. Upper digits are transient.

// Resume an interrupted flood fill from its cursor and stack. The caller
// owns the timer, so hiding the page can stop work without losing progress.
function step(c, budget) {
  var w = c.work,
    a = c.a,
    i,
    j,
    k,
    h,
    v;
  if (!w) {
    w = c.work = { b: 0, active: [], at: 0, q: [], net: 0 };
    c.dirty = true;
  }
  while (budget > 0) {
    if (w.b < 64) {
      var b = w.b++;
      if (!grid.compact(a, b)) {
        w.active.push(b);
        for (j = 0; j < 64; j++) a[b][j] %= 1000;
      }
      budget -= 64;
    } else if (w.q.length) {
      i = w.q.pop();
      for (k = 0; k < 4; k++) {
        h = near(i, k);
        v = get(a, h);
        if (v < 1000 && v % 100 >= 8) {
          put(a, h, v + w.net);
          if (road(v % 100)) w.q.push(h);
        }
      }
      budget -= 4;
    } else if (w.at < w.active.length * 64) {
      i = grid.position(w.active[w.at >> 6], w.at & 63);
      w.at++;
      v = get(a, i);
      if (v < 1000 && road(v % 100)) {
        w.net += 1000;
        put(a, i, v + w.net);
        w.q.push(i);
      }
      budget--;
    } else {
      c.blocks = w.active;
      c.work = null;
      c.dirty = false;
      return true;
    }
  }
  return false;
}
// Synchronous adapters for host callers. Watch callers schedule one slice at a time.
function drain(next) {
  while (next) next = next();
}
function scan(c) {
  drain(scanJob(c));
}
function tick(c) {
  drain(dayJob(c));
}
function scanJob(c) {
  function roadsSlice() {
    return step(c, 512) ? census(c) : roadsSlice;
  }
  return !c.net || c.dirty ? roadsSlice : census(c);
}
function block(i) {
  return floor(i / 512) * 8 + floor((i % 64) / 8);
}
function supply(c, i, k) {
  var n = floor(get(c.a, i) / 1000);
  return n ? clamp((100 * c.net[3 * n + k]) / max(1, c.net[3 * n + 2])) : 0;
}
function value(c, i, l) {
  var b = c.z[block(i)],
    t = get(c.a, i) % 100;
  if (l === 1) return b[10];
  if (l === 2 || l === 3) return supply(c, i, l - 2);
  if (l === 4) return b[11];
  if (l >= 5 && l <= 8) return b[l - 3];
  if (l === 9) return clamp(b[0] / 5);
  if (l === 10) return clamp(b[1] / 4);
  if (l === 11) return clamp(c.s.mood + 12 - b[11] / 3 - b[10] / 5);
  return t < 8 ? 0 : t < 12 ? 15 : t < 18 ? 32 : t < 24 ? 50 : t < 30 ? 70 : 100;
}
function census(c) {
  var s = c.s,
    a = c.a,
    z = [],
    net = [0, 0, 0],
    i,
    j,
    k,
    t,
    g,
    b,
    n,
    l,
    cap = 0,
    jobs = 0,
    shops = 0,
    ind = 0,
    special = 0,
    fees = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    bad = -1;
  var u = 0,
    end = c.blocks.length * 64,
    serviceByNet = [0];
  return first;
  function first() {
    if (!u) {
      if (c.z) {
        z = c.z;
        for (i = 0; i < 64; i++) for (j = 0; j < 12; j++) z[i][j] = 0;
      } else for (i = 0; i < 64; i++) z.push([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    }
    for (var stop = min(end, u + 256); u < stop; u++) {
      var raw = a[c.blocks[u >> 6]][u & 63];
      t = raw % 100;
      b = z[c.blocks[u >> 6]];
      if (t === 1) b[11]--;
      if (t < 8) continue;
      n = floor(raw / 1000) * 3;
      while (net.length <= n + 2) net.push(0, 0, 0);
      if (road(t)) {
        b[9] += ([12, 36, 95, 25][t - 8] * s.budget[6]) / 100;
        fees[6] += t === 8 ? 1 : 3;
        continue;
      }
      g = group(t);
      l = (t % 5) + 1;
      if (t >= 30) {
        k = min(g, 9);
        fees[k] += floor((price(t) / 40) * (k === 9 ? 1 : s.budget[k] / 100));
        if (t === 32) b[11] += 30;
      }
      if (!n) {
        bad = grid.position(c.blocks[u >> 6], u & 63);
        continue;
      }
      if (g === 0 || g === 1) net[n + g] += floor((l * 100 * s.budget[g]) / 100);
      else net[n + 2] += t < 30 ? 1 + level(t) * 2 : 4;
    }
    if (u < end) return first;
    c.net = net;
    c.z = z;
    u = 0;
    return second;
  }
  function second() {
    for (var stop = min(end, u + 256); u < stop; u++) {
      var area = c.blocks[u >> 6],
        raw = a[area][u & 63];
      t = raw % 100;
      if (t < 12) continue;
      var network = floor(raw / 1000),
        service = serviceByNet[network];
      if (service === undefined) {
        n = network * 3;
        service = serviceByNet[network] = clamp((100 * min(net[n], net[n + 1])) / max(1, net[n + 2]));
      }
      if (service < 100) bad = grid.position(area, u & 63);
      if (!service) continue;
      b = z[area];
      g = group(t);
      l = (t % 5) + 1;
      if (t < 30) {
        k = level(t);
        var units = floor((k * (k + 3) * service) / 100);
        if (t < 18) {
          cap += units;
          b[0] += units;
        } else {
          if (t < 24) shops += units;
          else {
            ind += units;
            b[11] += k * 5;
          }
          b[1] += units;
        }
      } else if (g >= 9) {
        l = (l * service) / 100;
        special += l * (t === 76 && floor(raw / 100) % 10 === 7 ? 50 : 16);
        b[1] += floor(l * 8);
        jobs += floor(l * 8);
      } else if (g >= 2) {
        // Only visit block centres in the Manhattan diamond. Own block always counts.
        i = grid.position(area, u & 63);
        var r = 3 + 2 * l,
          x = (i & 63) - 4,
          y = (i >> 6) - 4,
          amount = (l * 70 * s.budget[g] * service) / 10000;
        z[area][g] += amount;
        for (var by = max(0, (y - r + 7) >> 3); by <= min(7, (y + r) >> 3); by++) {
          var span = r - Math.abs(y - 8 * by);
          for (var bx = max(0, (x - span + 7) >> 3); bx <= min(7, (x + span) >> 3); bx++) {
            j = 8 * by + bx;
            if (j !== area) z[j][g] += amount;
          }
        }
      }
    }
    return u < end ? second : totals;
  }
  function totals() {
    var pollution = 0,
      traffic = 0,
      count = 0,
      cover = [0, 0, 0, 0, 0, 0, 0, 0, 0],
      sum = 0,
      upkeep = 0;
    for (i = 0; i < 64; i++) {
      b = z[i];
      var load = b[0] + b[1];
      if (load) count++;
      b[10] = clamp((60 * load) / max(1, b[9] + b[6]));
      traffic += b[10];
      b[11] = clamp(b[11] + b[10] / 5 - b[7] / 7 - b[8] / 8);
      if (load) pollution += b[11];
      for (j = 2; j <= 8; j++) {
        b[j] = clamp((b[j] * 100) / max(1, load));
        if (load) cover[j] += b[j];
      }
    }
    for (j = 2; j <= 8; j++) {
      cover[j] = floor(cover[j] / max(1, count));
      sum += cover[j];
    }
    for (j = 0; j < 10; j++) upkeep += fees[j];
    traffic = floor(traffic / max(1, count));
    pollution = floor(pollution / max(1, count));
    // Static land and network totals survive days without tile changes.
    c.totals = [cap, jobs, shops, ind, special, fees, bad, traffic, pollution, cover, sum, upkeep];
    economy(c);
  }
}
function economy(c) {
  var s = c.s,
    t = c.totals,
    cap = t[0],
    jobs = t[1],
    shops = t[2],
    ind = t[3],
    special = t[4],
    fees = t[5],
    bad = t[6],
    traffic = t[7],
    pollution = t[8],
    cover = t[9],
    sum = t[10],
    upkeep = t[11],
    i;
  jobs += ind + min(shops, 10 + floor(s.pop * 0.65));
  var workers = floor(s.pop * 0.6),
    filled = min(workers, jobs),
    unemp = workers ? 100 - clamp((100 * filled) / workers) : 0;
  var demand = [
    55 + jobs - workers - s.tax[0] * 2,
    35 + s.pop * 0.5 - shops - s.tax[1] * 2,
    50 + workers - ind - s.tax[2] * 2,
  ];
  for (i = 0; i < 3; i++) demand[i] = clamp(demand[i] + s.boom - traffic / 6);
  var mood = clamp(
    86 - s.d * 5 + sum / 18 - unemp * 0.33 - pollution * 0.4 - traffic * 0.22 - s.tax[0] * 1.6 + s.boom,
  );
  var ratio = filled / max(1, jobs),
    inc = [
      floor((s.pop * s.tax[0]) / 12),
      floor((min(shops, 10 + s.pop * 0.65) * ratio * s.tax[1]) / 7),
      floor((ind * ratio * s.tax[2]) / 8),
      floor(special * (0.25 + ratio)),
      s.pop < 50 && s.day < 30 ? 12 : 0,
    ];
  var pay = min(s.loan, 80),
    interest = Math.ceil(s.loan * 0.01),
    balance = -floor(upkeep * (0.8 + s.d * 0.2)) - pay - interest;
  for (i = 0; i < 5; i++) balance += inc[i];
  c.m = {
    bad: bad,
    cap: cap,
    jobs: jobs,
    filled: filled,
    unemp: unemp,
    mood: mood,
    cover: cover,
    traffic: traffic,
    poll: pollution,
    demand: demand,
    inc: inc,
    fees: fees,
    pay: pay,
    interest: interest,
    balance: balance,
    expense: floor(upkeep * (0.8 + s.d * 0.2)) + pay + interest,
  };
}
function event(c) {
  var s = c.s,
    m = c.m;
  if (!s.events || rand(s) >= s.events * (24 + s.d * 9)) return;
  var e = rand(s) % 13;
  if (e < 7 && !s.harm) e = 7 + (e % 6);
  if (
    (e === 0 && rand(s) < m.cover[5] * 9) ||
    (e === 3 && rand(s) > 150 + m.poll * 8) ||
    (e === 7 && m.traffic > 65)
  )
    return;
  var msg = '火灾 洪水 风暴 疫情 设备故障 衰退 企业停产 企业投资 新居民 旅游热 补助 庆典 繁荣'.split(' ')[
    e
  ];
  if (e < 5) {
    var i = rand(s) * 4;
    for (var j = 0; j < 4096; j++) {
      i = (i + 1) % 4096;
      if (typeof c.a[grid.page(i)] === 'string') {
        var skip = min(7 - (i & 7), 4095 - j);
        i += skip;
        j += skip;
        continue;
      }
      var t = get(c.a, i) % 100;
      if (e === 4 ? t >= 30 && t < 40 : t >= 12 && t < 30) break;
    }
    if (j === 4096) return;
    if (e !== 3) c.changed = true;
    if (e === 3) s.pop = floor(s.pop * 0.9);
    else if (e === 4) {
      put(c.a, i, (floor(get(c.a, i) / 100) % 10) * 101);
      c.dirty = true;
    } else put(c.a, i, get(c.a, i) - min(level(t), s.harm));
    s.damage = s.harm * 60;
    s.cash -= s.damage;
    msg += ' ' + (i % 64) + ',' + floor(i / 64);
    s.alert = i;
    s.alertUntil = s.day + 3;
    s.disaster = e;
  } else if (e < 7) s.boom = -12 * s.harm;
  else if (e === 8) s.pop = min(m.cap, s.pop + 24);
  else if (e === 12) s.boom = 24;
  else s.cash += e * 32;
  if (!s.locations) s.locations = [];
  s.locations.unshift(e < 5 ? i : -1);
  if (s.locations.length > 5) s.locations.pop();
  s.log.unshift(s.day + '日 ' + msg);
  if (s.log.length > 5) s.log.pop();
}
// Precompute the three disjoint daily subsets in original iteration order.
var residues = [[], [], []];
for (var cell = 0; cell < 64; cell++) residues[((cell >> 3) + (cell & 7)) % 3].push(cell);
function dayJob(c) {
  var before = !c.m || c.dirty ? scanJob(c) : null;
  function ready() {
    before = before();
    return before ? ready : begin;
  }
  function begin() {
    return grow(c);
  }
  return before ? ready : begin;
}
function grow(c) {
  var s = c.s,
    a = c.a;

  c.changed = false;
  var m = c.m;
  c.undo = null;
  s.day++;
  s.damage = 0;
  s.mood = m.mood;
  s.cash += m.balance;
  s.loan -= m.pay;
  var opening = s.cash - m.balance;
  var prev = s.pop,
    target = min(m.cap, Math.ceil(m.jobs * (1.25 + m.mood / 100)) + 10);
  if (m.mood < 35) target = min(m.cap, max(10, floor(s.pop * 0.85)));
  s.pop = min(m.cap, max(0, s.pop + max(-15, min(10 - 2 * s.d, target - s.pop))));

  if (s.guide === 6 && m.inc[0]) s.guide = 0;
  s.rank = max(s.rank, min(6, floor(Math.sqrt(s.pop / 40)), s.mood >= 45 && m.balance >= 0 ? 6 : 1));
  var cursor = 0;
  return advance;
  function advance() {
    for (var stop = min(cursor + 6, c.blocks.length); cursor < stop; cursor++) {
      var area = c.blocks[cursor],
        row = a[area],
        district = c.z[area];
      var offsets = residues[(s.day + (area >> 3) + (area & 7)) % 3];
      var live = clamp(s.mood + 12 - district[11] / 3 - district[10] / 5) > 28;
      for (var j = 0; j < offsets.length; j++) {
        var off = offsets[j],
          t = row[off] % 100;
        if (t < 12 || t >= 30) continue;
        var n = floor(row[off] / 1000) * 3;
        var l = level(t),
          d = m.demand[floor((t - 12) / 6)],
          good = live && n && 100 * min(c.net[n], c.net[n + 1]) >= 95 * max(1, c.net[n + 2]);
        if (good && d > l * 6 && l < 5 && rand(s) < 300 + d * 6) {
          row[off]++;
          c.changed = true;
        } else if (l && (!good || !d) && rand(s) < 220) {
          row[off]--;
          c.changed = true;
        }
      }
    }
    if (cursor < c.blocks.length) return advance;
    if (s.day % 30 === 0) s.boom = ((rand(s) % 11) - 5) * (1 + s.d);
    s.boom += s.boom > 0 ? -1 : s.boom < 0 ? 1 : 0;
    event(c);
    s.lastNet = s.cash - opening;
    if (
      s.mode === 2 &&
      m.cap >= 80 &&
      s.day > 3 &&
      s.pop >= 80 &&
      [!s.loan && s.cash >= 1000, m.poll < 15, m.traffic < 30, s.pop >= 600][s.goal]
    )
      s.won = true;
    s.hist.push([
      s.pop,
      m.balance + m.expense,
      m.expense + s.damage,
      m.demand[0],
      m.demand[1],
      m.demand[2],
      m.filled,
      s.mood,
      m.cover[2],
      s.pop - prev,
      m.cover[3],
      m.cover[4],
      m.cover[5],
      m.cover[6],
      m.cover[7],
      m.cover[8],
    ]);
    if (s.hist.length > 16) s.hist.shift();
    if (c.changed || c.dirty || !c.totals) return scanJob(c);
    economy(c);
  }
}
var groups = '道路 分区 电力 供水 教育 医疗 治安 消防 交通 绿化 环卫 产业 地标 拆除 平整 撤销'.split(' ');
var metrics =
  '人口 收入 支出 住宅需求 商业需求 工业需求 就业 满意 教育 净迁入 医疗 治安 消防 公交 绿化 环卫'.split(
    ' ',
  );
var sections = [
  [8, 9, 10, 11, 60, 61, 62, 63, 64],
  [12, 18, 24],
  [30, 31, 35, 36, 32, 33, 34, 37, 38, 39],
  [],
  [],
  [],
  [],
];
function range(a, b) {
  var out = [];
  for (var i = a; i <= b; i++) out.push(i);
  return out;
}
sections[3] = range(40, 59);
sections[4] = range(65, 74);
sections[5] = range(75, 79);
sections[6] = range(80, 84);
function coord(i) {
  return (i % 64) + ',' + floor(i / 64);
}
function finance(c) {
  var s = c.s,
    m = c.m,
    a = [
      '每日净额 ' + m.balance,
      '明日预计 ' + (s.cash + m.balance),
      '借款 1000 · 上限6000',
      '偿还 500 · 欠' + s.loan,
      '本息 ' + m.pay + ' + ' + m.interest,
    ];
  for (var i = 0; i < 3; i++) a.push(['住宅', '商业', '工业'][i] + '税 ' + s.tax[i] + '% 收' + m.inc[i]);
  a.push('特许收入 ' + m.inc[3], '补助 ' + m.inc[4]);
  for (i = 0; i < 9; i++) a.push(groups[i + 2] + ' ' + s.budget[i] + '% 费' + m.fees[i]);
  a.push('产业地标费 ' + m.fees[9], '上日净额 ' + (s.lastNet || 0), '灾害修复 ' + (s.damage || 0));
  return a;
}
function advice(c, targets) {
  var m = c.m,
    a = [];

  function flag(text, l, low) {
    var n = -1,
      best = low ? 101 : -1;
    for (var j = 0; j < 64; j++) {
      var z = c.z[j],
        q = (j % 8) * 8 + floor(j / 8) * 512 + 260,
        f = value(c, q, l);
      if (z[0] + z[1] && (low ? f < best : f > best)) {
        best = f;
        n = q;
      }
    }
    targets.push([n, l]);
    a.push((n < 0 ? '' : coord(n) + ' ') + text);
  }
  if (m.bad >= 0) {
    var net = floor(get(c.a, m.bad) / 1000) * 3;
    var power = value(c, m.bad, 2) < 100;
    targets.push([m.bad, power ? 2 : 3]);
    a.push(coord(m.bad) + (net ? (power ? ' 缺电·补电站' : ' 缺水·增水塔') : ' 断路·接主网'));
  }
  if (m.cap <= c.s.pop + 4) flag('住宅满·扩建', 9, false);
  if (m.traffic > 50) flag('拥堵·加公交', 1, false);
  if (m.unemp > 20) flag('失业·补岗位', 10, true);
  if (m.balance < 0) {
    targets.push(null);
    a.push('赤字·调整预算');
  }
  if (m.poll > 30) flag('污染·加绿化', 4, false);
  for (var j = 2; j <= 5; j++) if (m.cap && m.cover[j] < 45) flag('补建' + groups[j + 2], j + 3, true);
  return a.length ? a : ['各项运行平稳'];
}
function stats(c) {
  var m = c.m,
    a = [
      c.s.pop + '人 / 容量 ' + m.cap,
      '就业 ' + m.filled + ' / ' + m.jobs,
      '失业率 ' + m.unemp + '%',
      '满意 ' + m.mood + ' 污染 ' + m.poll,
      '拥堵 ' + m.traffic + '%',
    ];
  for (var i = 0; i < metrics.length; i++) a.push('趋势 · ' + metrics[i]);
  for (i = 2; i <= 8; i++) a.push(groups[i + 2] + '覆盖 ' + m.cover[i] + '%');
  return a;
}
function graph(c, i) {
  var h = c.s.hist,
    a = [],
    maxV = 1,
    minV = 0,
    j;
  for (j = 0; j < h.length; j++) {
    maxV = max(maxV, h[j][i] || 0);
    minV = min(minV, h[j][i] || 0);
  }
  for (var y = 4; y >= 0; y--) {
    var line = '';
    for (j = 0; j < h.length; j++)
      line += floor((4 * ((h[j][i] || 0) - minV)) / (maxV - minV)) === y ? '●' : '·';
    a.push(line);
  }
  return [metrics[i] + ' ' + minV + '~' + maxV, a];
}
function roads(c, i) {
  var mask = 0;
  for (var j = 0; j < 4; j++) {
    var k = i + [-64, 64, -1, 1][j],
      v = get(c.a, k) % 100;
    if (v >= 8 && v <= 11 && (j < 2 || floor(k / 64) === floor(i / 64))) mask += 1 << j;
  }
  return 85 + (mask || 12);
}
function mark(t) {
  return t < 8
    ? t === 3 || t === 5
      ? '#2682ba'
      : '#70aa68'
    : t < 12
      ? '#a2acb5'
      : t < 18
        ? '#45dca4'
        : t < 24
          ? '#67a0fa'
          : t < 30
            ? '#ffbb54'
            : '#ec7869';
}

function render(
  v,
  c,
  r,
  mini,
  layer,
  quality,
  scale,
  z,
  phase,
  slow,
  anchor,
  selected,
  proposal,
  tool,
  palette,
) {
  var flat = mini || layer > 0,
    old = flat ? v.cells : v.tiles,
    resize = old.length !== r[0] * r[1],
    a = resize ? [] : old,
    s = c.s,
    night = quality && s.day % 8 >= 5;
  v.size = Math.floor((mini ? 31 : [56, 42, 28][z]) * scale);
  v.gridWidth = v.size * r[0];
  v.gh = v.size * r[1];
  v.gx = floor((v.w - v.gridWidth) / 2);
  v.panY = 0;
  v.gy = Math.round(55 * scale);
  if (flat && v.tiles.length) v.tiles = [];
  if (!flat && v.cells.length) v.cells = [];
  for (var j = 0; j < r[0] * r[1]; j++) {
    var i = mini ? (j >> 3) * 512 + (j & 7) * 8 + 260 : (r[3] + floor(j / r[0])) * 64 + r[2] + (j % r[0]),
      t = get(c.a, i) % 100,
      color = night ? '#182845' : '#79a577',
      pic = '';
    if (mini) {
      var top = t;
      for (var y = -4; y < 4; y++)
        for (var x = -4; x < 4; x++) {
          var k = get(c.a, i + y * 64 + x) % 100;
          if (k > top || (k === 3 && top < 3)) top = k;
        }
      color = mark(top);
    } else if (layer === 12) color = mark(t);
    else if (layer) color = palette[min(4, floor(value(c, i, layer) / 21))];
    else {
      var id = t >= 8 && t <= 10 ? roads(c, i) : t;
      if (i === s.alert && s.alertUntil >= s.day && phase % 2 && quality && !slow) id = 310 + s.disaster;
      else if (night) id += 200;
      else if (
        quality === 2 &&
        !slow &&
        (phase + j) % (quality === 2 ? 2 : 4) === 1 &&
        (id === 3 || id === 5 || id === 12 || id === 18 || id === 24 || id >= 85)
      )
        id += 100;
      pic = '/common/t/c' + id + '.png';
      color = mark(t);
    }
    if (i === anchor || i === selected || (proposal && !proposal.err && proposal.ids.indexOf(i) >= 0)) {
      color = '#ffce55';
      if (proposal && !proposal.err) pic = '/common/t/c' + (tool >= 85 ? 0 : tool) + '.png';
    }
    var edge = color === '#ffce55' ? Math.round(2 * scale) : 0;
    if (resize) a.push({ color: color, src: pic, edge: edge });
    else {
      var item = a[j];
      if (item.src !== pic) item.src = pic;
      if (item.color !== color) item.color = color;
      if (item.edge !== edge) item.edge = edge;
    }
  }
  if (resize) {
    if (flat) v.cells = a;
    else v.tiles = a;
  }
}
var motion, screenView, moving, hero;
function sizeHero(k) {
  if (!hero) return;
  var b = hero.pic,
    dw = Math.round(0.13 * hero.w * k),
    dh = Math.round(0.13 * hero.h * k);
  b.w = hero.w - 2 * dw;
  b.h = hero.h - 2 * dh;
  b.x = hero.x + dw;
  b.y = hero.y + dh;
}
function coasting() {
  return moving;
}
function finish() {
  clearTimeout(motion);
  sizeHero(0);
  hero = null;
  moving = false;
  if (screenView) {
    var v = screenView;
    v.fade = 1;
    v.slide = v.rise = v.panY = 0;
    v.gx = floor((v.w - v.gridWidth) / 2);
  }
  screenView = null;
}
// One cancelable time-based easing track, independent of missed frames.
function tween(v, ms, paint) {
  screenView = v;
  var start = Date.now(),
    frame = 0;
  function stepFrame() {
    var t = min(1, max(frame++ * 30, Date.now() - start) / ms);
    paint(1 - Math.pow(1 - t, 3));
    if (t >= 1) finish();
    else motion = setTimeout(stepFrame, 32);
  }
  stepFrame();
}
function appear(v, id) {
  finish();
  var vertical = id === 'welcome' || id === 'build' || id === 'main';
  if (vertical && v.pics.length > 1) {
    var b = v.pics[id === 'welcome' ? 0 : 1];
    hero = { pic: b, x: b.x, y: b.y, w: b.w, h: b.h };
  }
  tween(v, 260, function (k) {
    var d = 1 - k;
    sizeHero(d);
    v.fade = 1 - 0.6 * d;
    if (vertical) v.rise = Math.round(d * v.h * 0.24);
    else if (id === 'prev' || id === 'next') v.rise = Math.round(d * v.h * (id === 'prev' ? -0.4 : 0.4));
    else v.slide = Math.round(d * v.w * 0.38);
  });
}
function beginDrag(v, e, r) {
  screenView = v;
  return { x: e.globalX, y: e.globalY, at: Date.now(), dx: 0, dy: 0, vx: 0, vy: 0, r: r, ix: 0, iy: 0 };
}
function offset(v, d, x, y, shift) {
  var r = d.r,
    size = v.size;
  var ix = max(-r[2], min(64 - r[0] - r[2], Math.round(-x / size)));
  var iy = max(-r[3], min(64 - r[1] - r[3], Math.round(-y / size)));
  if (ix !== d.ix || iy !== d.iy) {
    d.ix = ix;
    d.iy = iy;
    shift(v, r[2] + ix + (r[0] >> 1), r[3] + iy + (r[1] >> 1));
  }
  var limit = size / 2;
  v.gx = floor((v.w - v.gridWidth) / 2) + Math.round(max(-limit, min(limit, x + ix * size)));
  v.panY = Math.round(max(-limit, min(limit, y + iy * size)));
}
function pan(v, d, e, shift) {
  var now = Date.now(),
    dt = max(16, now - d.at);
  var x = e.globalX - d.x,
    y = e.globalY - d.y;
  if (x !== d.dx || y !== d.dy) {
    d.vx = (x - d.dx) / dt;
    d.vy = (y - d.dy) / dt;
    d.at = now;
    d.dx = x;
    d.dy = y;
  }
  if (v.map) offset(v, d, x, y, shift);
  else if (Math.abs(x) > Math.abs(y)) {
    v.rise = 0;
    v.slide = Math.round(x * 0.75);
  } else {
    v.slide = 0;
    v.rise = Math.round(y * 0.75);
  }
}
function glide(v, d, e, shift) {
  pan(v, d, e, shift);
  var x = d.dx,
    y = d.dy;
  if (Math.abs(x) + Math.abs(y) < 12) {
    finish();
    return '';
  }
  if (!v.map) {
    var sx = v.slide,
      sy = v.rise;
    tween(v, 190, function (k) {
      v.slide = Math.round(sx * (1 - k));
      v.rise = Math.round(sy * (1 - k));
    });
    if (x > v.w / 4 && Math.abs(x) > Math.abs(y)) return 'back';
    var projected = y + max(-v.h / 5, min(v.h / 5, Date.now() - d.at < 90 ? d.vy * 75 : 0));
    if (Math.abs(projected) > v.h / 6 || x < -v.w / 4) return projected > v.h / 6 ? 'prev' : 'next';
    return 'snap';
  }
  var speed = Date.now() - d.at < 90 ? 80 : 0;
  var size = v.size,
    r = d.r;
  function target(delta, velocity, origin, length) {
    var dist = delta + max(-2 * size, min(2 * size, speed * velocity));
    return size * max(origin + length - 64, min(origin, Math.round(dist / size)));
  }
  var tx = target(x, d.vx, r[2], r[0]),
    ty = target(y, d.vy, r[3], r[1]);
  moving = true;
  tween(v, 235, function (k) {
    offset(v, d, x + (tx - x) * k, y + (ty - y) * k, shift);
  });
  return 'snap';
}
var fadeTimer, pressed;
function release() {
  clearTimeout(fadeTimer);
  if (pressed) pressed.alpha = 1;
  pressed = null;
}
function feedback(items, action, animate) {
  release();
  for (var j = 0; j < items.length; j++)
    if (items[j].a === action) {
      pressed = items[j];
      pressed.alpha = 0.55;
      var start = Date.now(),
        frame = 0;
      function brighten() {
        var t = max(++frame / 4, (Date.now() - start) / 160);
        if (!animate || t >= 1) return release();
        pressed.alpha = 1 - 0.45 * Math.pow(1 - t, 3);
        fadeTimer = setTimeout(brighten, 40);
      }
      fadeTimer = setTimeout(brighten, 40);
      return;
    }
}
export default {
  coasting: coasting,
  beginDrag: beginDrag,
  pan: pan,
  glide: glide,
  render: render,
  appear: appear,
  finish: finish,
  roads: roads,
  mark: mark,
  feedback: feedback,
  release: release,
  coord: coord,
  sections: sections,
  metricCount: metrics.length,
  finance: finance,
  stats: stats,
  graph: graph,
  advice: advice,
  step: step,
  get: get,
  create: create,
  terrain: terrain,
  plan: plan,
  apply: apply,
  undo: undo,
  scan: scan,
  scanJob: scanJob,
  dayJob: dayJob,
  economy: economy,
  tick: tick,
  names: names,
  price: price,
  value: value,
  unlock: unlock,
};
