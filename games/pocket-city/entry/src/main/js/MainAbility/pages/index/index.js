import sim from '../../common/city.js';
import vault from '../../common/vault.js';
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
  mini,
  phase;
var floor = Math.floor,
  min = Math.min,
  max = Math.max;
var modes = ['自由经营', '市长生涯', '挑战', '创造'],
  goals = ['还债并存1000', '污染低于15', '拥堵低于30', '人口达到600'],
  lands = ['平原', '河流', '海岸', '山地'],
  levels = ['简单', '普通', '困难', '专家'];
var groups = '道路 分区 电力 供水 教育 医疗 治安 消防 交通 绿化 环卫 产业 地标 拆除 平整 撤销'.split(
  ' ',
);
var layers = '原貌 拥堵 供电 供水 污染 教育 医疗 治安 消防 人口 就业 满意 土地'.split(' ');
var metrics =
  '人口 收入 支出 住宅需求 商业需求 工业需求 就业 满意 教育 净迁入 医疗 治安 消防 公交 绿化 环卫'.split(
    ' ',
  );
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
function coord(i) {
  return (i % 64) + ',' + floor(i / 64);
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
  quality = c.s.quality === undefined ? 1 : c.s.quality;
  slow = false;
  mini = false;
  tool = anchor = selected = -1;
  proposal = null;
}
function roads(i) {
  var mask = 0;
  for (var j = 0; j < 4; j++) {
    var k = i + [-64, 64, -1, 1][j],
      v = sim.get(c.a, k) % 100;
    if (v >= 8 && v <= 11 && (j < 2 || floor(k / 64) === floor(i / 64))) mask += 1 << j;
  }
  return 85 + (mask || 12);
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
function draw(v, msg) {
  view = 'map';
  v.map = true;
  if (v.rows.length) v.rows = [];
  var changed = false,
    old = v.tiles,
    r = dims(),
    a = [],
    s = c.s,
    night = quality && s.day % 8 >= 5;
  v.gridWidth = mini ? 248 : 336;
  v.size = mini ? 31 : [56, 42, 28][z];
  v.inner = v.size - (anchor >= 0 || selected >= 0 ? 4 : 0);
  for (var j = 0; j < r[0] * r[1]; j++) {
    var i = index(j, r),
      t = sim.get(c.a, i) % 100,
      color = night ? '#182845' : '#79a577',
      pic = '';
    if (mini) {
      var top = t;
      for (var y = -4; y < 4; y++)
        for (var x = -4; x < 4; x++) {
          var k = sim.get(c.a, i + y * 64 + x) % 100;
          if (k > top || (k === 3 && top < 3)) top = k;
        }
      color = mark(top);
    } else if (layer === 12) color = mark(t);
    else if (layer) color = palette[min(4, floor(sim.value(c, i, layer) / 21))];
    else {
      var id = t >= 8 && t <= 10 ? roads(i) : t;
      if (i === s.alert && s.alertUntil >= s.day && phase % 2 && quality && !slow) id = 310 + s.disaster;
      else if (night) id += 200;
      else if (
        quality &&
        !slow &&
        (phase + j) % (quality === 2 ? 2 : 4) === 1 &&
        (id === 3 || id === 5 || id === 12 || id === 18 || id === 24 || id >= 85)
      )
        id += 100;
      pic = '/common/t/' + id + '.png';
      if (
        quality &&
        !slow &&
        phase % 2 &&
        (t === 3 || t === 5 || (t >= 8 && t <= 11) || t === 12 || i === s.alert)
      )
        color = '#fff1a4';
    }
    if (i === anchor || i === selected || (proposal && !proposal.err && proposal.ids.indexOf(i) >= 0)) {
      color = '#ffce55';
      if (proposal && !proposal.err) pic = '/common/t/' + (tool >= 85 ? 0 : tool) + '.png';
    }
    if (old[j] && old[j].color === color && old[j].pic === pic) a.push(old[j]);
    else {
      changed = true;
      a.push({ color: color, pic: pic });
    }
  }
  if (changed || a.length !== old.length) v.tiles = a;
  v.title = (s.mode === 3 ? '无限' : s.cash) + '  /  ' + s.pop + '人';
  v.badge = 'D' + s.day + ' ' + ['停', '1×', '2×', '4×'][rate];
  v.hint =
    msg ||
    (mini
      ? '全城 · 点选街区定位'
      : tool >= 0
        ? sim.names[tool] + (anchor < 0 ? ' · 选起点' : ' · 选终点')
        : layer
          ? layers[layer] + ' · 蓝低 红高'
          : guide[s.guide] || s.log[0] || s.name + ' · ' + cx + ',' + cy);
  v.left = proposal && !proposal.err ? '确认' : '建设';
  v.middle = tool >= 0 ? '取消' : mini ? '街区' : '缩放';
  v.right = '市政';
}
function menu(v, id, title, items, pg) {
  view = id;
  list = items;
  page = pg || 0;
  v.map = false;
  v.tiles = [];
  v.title = title;
  v.badge = page + 1 + ' / ' + Math.ceil(items.length / 5);
  v.rows = items.slice(page * 5, page * 5 + 5);
}
function lobby(v) {
  busy = true;
  slots = [];
  function read(i) {
    if (i === 3) {
      busy = false;
      menu(v, 'slots', '方寸都市', slots);
      return;
    }
    vault.head(i, function (p) {
      slots.push(p === null ? '读取失败' : p ? p.substring(1) : '＋ 新城市 ' + (i + 1));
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
function main(v, p) {
  var s = c.s;
  menu(
    v,
    'main',
    s.name + ' · Lv' + s.rank,
    [
      '返回城市',
      '财政与贷款',
      '市政顾问',
      '数据图层',
      '全城定位',
      '统计与趋势',
      '事件与目标',
      '存档管理',
      '画质 · ' + ['省电', '均衡', '高'][quality],
      '离线发展 ' + toggle(s.offline),
      '回到市中心',
      '跳过教程',
      '返回选城',
    ],
    p,
  );
}
function finance(v, p) {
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
  a.push('产业地标费 '+m.fees[9],'上日净额 '+(s.lastNet||0),'灾害修复 '+(s.damage||0));
  menu(v, 'finance', '财政 · ' + s.cash, a, p);
}
function advice(v) {
  var m = c.m,
    a = [];

  targets = [];
  function flag(text, l, low) {
    var n = -1,
      best = low ? 101 : -1;
    for (var j = 0; j < 64; j++) {
      var z = c.z[j],
        q = (j % 8) * 8 + floor(j / 8) * 512 + 260,
        f = sim.value(c, q, l);
      if (z[0] + z[1] && (low ? f < best : f > best)) {
        best = f;
        n = q;
      }
    }
    targets.push([n, l]);
    a.push((n < 0 ? '' : coord(n) + ' ') + text);
  }
  if (m.bad >= 0) {
    var net = floor(sim.get(c.a, m.bad) / 1000) * 3;
    var power = sim.value(c, m.bad, 2) <100;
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
  menu(v, 'advice', '市政顾问', a.length ? a : ['各项运行平稳']);
}
function stats(v, p) {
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
  menu(v, 'stats', '城市统计', a, p);
}
function graph(v, i) {
  chart = i;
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
  menu(v, 'graph', metrics[i] + ' ' + minV + '~' + maxV, a);
}
function storeCity(v, id, cb) {
  busy = true;
  vault.save(id, c, function (ok) {
    busy = false;
    if (!alive) return;
    if (!ok) {
      v.hint = '保存失败 · 请检查空间';
      v.title = '保存失败';
      return;
    }
    if (cb) cb();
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
  menu(v, 'manage', c.s.name, ['立即保存', '城市改名', '复制到空位', '删除本城', '返回选城']);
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
    init(city);
    var n = c.s.offline ? max(0, min(12, floor((Date.now() - city.stamp) / 60000))) : 0;
    settle(v, n, c.recovered ? '已恢复备份' : '', n > 0 || c.recovered);
  });
}
// Keep a single resumable job per page. Time does not advance while a menu is open.
function settle(v, n, msg, save) {
  busy = true;
  pending = { left: n, total: n, msg: msg, save: save };
  v.title = n ? '离线结算' : '更新路网';
  pump(v);
}
function pump(v) {
  if (!alive || !active || !pending||pending.writing) return;
  var job = pending;
  if (!c.net || c.dirty) {
    if (!sim.step(c, 1024)) {
      pulse = setTimeout(function () {
        pump(v);
      }, 5);
      return;
    }
    sim.scan(c);
  }
  if (job.left) {
    sim.tick(c);
    job.left--;
    v.title = '离线 ' + (job.total - job.left) + ' / ' + job.total;
    pulse = setTimeout(function () {
      pump(v);
    }, 8);
    return;
  }
  pending = null;
  busy = false;
  draw(v, job.msg || (job.total ? '离线推进 ' + job.total + ' 天' : ''));
  if (job.save) storeCity(v, slot);
}
function loop(v) {
  if (!active || !alive) return;
  var wait = rate ? [0, 4000, 2000, 1000][rate] : 2000,
    now = Date.now();
  timer = setTimeout(function () {
    if (!active || !alive) return;
    if (c && !busy && view === 'map' && tool < 0 && !mini && rate) {
      if (Date.now() - now > wait + 250) slow = true;
      else if (phase % 5 === 0) slow = false;
      phase++;
      var began = Date.now();
      sim.tick(c);
      draw(v);
      if (Date.now() - began > wait / 3) slow = true;
      if (c.s.day % 10 === 0) storeCity(v, slot);
    }
    loop(v);
  }, wait);
}
export default {
  data: {
    title: '方寸都市',
    badge: '',
    map: false,
    rows: [],
    tiles: [],
    hint: '',
    size: 42,
    gridWidth: 336,
    inner: 41,
    left: '建设',
    middle: '缩放',
    right: '市政',
  },
  onInit: function () {
    pending = null;
    hidden = 0;
    alive = true;
    active = false;
    c = null;
    busy = false;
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
    active = false;
    hidden = Date.now();
    clearTimeout(timer);
    clearTimeout(pulse);
    if (c && !busy) storeCity(this, slot);
    else if (c && pending && !pending.total) {
      var job=pending,v=this
      if(!job.writing){
       job.writing=true
       vault.save(slot,c,function(ok){
         if(job!==pending)return
         job.save=!ok;job.writing=false;pump(v)
       })
      }
    }
  },
  onDestroy: function () {
    alive = false;
    clearTimeout(pulse);
    pending = targets = null;
    active = false;
    clearTimeout(timer);
    c = list = proposal = opt = null;
    this.tiles = [];
    this.rows = [];
  },
  start: function (e) {
    drag = [e.globalX, e.globalY];
  },
  end: function (e) {
    if (!drag || busy || mini) return;
    var dx = drag[0] - e.globalX,
      dy = drag[1] - e.globalY;
    drag = null;
    if (Math.abs(dx) + Math.abs(dy) > 16) {
      skip = Date.now() + 180;
      cx = max(
        0,
        min(63, cx + (dx > 16 ? Math.ceil(dx / this.size) : dx < -16 ? floor(dx / this.size) : 0)),
      );
      cy = max(
        0,
        min(63, cy + (dy > 16 ? Math.ceil(dy / this.size) : dy < -16 ? floor(dy / this.size) : 0)),
      );
      draw(this);
    }
  },
  speed: function () {
    if (!busy && this.map) {
      rate = (rate + 1) % 4;
      clearTimeout(timer);
      loop(this);
      draw(this);
    }
  },
  tap: function (j) {
    if (busy || Date.now() < skip) return;
    var i = index(Number(j)),
      t = sim.get(c.a, i) % 100;
    if (mini) {
      mini = false;
      cx = i % 64;
      cy = floor(i / 64);
      draw(this);
      return;
    }
    selected = i;
    if (tool < 0) {
      draw(
        this,
        coord(i) +
          ' ' +
          sim.names[t] +
          ' ' +
          (layer ? layers[layer] + sim.value(c, i, layer) : '点此详情'),
      );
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
      menu(this, 'info', sim.names[sim.get(c.a, selected) % 100] + ' ' + coord(selected), a);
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
      sim.apply(c, proposal);
      cancel();
      settle(this, 0, '', false);
      return;
    }
    cancel();
    layer = 0;
    menu(this, 'build', '建设目录', groups);
  },
  prev: function () {
    if (!busy)
      menu(
        this,
        view,
        this.title,
        list,
        (page + Math.ceil(list.length / 5) - 1) % Math.ceil(list.length / 5),
      );
  },
  next: function () {
    if (!busy) menu(this, view, this.title, list, (page + 1) % Math.ceil(list.length / 5));
  },
  back: function () {
    if (busy) return;
    if (!c) {
      if (view === 'seed') setup(this, 1);
      else lobby(this);
      return;
    }
    if (view === 'catalog') menu(this, 'build', '建设目录', groups, floor(cat / 5));
    else if (view === 'graph') stats(this, 1);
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
    if (view === 'slots') {
      if (slots[i] === '读取失败') {
        lobby(v);
        return;
      }
      slot = i;
      if (slots[i].charAt(0) !== '＋') {
        loadCity(v);
        return;
      }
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
        name: ['晴川', '云港', '松原'][i],
      };
      setup(v);
      return;
    }
    if (view === 'broken') {
      if (i) lobby(v);
      else loadCity(v);
      return;
    }
    if (view === 'seed') {
      opt.seed = (opt.seed * 10 + i) % 10000;
      menu(v, 'seed', '种子 ' + opt.seed, list, page);
      return;
    }
    if (view === 'setup') {
      if (!i) {
        init(sim.create(opt));
        settle(v, 0, '', true);
        return;
      }
      if (i < 5) {
        k = ['', 'mode', 'land', 'd', 'goal'][i];
        opt[k] = (opt[k] + 1) % 4;
      }
      if (i === 5) {
        opt.seed = 0;
        menu(v, 'seed', '输入种子后返回', '0 1 2 3 4 5 6 7 8 9'.split(' '));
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
      if (i === 1) finance(v);
      if (i === 2) advice(v);
      if (i === 3) menu(v, 'layer', '蓝低 · 红高', layers);
      if (i === 4) {
        mini = true;
        draw(v);
      }
      if (i === 5) stats(v);
      if (i === 6)
        menu(
          v,
          'events',
          modes[s.mode],
          [
            s.mode === 2 ? (s.won ? '挑战达成' : goals[s.goal] + ' 且80人') : '第 ' + s.day + ' 日',
          ].concat(s.log),
        );
      if (i === 7) slotMenu(v);
      if (i === 8) {
        quality = s.quality = (quality + 1) % 3;
        main(v, page);
      }
      if (i === 9) {
        s.offline = !s.offline;
        main(v, page);
      }
      if (i === 10) {
        cx = cy = 32;
        draw(v);
      }
      if (i === 11) {
        s.guide = 0;
        draw(v);
      }
      if (i === 12)
        storeCity(v, slot, function () {
          c = null;
          lobby(v);
        });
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
      if (i === 2) menu(v, 'copy', '仅可复制到空位', ['城市 1', '城市 2', '城市 3']);
      if (i === 3) menu(v, 'delete', '删除后无法恢复', ['取消', '确认删除本城']);
      if (i === 4)
        storeCity(v, slot, function () {
          c = null;
          lobby(v);
        });
      return;
    }
    if (view === 'delete') {
      if (!i) slotMenu(v);
      else {
        busy = true;
        vault.remove(slot, function (ok) {
          busy = false;
          if (ok) {
            c = null;
            lobby(v);
          } else v.title = '删除失败';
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
        v.title = '请先输入名称';
        return;
      }
      s.name = draft;
      storeCity(v, slot, function () {
        slotMenu(v);
      });
      return;
    }
    if (view === 'copy') {
      busy = true;
      vault.head(i, function (p) {
        busy = false;
        if (p !== '') {
          v.title = '非空或读取失败';
          return;
        }
        var old = c.bank;
        storeCity(v, i, function () {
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
      sim.scan(c);
      finance(v, page);
      return;
    }
    if (view === 'stats' && i >= 5 && i < 5 + metrics.length) {
      if (s.hist.length) graph(v, i - 5);
      else v.title = '先运行一天';
      return;
    }
    if (view === 'layer') {
      layer = i;
      draw(v, layer === 12 ? '绿住 · 蓝商 · 黄工 · 红公' : '');
      return;
    }
    if (view === 'advice') {
      if (!targets.length) {
        draw(v);
        return;
      }
      if (!targets[i]) {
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
    if (view === 'build') {
      cat = i;
      if (i === 15) {
        var ok = sim.undo(c);
        settle(v, 0, ok ? '已撤销' : '仅限当日上次建设', false);
        return;
      }
      if (i >= 13) {
        tool = i + 72;
        draw(v);
        return;
      }
      for (k = 0; k < (i === 0 ? 4 : i === 1 ? 3 : 5); k++) {
        var t = i === 0 ? 8 + k : i === 1 ? 12 + k * 6 : 30 + (i - 2) * 5 + k;
        a.push(sim.names[t] + ' · ' + (sim.unlock(s, t) ? sim.price(t) : '未解锁'));
      }
      menu(v, 'catalog', groups[i] + ' · 基价', a);
      return;
    }
    if (view === 'catalog') {
      k = cat === 0 ? 8 + i : cat === 1 ? 12 + i * 6 : 30 + (cat - 2) * 5 + i;
      if (!sim.unlock(s, k)) {
        v.title = '提升人口与盈余';
        return;
      }
      tool = k;
      draw(v);
    }
  },
};
