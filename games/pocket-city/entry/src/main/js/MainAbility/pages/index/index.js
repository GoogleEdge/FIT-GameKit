import device from '@system.device';
import storage from '@system.storage';
var monitor = false,
  queued,
  saving,
  sim,
  vault,
  speedLevel = 1,
  hasQuality = false,
  prefToken = 0,
  nextDay = 0;
var qualityNames = ['省电', '均衡', '高清'];
var pending,
  pulse,
  hidden,
  targets,
  draft,
  c,
  timer,
  alive,
  busy,
  active,
  view,
  page,
  list,
  slot,
  slots,
  opt,
  tool,
  anchor,
  proposal,
  selected,
  cx,
  cy,
  z,
  layer,
  rate,
  quality,
  slow,
  drag,
  skip,
  cat,
  chart,
  statsMap,
  viaAdvice,
  ids,
  mini,
  phase;
var floor = Math.floor,
  min = Math.min,
  max = Math.max;
var modes = ['自由经营', '市长生涯', '挑战', '创造'],
  goals = ['还债并存1000', '污染低于15', '拥堵低于30', '人口达到600'],
  lands = ['平原', '河流', '海岸', '山地'],
  levels = ['简单', '普通', '困难', '专家'];
var layers = '原貌 拥堵 供电 供水 污染 教育 医疗 治安 消防 人口 就业 满意 土地'.split(' ');
var guide = [
  '',
  '沿中心横铺一条道路',
  '路边放风机',
  '同一路边放水塔',
  '沿路划住宅区',
  '沿路划工业区',
  '右上角开时间，等待税收',
];
var palette = ['#28526d', '#2fa77e', '#b0cd63', '#e7aa45', '#ed614d'];
// Logical coordinates are shared by both FIT display sizes.
var scale = 1,
  panel = '',
  recentSlot = 0,
  available,
  current,
  startQuality = 1;
