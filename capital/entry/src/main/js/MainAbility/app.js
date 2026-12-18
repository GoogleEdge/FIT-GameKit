import charts from './common/analytics.js'
import market from './common/engine.js'
import storageKit from './common/vault.js'
export default {
 onCreate:function(){},
 onDestroy:function(){},
 analytics:function(){return charts},
 engine:function(){return market},
 saves:function(){return storageKit}
}
