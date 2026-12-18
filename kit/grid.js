// 64 pages of 8 x 8 cells. Undeveloped land occupies one ASCII character per tile.
// Developed pages use numeric cells so the road labels never touch the save format.
function page(i) {
  return ((i >> 9) << 3) + ((i >> 3) & 7);
}
function offset(i) {
  return ((i >> 6) & 7) * 8 + (i & 7);
}
function position(b, k) {
  return (b >> 3) * 512 + (b & 7) * 8 + (k >> 3) * 64 + (k & 7);
}
function get(a, i) {
  if (i < 0 || i >= 4096) return -1;
  var row = a[page(i)],
    j = offset(i);
  return typeof row === 'string' ? (row.charCodeAt(j) - 48) * 101 : row[j];
}
function expand(row) {
  var r = [];
  for (var j = 0; j < row.length; j++) r.push((row.charCodeAt(j) - 48) * 101);
  return r;
}
function append(a, i, v) {
  var b = page(i),
    row = a[b] || '';
  if (typeof row === 'string') {
    if (v % 100 < 8) {
      a[b] = row + String.fromCharCode(48 + (v % 100));
      return;
    }
    row = a[b] = expand(row);
  }
  row.push(v);
}
function set(a, i, v) {
  var b = page(i),
    r = a[b];
  if (typeof r === 'string') r = a[b] = expand(r);
  r[offset(i)] = v;
}
function compact(a, b) {
  var r = a[b],
    s = '';
  if (typeof r === 'string') return true;
  for (var j = 0; j < 64; j++) {
    if (r[j] % 100 >= 8) return false;
    s += String.fromCharCode(48 + (r[j] % 100));
  }
  a[b] = s;
  return true;
}
export default { page: page, position: position, get: get, set: set, append: append, compact: compact };