function px(x) {
  return Math.round(x * scale);
}
function paint(v) {
  var pics = [],
    labels = [],
    i,
    j,
    x,
    y,
    s = c && c.s,
    white = '#f2f8ff',
    mint = '#65ebcc',
    gold = '#ffce82';
  function box(x, y, w, h, a) {
    return {
      x: px(x),
      y: Math.round((y * v.h) / 396),
      w: px(w),
      h: Math.round((h * v.h) / 396),
      a: a || 'none',
    };
  }
  function pic(id, x, y, w, h, a) {
    var b = box(x, y, w, h, a);
    b.alpha = 1;
    b.src = '/common/' + (typeof id === 'string' ? id : 'ui/pc' + id) + '.png';
    pics.push(b);
  }
  function text(t, x, y, w, h, a, f, color) {
    var b = box(x, y, w, h, a);
    var offset = Math.max(0, floor((h - (f || 18) * 1.35) / 2));
    b.y += px(offset);
    b.h -= px(offset);
    b.t = '' + t;
    b.f = px(f || 18);
    b.c = color || white;
    labels.push(b);
  }
  function row(t, y, a, x, w) {
    x = x || 10;
    w = w || 316;
    pic(w < 150 ? 2 : 8, x, y, w, 48, a);
    text(t, x, y, w, 48, a, t.length > 16 ? 15 : 18);
  }
  function head(title, sub) {
    pic(259, 14, 12, 50, 50, 'back');
    if (
      c &&
      view !== 'main' &&
      view !== 'build' &&
      view !== 'info' &&
      view !== 'adjust' &&
      view !== 'delete' &&
      view !== 'rename' &&
      !(view === 'stats' && statsMap)
    )
      text('地图', 267, 11, 65, 49, 'map', 17, mint);
    text(title, 65, sub ? 6 : 11, 206, sub ? 36 : 49, 'none', title.length > 9 ? 16 : 22);
    if (sub) text(sub, 65, 40, 206, 24, 'none', 14, mint);
  }
  function pair(n, a, b) {
    pic(n, 9, 76, 155, 126, a);
    pic(n + 1, 172, 76, 155, 126, b);
  }
  function footer(n, a, b, d) {
    pic(n, 9, 211, 318, 53, a);
    pic(n + 1, 9, 272, 318, 53, b);
    pic(n + 2, 9, 333, 318, 53, d);
  }
  function pages(total) {
    if (total > 1) {
      row('上一页', 334, 'prev', 10, 104);
      text(page + 1 + ' / ' + total, 115, 334, 106, 52, 'none', 17, mint);
      row('下一页', 334, 'next', 222, 104);
    }
  }
  if (view === 'loading') {
    pic(254, 0, 0, 336, 115);
    text(v.title, 12, 151, 312, 62, 'none', 23, mint);
    text('正在准备城市', 12, 221, 312, 50, 'none', 18);
  } else if (view === 'welcome') {
    pic(254, 0, 0, 336, 115);
    if (current >= 0) pic(255, 9, 111, 155, 123, 'continue');
    if (available < 0 && current < 0) row('重新读取', 151, 'retry', 172, 155);
    if (available >= 0) pic(256, 172, 111, 155, 123, 'new');
    if (current < 0 || available < 0) {
      x = current < 0 ? 9 : 172;
      pic(29, x, 111, 155, 123, 'help');
      pic('setup/s11', x + 55, 131, 45, 45, 'help');
      text('玩法指南', x, 183, 155, 44, 'help', 21);
    }
    if (current >= 0 || available < 0 || slots.indexOf('读取失败') >= 0) {
      pic(257, 9, 243, 318, 67, 'cities');
      text(available < 0 ? '无空位' : '切换城市', 191, 244, 93, 64, 'cities', 14, mint);
    } else text('新建第一座城市，进度自动保存', 12, 245, 312, 60, 'none', 17, mint);
    pic(258, 9, 319, 318, 66, 'prefs');
  } else if (view === 'map') {
    v.building = tool >= 0;
    pic(1, 9, 8, 204, 44, 'stats');
    pic(2, 219, 8, 108, 44, 'speed');
    for (i = 0; i < 3; i++) pic((tool < 0 ? 3 : 9) + i, 10 + i * 108, 338, 100, 50, 'b' + i);
    if (panel === 'tools') {
      pic(65, 7, 100, 322, 219, 'close');
      pic(66, 21, 109, 294, 27, 'close');
      for (i = 0; i < 5; i++) pic(67 + i, 17 + (i % 3) * 103, 145 + floor(i / 3) * 85, 96, 77, 't' + i);
      pic(2, 223, 230, 96, 77, 't5');
      pic('setup/n5', 257, 241, 28, 28, 't5');
      text('小地图', 223, 269, 96, 33, 't5', 17);
    }
  } else if (view === 'prefs' && !c) {
    head('游戏画质', v.title);
    for (i = 0; i < 3; i++) {
      y = 83 + i * 82;
      var actionId = 'r' + i;
      pic(8, 10, y, 316, 68, actionId);
      text(qualityNames[i], 18, y, 91, 68, actionId, 21, i === startQuality ? mint : white);
      text(['静态白昼', '昼夜切换', '昼夜与车流'][i], 105, y, 126, 68, actionId, 15);
      text(
        i === startQuality ? '已选' : '选择',
        233,
        y,
        82,
        68,
        actionId,
        16,
        i === startQuality ? mint : '#95aabd',
      );
    }
    pic(8, 20, 331, 296, 46, 'monitor');
    text('性能显示 · ' + (monitor ? '开' : '关'), 20, 331, 296, 46, 'monitor', 17, mint);
  } else if (view === 'main') {
    head('市政大厅', s.name + ' · 第' + s.day + '天');
    pair(268, 'm1', 'm5');
    footer(270, 'm2', 'm6', 'admin');
    text((c.m.balance > 0 ? '+' : '') + c.m.balance, 14, 83, 68, 26, 'm1', 14, gold);
    text(s.pop + '人', 176, 83, 72, 26, 'm5', 14, mint);
  } else if (view === 'manage') {
    head(v.title, s.name);
    for (i = 0; i < 5; i++) {
      y = 71 + i * 52;
      pic(8, 10, y, 316, 46, 'r' + i);
      pic('setup/n' + i, 28, y + 10, 26, 26, 'r' + i);
      text(v.rows[i], 67, y, v.rows[i].length * 19 + 2, 46, 'r' + i, 19, i === 3 ? '#ff998f' : white);
      if (i) text('›', 266, y, 48, 46, 'r' + i, 22, i === 3 ? '#ff998f' : mint);
    }
    pic(8, 10, 336, 316, 49, 'exit');
    text('保存并返回主页', 10, 336, 316, 49, 'exit', 19, mint);
  } else if (view === 'build') {
    head('建设中心');
    for (i = 0; i < 9; i++) pic(20 + i, 10 + (i % 3) * 107, 70 + floor(i / 3) * 106, 101, 99, 'g' + i);
  } else if (view === 'catalog') {
    head(v.title, '长按收藏或移除');
    for (i = 0; i < 4; i++) {
      j = list[page * 4 + i];
      if (!j) break;
      x = 10 + (i % 2) * 161;
      y = 69 + floor(i / 2) * 131;
      var a = 'c' + j;
      pic(29, x, y, 154, 124, a);
      pic('t/c' + j, x + 48, y + 7, 58, 58, a);
      text(sim.names[j], x, y + 66, 154, 27, a, 18);
      text(
        (s.fav && s.fav.indexOf(j) >= 0 ? '★ ' : '') +
          (sim.unlock(s, j) ? '¥ ' + sim.price(j) : '未解锁'),
        x,
        y + 93,
        154,
        24,
        a,
        15,
        gold,
      );
    }
    if (!list.length)
      text(cat === 8 ? '长按建筑卡片加入收藏' : '还没有建设记录', 16, 155, 304, 60, 'back');
    pages(Math.ceil(list.length / 4));
  } else if (view === 'seed') {
    head(draft || '输入种子', '最多四位数字');
    for (i = 0; i < 12; i++) {
      j = i === 10 ? 0 : i + 1;
      row(
        i === 9 ? '退格' : i === 11 ? '确定' : '' + j,
        85 + floor(i / 3) * 73,
        'd' + j,
        11 + (i % 3) * 107,
        100,
      );
    }
  } else if (view === 'setup') {
    head(v.title);
    for (i = 0; i < v.rows.length; i++) {
      j = page * 5 + i;
      y = 67 + i * 53;
      var action = 'r' + i;
      pic(8, 10, y, 316, 48, action);
      pic('setup/s' + j, 25, y + 10, 28, 28, action);
      var name = [
        '开始建设',
        '模式',
        '地貌',
        '难度',
        '剧本',
        '种子',
        '随机种子',
        '额外资金',
        '事件频率',
        '灾害强度',
        '离线发展',
        '教程',
      ][j];
      var value = v.rows[i].slice(name.length + (j >= 1 && j <= 5 ? 3 : 1));
      text(name, 61, y, name.length * 19 + 2, 48, action, 19);
      if (value) text(value, 157, y, 154, 48, action, value.length > 8 ? 14 : 16, j === 7 ? gold : mint);
      else text('›', 271, y, 44, 48, action, 24, mint);
    }
    pages(3);
  } else {
    head(v.title);
    for (i = 0; i < v.rows.length; i++) {
      j = page * 5 + i;
      y = 67 + i * 53;
      var readOnly =
        (view === 'advice' && !targets.length) ||
        view === 'help' ||
        view === 'info' ||
        view === 'graph' ||
        (view === 'stats' && (j < 5 || j >= 5 + sim.metricCount)) ||
        (view === 'events' && (!j || !s.locations || !(s.locations[j - 1] >= 0))) ||
        (view === 'finance' && !(j === 2 || j === 3 || (j >= 5 && j <= 7) || (j >= 10 && j <= 18)));
      if (readOnly) text(v.rows[i], 8, y, 320, 48, 'none', v.rows[i].length > 16 ? 15 : 18, mint);
      else row(v.rows[i], y, 'r' + i);
    }
    pages(Math.ceil(list.length / 5));
    if (view === 'slots' && available < 0)
      text('打开城市后可在市政中删除存档', 6, 310, 324, 55, 'none', 16, gold);
  }
  if (pics.length || v.pics.length) v.pics = pics;
  if (labels.length || v.labels.length) v.labels = labels;
}
function welcome(v) {
  current = available = -1;
  for (var i = 2; i >= 0; i--) {
    if (!slots[i]) available = i;
    else if (slots[i] !== '读取失败' && (current !== recentSlot || current < 0)) current = i;
  }
  menu(v, 'welcome', '方寸都市', []);
}
function settings(v) {
  if (!c) return menu(v, 'prefs', '当前画质 · ' + qualityNames[startQuality], qualityNames);
  menu(
    v,
    'prefs',
    '城市设置',
    [
      '画质 · ' + qualityNames[quality],
      '离线发展 · ' + toggle(c.s.offline),
      '返回市中心',
      '模拟速度 · ' + [0, 1, 2, 4][speedLevel] + '倍',
    ].concat(c.s.guide ? ['关闭教程'] : []),
  );
}
function setQuality(v, i) {
  if (i < 0 || i > 2) return;
  hasQuality = true;
  startQuality = i;
  if (c) quality = c.s.quality = i;
  var token = ++prefToken;
  settings(v);
  storage.set({
    key: 'pc.quality',
    value: '' + i,
    success: function () {},
    fail: function () {
      if (alive && token === prefToken && view === 'prefs') {
        v.title = '仅本次 · ' + qualityNames[i];
        paint(v);
      }
    },
  });
}
function cities(v) {
  var a = [];
  ids = [];
  for (var i = 0; i < 3; i++)
    if (slots[i]) {
      ids.push(i);
      a.push('存档 ' + (i + 1) + ' · ' + slots[i]);
    }
  menu(v, 'slots', '我的城市', a);
}
function chooseMain(v, i) {
  view = 'main';
  page = 0;
  v.choose(i);
}
function nudge(v, i) {
  if (i === 4) {
    draw(v);
    return;
  }
  var n = selected >= 0 ? selected : cy * 64 + cx,
    x = n % 64,
    y = floor(n / 64);
  x = max(0, min(63, x + [-1, 1, 0, 0][i]));
  y = max(0, min(63, y + [0, 0, -1, 1][i]));
  cx = x;
  cy = y;
  selected = y * 64 + x;
  if (tool < 30 || tool >= 85) {
    if (anchor < 0) anchor = selected;
  }
  proposal = sim.plan(c, tool, anchor < 0 ? selected : anchor, selected);
  draw(v, proposal.err || sim.names[tool] + ' · 花费 ' + proposal.cost);
}

