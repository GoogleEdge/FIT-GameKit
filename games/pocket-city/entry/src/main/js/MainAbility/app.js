import city from './common/city.js';
import vault from './common/vault.js';
export default {
  onCreate: function () {},
  onDestroy: function () {},
  engine: function () {
    return city;
  },
  saves: function () {
    return vault;
  },
};
