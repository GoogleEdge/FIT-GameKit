import grid from './grid.js';
import file from '@system.file';
import storage from '@system.storage';
function path(slot, bank, i) {
  return 'internal://app/pc' + slot + '_' + bank + '_' + i + '.txt';
}
function hash(str) {
  var h = 7;
  for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 2147483647;
  return h;
}
function key(id) {
  return 'pc.slot.' + id;
}
function head(id, cb) {
  storage.get({
    key: key(id),
    default: '',
    success: function (x) {
      cb(x || '');
    },
    fail: function () {
      cb(null);
    },
  });
}
var landCodes=[];
for (var terrain=0; terrain<8; terrain++) {
  var code=terrain*101;
  landCodes.push(String.fromCharCode(33+(code>>5),33+(code&31)));
}
function save(id, c, done) {
  head(id, function (ptr) {
    if (ptr === null) return done(false);
    var bank = c.bank !== undefined && id === c.slot ? 1 - c.bank : ptr ? 1 - Number(ptr.charAt(0)) : 0;
    var i = 0,
      stamp = Date.now(),
      state = JSON.stringify(c.s),
      checks = [];
    function fail() {
      done(false);
    }
    function next() {
      if (i === 5) {
        storage.set({
          key: key(id),
          value: bank + c.s.name,
          success: function () {
            c.bank = bank;
            c.slot = id;
            done(true);
          },
          fail: fail,
        });
        return;
      }
      var str = '';
      if (i === 4) str = JSON.stringify([stamp, checks, hash(state), state]);
      else {
        // Preserve row-major save bytes while looking up each 8-cell run once.
        for (var j = i * 1024; j < (i + 1) * 1024; j+=8) {
          var row = c.a[grid.page(j)], start = (j >> 3) & 56;
          if (typeof row === 'string') {
            for (var k=start; k<start+8; k++) str += landCodes[row.charCodeAt(k)-48];
          } else {
            for (k=start; k<start+8; k++) {
              var v=row[k]%1000;
              str += String.fromCharCode(33+(v>>5),33+(v&31));
            }
          }
        }
        checks.push(hash(str));
      }
      file.writeText({
        uri: path(id, bank, i),
        text: str,
        success: function () {
          i++;
          next();
        },
        fail: fail,
      });
    }
    next();
  });
}
function load(id, done) {
  head(id, function (ptr) {
    if (!ptr || '01'.indexOf(ptr.charAt(0)) < 0) return done(null);
    var first = Number(ptr.charAt(0));
    function read(bank) {
      var i = 4,
        a = [],
        s,
        meta;
      function bad() {
        a = null;
        if (bank === first) read(1 - bank);
        else done(null);
      }
      function next() {
        file.readText({
          uri: path(id, bank, i),
          success: function (res) {
            var str = res.text;
            if (i === 4) {
              try {
                meta = JSON.parse(str);
                if (
                  !meta ||
                  typeof meta[0] !== 'number' ||
                  !meta[1] ||
                  meta[1].length !== 4 ||
                  typeof meta[3] !== 'string' ||
                  hash(meta[3]) !== meta[2]
                )
                  return bad();
                s = JSON.parse(meta[3]);
                if (s.v === 1) {
                  s.v = 2;
                  s.log = s.log || [];
                  s.hist = s.hist || [];
                }
                if (
                  s.v !== 2 ||
                  !s.tax ||
                  s.tax.length !== 3 ||
                  !s.hist ||
                  s.hist.length > 16 ||
                  !s.budget ||
                  s.budget.length !== 9 ||
                  !s.log ||
                  s.log.length > 5 ||
                  typeof s.cash !== 'number' ||
                  typeof s.day !== 'number'
                )
                  return bad();
              } catch (e) {
                return bad();
              }
              i = 0;
            } else {
              if (!str || str.length !== 2048 || hash(str) !== meta[1][i]) return bad();
              for (var j = 0; j < 2048; j += 2) {
                var v = (str.charCodeAt(j) - 33) * 32 + str.charCodeAt(j + 1) - 33;
                if (v < 0 || v > 784 || v % 100 > 84 || (v % 100 < 8 && v % 101 !== 0)) return bad();
                grid.append(a, i * 1024 + j / 2, v);
              }
              i++;
            }
            if (i === 4)
              done({ a: a, s: s, stamp: meta[0], slot: id, bank: bank, recovered: bank !== first });
            else next();
          },
          fail: bad,
        });
      }
      next();
    }
    read(first);
  });
}
function remove(id, done) {
  storage.delete({
    key: key(id),
    success: function () {
      var n = 0;
      function next() {
        if (n === 10) return done(true);
        var uri = path(id, Math.floor(n / 5), n % 5);
        n++;
        file.delete({ uri: uri, success: next, fail: next });
      }
      next();
    },
    fail: function () {
      done(false);
    },
  });
}
export default { save: save, load: load, head: head, remove: remove };