function toggle(v) {
  return v ? '开' : '关';
}
function init(city) {
  c = city;
  cx = 32;
  cy = 32;
  z = 1;
  layer = rate = phase = 0;
  quality = hasQuality ? startQuality : c.s.quality === undefined ? 1 : c.s.quality;
  slow = false;
  mini = false;
  tool = anchor = selected = -1;
  proposal = null;
}
function dims() {
  var w = mini ? 8 : [6, 8, 12][z],
    h = mini ? 8 : [4, 6, 9][z];
  return [w, h, max(0, min(64 - w, cx - floor(w / 2))), max(0, min(64 - h, cy - floor(h / 2)))];
}
function index(j, r) {
  if (!r) r = dims();
  return mini
    ? floor(j / 8) * 512 + (j % 8) * 8 + 260
    : (r[3] + floor(j / r[0])) * 64 + r[2] + (j % r[0]);
}
function draw(v, msg) {
  var repaint = mini !== v.overview || view !== 'map' || v.pics.length > 5 || v.building !== tool >= 0;
  view = 'map';
  list = targets = null;
  if (repaint) sim.finish();
  v.overview = mini;
  v.map = true;
  if (v.rows.length) v.rows = [];
  sim.render(
    v,
    c,
    dims(),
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
  );
  updateHud(v);
  v.hint = msg || mapHint();
  panel = '';
  if (repaint) {
    paint(v);
    loop(v);
  }
}
function shift(v, x, y) {
  cx = x;
  cy = y;
  draw(v);
}
function updateHud(v) {
  var s = c.s;
  v.title = (s.mode === 3 ? '无限' : s.cash) + '  /  ' + s.pop + '人';
  v.badge = 'D' + s.day + ' ' + ['停', '1×', '2×', '4×'][rate];
  v.runColor = rate ? '#ffce82' : '#65ebcc';
}
function mapHint() {
  var s = c.s;
  return mini
    ? '全城 · 点选街区定位'
    : tool >= 0
      ? sim.names[tool] + (anchor < 0 ? ' · 选起点' : ' · 选终点')
      : layer
        ? layers[layer] + ' · 蓝低 红高'
        : guide[s.guide] || s.log[0] || s.name + ' · ' + cx + ',' + cy;
}
function menu(v, id, title, items, pg) {
  panel = '';
  sim.finish();
  drag = null;
  var enter = view !== id;
  view = id;
  list = items;
  page = pg || 0;
  clearTimeout(timer);
  v.map = false;
  if (!c) {
    v.tiles = [];
    v.cells = [];
  }
  v.title = title;
  v.badge = '';
  v.rows = items.slice(page * 5, page * 5 + 5);
  paint(v);
  if (enter && (c ? quality : startQuality)) sim.appear(v, id);
}
function lobby(v) {
  busy = true;
  opt = null;
  slots = [];
  function read(i) {
    if (i === 3) {
      busy = false;
      welcome(v);
      return;
    }
    vault.head(i, function (p) {
      if (!alive) return;
      slots.push(p === null ? '读取失败' : p ? p.substring(1) : '');
      read(i + 1);
    });
  }
  read(0);
}
function setup(v, p) {
  menu(
    v,
    'setup',
    '新建城市',
    [
      '开始建设',
      '模式 · ' + modes[opt.mode],
      '地貌 · ' + lands[opt.land],
      '难度 · ' + levels[opt.d],
      '剧本 · ' + goals[opt.goal],
      '种子 · ' + opt.seed,
      '随机种子',
      '额外资金 ' + opt.bonus,
      '事件频率 ' + opt.events,
      '灾害强度 ' + opt.harm,
      '离线发展 ' + toggle(opt.offline),
      '教程 ' + toggle(opt.guide),
    ],
    p,
  );
}
function main(v) {
  menu(v, 'main', '市政大厅', []);
}
function finance(v, p) {
  menu(v, 'finance', '财政 · ' + c.s.cash, sim.finance(c), p);
}
function stats(v, p) {
  menu(v, 'stats', '城市统计', sim.stats(c), p);
}
function advice(v) {
  targets = [];
  menu(v, 'advice', '市政顾问', sim.advice(c, targets));
}
function graph(v, i) {
  chart = i;
  var rows = sim.graph(c, i);
  menu(v, 'graph', rows[0], rows[1]);
}
function storeCity(v, id, cb) {
  busy = true;
  saving = !cb && v.map;
  vault.save(id, c, function (ok) {
    var action = queued;
    queued = null;
    saving = false;
    busy = false;
    if (!alive) return;
    if (!ok) {
      v.hint = '保存失败 · 请检查空间';
      if (v.map) paint(v);
      else {
        v.title = '保存失败';
        paint(v);
      }
      return;
    }
    if (cb) cb();
    else if (action && active && v.map) v.press(action);
  });
}
function rename(v, p) {
  menu(
    v,
    'rename',
    draft || '输入城市名 · 最多六字',
    ['保存', '退格', '清空', '揭', '东'].concat(
      '晴川云港松原江城星沙青屿岚海陵新安鹿鸣南北西山河湖湾花园岛林州都镇市天风月光潮汕ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split(
        '',
      ),
    ),
    p,
  );
}
function slotMenu(v) {
  menu(v, 'manage', '城市管理', ['立即保存', '城市改名', '复制到空位', '删除本城', '城市设置']);
}
function cancel() {
  proposal = null;
  anchor = tool = selected = -1;
  mini = false;
}
function loadCity(v) {
  busy = true;
  vault.load(slot, function (city) {
    busy = false;
    if (!alive) return;
    if (!city) {
      menu(v, 'broken', '存档读取失败', ['重新读取', '返回选城']);
      return;
    }
    recentSlot = slot;
    init(city);
    var n = c.s.offline ? max(0, min(12, floor((Date.now() - city.stamp) / 60000))) : 0;
    settle(v, n, c.recovered ? '已恢复备份' : '', n > 0 || c.recovered);
  });
}
// Keep a single resumable job per page. Time does not advance while a menu is open.
function settle(v, n, msg, save) {
  busy = true;
  pending = { left: n, total: n, msg: msg, save: save };
  v.hint = n ? '离线结算' : '更新路网…';
  pump(v);
}
function pump(v) {
  if (!alive || !active || !pending || pending.writing) return;
  var job = pending;
  if (c.row < 64 && !sim.terrain(c, 8)) {
    v.labels[0].t = '生成地图 ' + floor((c.row * 100) / 64) + '%';
    pulse = setTimeout(function () {
      pump(v);
    }, 8);
    return;
  }
  if (view === 'loading' && !c.work) v.labels[0].t = '连接路网…';
  if (!job.ready) {
    job.ready = true;
    if (!c.net || c.dirty || job.finance) job.next = sim.scanJob(c);
  }
  var start = Date.now(),
    slices = 0;
  while (job.next || job.left) {
    if (!job.next) {
      job.next = sim.dayJob(c);
      job.left--;
      if (!job.live) v.title = '离线 ' + (job.total - job.left) + ' / ' + job.total;
    }
    job.next = job.next();
    if (++slices >= 6 || Date.now() - start >= 9) {
      pulse = setTimeout(function () {
        pump(v);
      }, 5);
      return;
    }
  }
  if (job.live || job.finance) {
    busy = false;
    pending = null;
    if (job.finance) {
      finance(v, page);
      if (job.save) storeCity(v, slot);
      return;
    }
    return completed(v, job);
  }
  pending = null;
  busy = false;
  draw(v, job.msg || (job.total ? '离线推进 ' + job.total + ' 天' : ''));
  if (job.save) storeCity(v, slot);
}
function loop(v) {
  clearTimeout(timer);
  if (pending || !active || !alive || !rate || !c || view !== 'map' || tool >= 0 || panel || mini) return;
  var delay = [0, 4000, 2000, 1000][rate];
  nextDay = Date.now() + delay;
  function frame() {
    if (!active || !alive || !rate || !c) return;
    if (panel || view !== 'map' || tool >= 0 || mini) return;
    if (busy || drag || sim.coasting()) {
      nextDay = Date.now() + delay;
      timer = setTimeout(frame, 250);
      return;
    }
    var left = nextDay - Date.now();
    if (left > 0) {
      v.progress = max(1, px((100 * (delay - left)) / delay));
      timer = setTimeout(frame, min(left, quality === 0 ? 500 : 200));
      return;
    }
    phase++;
    busy = true;
    pending = {
      live: true,
      ready: true,
      left: 1,
      total: 1,
      started: Date.now(),
      night: c.s.day % 8 >= 5,
    };
    pump(v);
  }
  timer = setTimeout(frame, 200);
}
function completed(v, job) {
  var prevNight = job.night,
    s = c.s,
    rendered = Date.now();
  if (
    c.changed ||
    layer ||
    quality === 2 ||
    (quality && prevNight !== s.day % 8 >= 5) ||
    (quality && s.alertUntil >= s.day - 1)
  )
    draw(v, selected >= 0 ? v.hint : '');
  else {
    updateHud(v);
    if (selected < 0) v.hint = mapHint();
  }
  slow = Date.now() - job.started > 160;
  v.progress = 1;
  if (monitor && rate && selected < 0)
    v.hint = '结算 ' + (rendered - job.started) + 'ms  更新 ' + (Date.now() - rendered) + 'ms';
  if (!rate) v.hint = '已暂停';
  loop(v);
  if (s.day % 10 === 0 || job.save) storeCity(v, slot);
  else if (queued) {
    var action = queued;
    queued = null;
    v.press(action);
  }
}
export default {
  data: {
    slide: 0,
    rise: 0,
    panY: 0,
    fade: 1,
    w: 336,
    progress: 1,
    runColor: '#65ebcc',
    building: false,
    overview: false,
    hudY: 17,
    hudH: 35,
    topW: 204,
    topX: 9,
    clockX: 219,
    clockW: 108,
    barX: 223,
    barY: 49,
    hintY: 307,
    hintH: 30,
    barFont: 16,
    h: 396,
    gh: 252,
    gx: 0,
    gy: 55,
    pics: [],
    labels: [],
    title: '方寸都市',
    badge: '',
    map: false,
    rows: [],
    tiles: [],
    hint: '',
    size: 42,
    gridWidth: 336,
    cells: [],
  },
  hold: function (a) {
    if (busy || view !== 'catalog' || a.charAt(0) !== 'c') return;
    var t = Number(a.slice(1)),
      f = c.s.fav || (c.s.fav = []),
      k = f.indexOf(t);
    if (k < 0) f.unshift(t);
    else f.splice(k, 1);
    if (cat === 8) {
      list = f;
      page = min(page, max(0, Math.ceil(f.length / 4) - 1));
    }
    skip = Date.now() + 400;
    this.title = k < 0 ? '已收藏' : '已移除';
    paint(this);
  },
  press: function (a) {
    if (a === 'speed') return this.speed();
    if (this.map && !drag) sim.finish();
    if (
      (saving || (pending && pending.live)) &&
      this.map &&
      (a === 'stats' || a === 'b0' || a === 'b1' || a === 'b2')
    ) {
      queued = a;
      this.hint = saving ? '保存中 · 完成后打开' : '结算中 · 完成后打开';
      return;
    }
    if (busy || !a || a === 'none' || (view === 'catalog' && Date.now() < skip)) return;
    var v = this,
      i = Number(a.slice(1)),
      k = a.charAt(0),
      s = c && c.s;
    if (a === 'back' || a === 'close') return v.back();
    if (a === 'prev' || a === 'next') {
      var n = view === 'catalog' ? 4 : 5;
      page = (page + Math.ceil(list.length / n) + (a === 'next' ? 1 : -1)) % Math.ceil(list.length / n);
      v.rows = list.slice(page * n, page * n + n);
      sim.finish();
      paint(v);
      if (c ? quality : startQuality) sim.appear(v, a);
      return;
    }
    if (a === 'monitor') {
      monitor = !monitor;
      return paint(v);
    }
    if (a === 'retry') return lobby(v);
    if (a === 'help')
      return menu(v, 'help', '玩法指南', [
        '先铺路，再建风机和水塔',
        '沿路规划住宅和工业区',
        '右上角开始或暂停模拟',
        '工具可撤销当天最近一次建设',
        '市政里可保存并返回主页',
      ]);
    if (a === 'cities') return cities(v);
    if (a === 'continue' && current >= 0) {
      slot = current;
      return loadCity(v);
    }
    if (a === 'new' && available >= 0) {
      slot = available;
      opt = {
        seed: Date.now() % 10000,
        land: 0,
        mode: 0,
        d: 1,
        goal: 0,
        events: 1,
        harm: 1,
        offline: false,
        guide: true,
        bonus: 0,
        name: ['晴川', '云港', '松原'][slot],
      };
      return setup(v);
    }
    if (a === 'exit' && view === 'manage')
      return storeCity(v, slot, function () {
        clearTimeout(timer);
        rate = 0;
        c = null;
        lobby(v);
      });
    if (a === 'map') {
      cancel();
      return draw(v);
    }
    if (a === 'stats') {
      if (tool >= 0) {
        v.hint = '请先结束选址';
        return;
      }
      cancel();
      statsMap = true;
      return stats(v);
    }
    if (a === 'prefs') return settings(v);
    if (a === 'admin') return slotMenu(v);

    if (a === 'info') return v.info();
    if (view === 'seed' && k === 'd') {
      if (i === 12) {
        if (draft) opt.seed = Number(draft);
        return setup(v, 1);
      }
      if (i === 10) draft = draft.slice(0, -1);
      else if (draft.length < 4) draft += i;
      return paint(v);
    }
    if (k === 'm') return chooseMain(v, i);
    if (k === 'r') return v.choose(i);
    if (k === 'g') {
      cat = i;
      menu(
        v,
        'catalog',
        [
          '道路交通',
          '区域规划',
          '水电能源',
          '公共服务',
          '环境绿化',
          '特殊产业',
          '城市地标',
          '最近使用',
          '我的收藏',
        ][i],
        sim.sections[i] || (i === 7 ? s.recent : s.fav) || [],
      );
      return;
    }
    if (k === 'c') {
      if (!sim.unlock(s, i)) {
        v.title = '提升人口与盈余';
        paint(v);
        return;
      }
      tool = i;
      return draw(v);
    }
    if (k === 'b') {
      if (tool >= 0) {
        if (i === 1) return v.zoom();
        if (i === 2) return menu(v, 'adjust', '微调选址', ['向左', '向右', '向上', '向下', '返回地图']);
        if (!proposal || proposal.err) return draw(v, proposal ? proposal.err : '请先点选地块或终点');
        return v.build();
      }
      if (i === 0) return v.build();
      if (i === 2) return v.home();
      panel = panel ? '' : 'tools';
      v.hint = mapHint();
      loop(v);
      return paint(v);
    }
    if (k === 't') {
      panel = '';
      if (i === 5) {
        mini = !mini;
        return draw(v);
      }
      if (i === 4) {
        mini = false;
        return menu(v, 'layer', '蓝低 · 红高', layers);
      }
      if (i === 3) return v.zoom();
      cancel();
      layer = 0;
      if (i === 0) {
        var ok = sim.undo(c);
        return settle(v, 0, ok ? '已撤销' : '仅限当日上次建设', false);
      }
      tool = i + 84;
      draw(v);
    }
  },
  onInit: function () {
    saving = false;
    sim = $app.engine();
    vault = $app.saves();
    view = '';
    pending = null;
    hidden = 0;
    alive = true;
    active = false;
    c = null;
    busy = false;
    var v = this;
    rate = 0;
    drag = null;
    var token = ++prefToken;
    storage.get({
      key: 'pc.quality',
      default: '',
      success: function (x) {
        if (!alive || token !== prefToken || (x !== '0' && x !== '1' && x !== '2')) return;
        startQuality = Number(x);
        hasQuality = true;
        if (c) quality = startQuality;
        if (view === 'prefs') settings(v);
      },
      fail: function () {},
    });
    scale = 1;
    panel = '';
    skip = 0;
    device.getInfo({
      success: function (d) {
        if (!alive) return;
        if (d.windowWidth === 408 && d.windowHeight === 480) {
          scale = 408 / 336;
          v.w = 408;
          v.h = 480;
          v.hudY = 21;
          v.hudH = 42;
          v.topW = 248;
          v.topX = 11;
          v.clockX = 266;
          v.clockW = 131;
          v.barX = 271;
          v.barY = 59;
          v.hintY = 372;
          v.hintH = 36;
          v.barFont = 19;
          if (view === 'map' && c) {
            draw(v);
            paint(v);
          } else if (view && alive) paint(v);
        }
      },
      fail: function () {},
    });
    lobby(this);
  },
  onShow: function () {
    if (!active) {
      active = true;
      if (pending) pump(this);
      else if (hidden && c && !busy && c.s.offline && Date.now() - hidden >= 60000) {
        cancel();
        settle(this, min(12, floor((Date.now() - hidden) / 60000)), '', true);
      }
      hidden = 0;
      loop(this);
    }
  },
  onHide: function () {
    queued = null;
    sim.finish();
    sim.release();
    active = false;
    drag = null;
    hidden = Date.now();
    clearTimeout(timer);
    clearTimeout(pulse);
    if (pending && (pending.live || pending.finance)) pending.save = true;
    else if (c && !busy) storeCity(this, slot);
    else if (c && view !== 'loading' && pending && !pending.total) {
      var job = pending,
        v = this;
      if (!job.writing) {
        job.writing = true;
        vault.save(slot, c, function (ok) {
          if (job !== pending) return;
          job.save = !ok;
          job.writing = false;
          pump(v);
        });
      }
    }
  },
  onDestroy: function () {
    queued = null;
    sim.finish();
    sim.release();
    alive = false;
    clearTimeout(pulse);
    pending = targets = null;
    active = false;
    clearTimeout(timer);
    c = list = proposal = opt = null;
    this.pics = [];
    this.labels = [];
    slots = ids = drag = null;
    this.tiles = [];
    this.cells = [];
    this.rows = [];
  },
  start: function (e) {
    if (
      busy ||
      (this.map && (panel || mini)) ||
      (this.map && (e.globalY < this.gy || e.globalY >= this.gy + this.gh))
    )
      return;
    sim.finish();
    drag = sim.beginDrag(this, e, dims());
  },
  move: function (e) {
    if (drag) sim.pan(this, drag, e, shift);
  },
  end: function (e) {
    if (!drag) return;
    var d = drag;
    drag = null;
    var action = sim.glide(this, d, e, shift);
    if (action) {
      skip = Date.now() + 140;
      if (action === 'back') this.back();
      if (action === 'next' || action === 'prev') {
        var per = view === 'catalog' ? 4 : 5;
        if (list && list.length > per && view !== 'seed') {
          skip = 0;
          this.press(action);
        }
      }
    }
  },
  openStats: function () {
    this.press('stats');
  },
  stopDrag: function () {
    drag = null;
    sim.finish();
  },
  cue: function (a) {
    if (!busy && a && a !== 'none') sim.feedback(this.pics, a, c ? quality : startQuality);
    if (!a || a.charAt(0) !== 'b' || a.length !== 2) return;
    var i = Number(a.slice(1));
    if (!this.map || busy) return;
    this.hint = (
      tool < 0 ? ['打开建设…', '切换工具…', '打开市政…'] : ['确认中…', '取消选址…', '微调选址…']
    )[i];
  },
  speed: function () {
    if (!c || view !== 'map') return;
    if (!rate && (busy || panel || tool >= 0 || mini)) {
      this.hint = busy ? '正在处理，请稍候' : '返回普通地图后开始';
      return;
    }
    rate = rate ? 0 : speedLevel;
    this.progress = 1;
    updateHud(this);
    this.hint = rate ? '模拟中 · 再点右上角暂停' : '已暂停';
    loop(this);
  },
  tap: function (j) {
    if (busy || Date.now() < skip) return;
    sim.finish();
    if (panel) {
      panel = '';
      loop(this);
      paint(this);
      return;
    }
    var i = index(Number(j)),
      t = sim.get(c.a, i) % 100;
    if (mini) {
      mini = false;
      cx = i % 64;
      cy = floor(i / 64);
      draw(this);
      return;
    }
    var previous = selected;
    selected = i;
    if (tool < 0) {
      var hint =
        sim.coord(i) +
        ' ' +
        sim.names[t] +
        ' ' +
        (layer ? layers[layer] + sim.value(c, i, layer) : '点此详情');
      if (layer) return draw(this, hint);
      // Keep the image list mounted. Only two borders can change.
      this.hint = hint;
      var r = dims(),
        x = (previous % 64) - r[2],
        y = floor(previous / 64) - r[3];
      if (x >= 0 && x < r[0] && y >= 0 && y < r[1]) {
        var last = this.tiles[y * r[0] + x];
        last.edge = 0;
        last.color = sim.mark(sim.get(c.a, previous) % 100);
      }
      this.tiles[j].edge = px(2);
      this.tiles[j].color = '#ffce55';
      return;
    }
    if (anchor < 0 && (tool < 30 || tool >= 85)) {
      anchor = i;
      draw(this);
      return;
    }
    proposal = sim.plan(c, tool, anchor < 0 ? i : anchor, i);
    draw(
      this,
      proposal.err || sim.names[tool] + ' ' + proposal.ids.length + '格 · 花费 ' + proposal.cost,
    );
  },
  info: function () {
    if (!busy && selected >= 0 && tool < 0) {
      var a = [];
      var n = floor(sim.get(c.a, selected) / 1000) * 3;
      if (n) a.push('电 ' + c.net[n] + '   水 ' + c.net[n + 1], '路网需求 ' + c.net[n + 2]);
      for (var j = 1; j < 12; j++) a.push(layers[j] + ' ' + sim.value(c, selected, j));
      menu(this, 'info', sim.names[sim.get(c.a, selected) % 100] + ' ' + sim.coord(selected), a);
    }
  },
  home: function () {
    if (!busy && this.map) {
      cancel();
      main(this);
    }
  },
  zoom: function () {
    if (busy) return;
    if (tool >= 0 || mini) cancel();
    else z = (z + 1) % 3;
    draw(this);
  },
  build: function () {
    if (busy) return;
    if (proposal && !proposal.err) {
      if (tool < 85) {
        var r = c.s.recent || (c.s.recent = []),
          i = r.indexOf(tool);
        if (i >= 0) r.splice(i, 1);
        r.unshift(tool);
        if (r.length > 8) r.pop();
      }
      sim.apply(c, proposal);
      cancel();
      settle(this, 0, '', false);
      return;
    }
    cancel();
    layer = 0;
    menu(this, 'build', '建设中心', []);
  },
  back: function () {
    if (busy) return;
    if (view === 'map') {
      panel = '';
      loop(this);
      paint(this);
      return;
    }
    if (view === 'layer') {
      draw(this);
      panel = 'tools';
      return paint(this);
    }
    if (view === 'adjust' || (view === 'stats' && statsMap)) return draw(this);
    if (view === 'finance' && viaAdvice) return advice(this);
    if (view === 'prefs' && c) return slotMenu(this);
    if (!c) {
      if (view === 'seed') setup(this, 1);
      else lobby(this);
      return;
    }
    if (view === 'catalog') this.build();
    else if (view === 'graph') stats(this, 1 + floor(chart / 5));
    else if (view === 'rename' || view === 'delete' || view === 'copy') slotMenu(this);
    else if (view === 'main' || view === 'build' || view === 'info') draw(this);
    else main(this);
  },
  choose: function (j) {
    if (busy) return;
    var v = this,
      i = Number(j) + page * 5,
      s = c ? c.s : null,
      a = [],
      k;
    if (view === 'prefs') {
      if (!c) return setQuality(v, i);
      if (i === 0) return setQuality(v, (quality + 1) % 3);
      else if (i === 1) s.offline = !s.offline;
      else if (i === 2) {
        cx = cy = 32;
        return draw(v);
      } else if (i === 3) {
        speedLevel = (speedLevel % 3) + 1;
        if (rate) {
          rate = speedLevel;
          loop(v);
        }
      } else {
        s.guide = 0;
      }
      return settings(v);
    }
    if (view === 'adjust') return nudge(v, i);
    if (view === 'slots') {
      if (ids[i] === undefined) return;
      slot = ids[i];
      if (slots[slot] === '读取失败') return lobby(v);
      return loadCity(v);
    }
    if (view === 'broken') {
      if (i) cities(v);
      else loadCity(v);
      return;
    }
    if (view === 'setup') {
      if (!i) {
        recentSlot = slot;
        menu(v, 'loading', '生成地图 0%', []);
        init(sim.create(opt, true));
        opt = null;
        quality = c.s.quality = startQuality;
        settle(v, 0, '', true);
        return;
      }
      if (i < 5) {
        k = ['', 'mode', 'land', 'd', 'goal'][i];
        opt[k] = (opt[k] + 1) % 4;
      }
      if (i === 5) {
        draft = '';
        menu(v, 'seed', '输入种子', []);
        return;
      }
      if (i === 6) opt.seed = Date.now() % 10000;
      if (i === 7) opt.bonus = (opt.bonus + 2500) % 12500;
      if (i === 8) opt.events = (opt.events + 1) % 4;
      if (i === 9) opt.harm = (opt.harm + 1) % 4;
      if (i === 10) opt.offline = !opt.offline;
      if (i === 11) opt.guide = !opt.guide;
      setup(v, page);
      return;
    }
    if (view === 'main') {
      if (!i) draw(v);
      if (i === 1) {
        viaAdvice = false;
        finance(v);
      }
      if (i === 2) advice(v);

      if (i === 5) {
        statsMap = false;
        stats(v);
      }
      if (i === 6)
        menu(
          v,
          'events',
          modes[s.mode],
          [
            s.mode === 2 ? (s.won ? '挑战达成' : goals[s.goal] + ' 且80人') : '第 ' + s.day + ' 日',
          ].concat(s.log),
        );

      return;
    }
    if (view === 'manage') {
      if (!i)
        storeCity(v, slot, function () {
          draw(v, '已保存');
        });
      if (i === 1) {
        draft = '';
        rename(v, 0);
      }
      if (i === 2) {
        ids = [];
        for (k = 0; k < 3; k++)
          if (k !== slot && !slots[k]) {
            ids.push(k);
            a.push('空位 ' + (k + 1));
          }
        if (a.length) menu(v, 'copy', '复制到空位', a);
        else {
          v.title = '没有空位';
          paint(v);
        }
      }
      if (i === 3) menu(v, 'delete', '删除「' + s.name + '」？', ['取消', '永久删除本城']);
      if (i === 4) settings(v);
      return;
    }
    if (view === 'delete') {
      if (!i) slotMenu(v);
      else {
        busy = true;
        vault.remove(slot, function (ok) {
          busy = false;
          if (!alive) return;
          if (ok) {
            c = null;
            lobby(v);
          } else {
            v.title = '删除失败';
            paint(v);
          }
        });
      }
      return;
    }
    if (view === 'rename') {
      if (i) {
        if (i === 1) draft = draft.substring(0, draft.length - 1);
        else if (i === 2) draft = '';
        else if (draft.length < 6) draft += list[i];
        rename(v, page);
        return;
      }
      if (!draft) {
        {
          v.title = '请先输入名称';
          paint(v);
        }
        return;
      }
      s.name = draft;
      storeCity(v, slot, function () {
        slotMenu(v);
      });
      return;
    }
    if (view === 'copy') {
      i = ids[i];
      if (i === undefined) return;
      busy = true;
      vault.head(i, function (p) {
        busy = false;
        if (!alive) return;
        if (p !== '') {
          {
            v.title = '非空或读取失败';
            paint(v);
          }
          return;
        }
        var old = c.bank;
        storeCity(v, i, function () {
          slots[i] = c.s.name;
          c.slot = slot;
          c.bank = old;
          draw(v, '已复制');
        });
      });
      return;
    }
    if (view === 'events' && i && s.locations && s.locations[i - 1] >= 0) {
      cx = s.locations[i - 1] % 64;
      cy = floor(s.locations[i - 1] / 64);
      draw(v);
      return;
    }
    if (view === 'finance') {
      if (i === 2 && s.loan <= 5000) {
        s.loan += 1000;
        s.cash += 1000;
      }
      if (i === 3) {
        k = min(s.loan, 500, max(0, s.cash));
        s.loan -= k;
        s.cash -= k;
      }
      if (i >= 5 && i <= 7) s.tax[i - 5] = (s.tax[i - 5] + 1) % 21;
      if (i >= 10 && i <= 18) s.budget[i - 10] = (s.budget[i - 10] + 25) % 151;
      if (i >= 10 && i <= 18) {
        busy = true;
        pending = { finance: true, total: 1, left: 0 };
        pump(v);
      } else {
        sim.economy(c);
        finance(v, page);
      }
      return;
    }
    if (view === 'stats' && i >= 5 && i < 5 + sim.metricCount) {
      if (s.hist.length) graph(v, i - 5);
      else {
        v.title = '先运行一天';
        paint(v);
      }
      return;
    }
    if (view === 'layer') {
      layer = i;
      draw(v, layer === 12 ? '绿住 · 蓝商 · 黄工 · 红公' : '');
      return;
    }
    if (view === 'advice') {
      if (!targets.length) return;
      if (!targets[i]) {
        viaAdvice = true;
        finance(v);
        return;
      }
      var focus = targets[i][0];
      if (focus >= 0) {
        cx = focus % 64;
        cy = floor(focus / 64);
      }
      layer = targets[i][1];
      draw(v);
      return;
    }
  },
};
