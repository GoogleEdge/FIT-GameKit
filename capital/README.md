# Capital 0.1.4

面向 HUAWEI WATCH FIT 4 的离线金融游戏开发预览。所有公司、货币和收益均为虚构。无账号、网络请求和真实交易。

## 第一笔交易

1. 首屏左右切换世界。空位点开始游戏直接使用默认参数，或点自定义开局选择模式、难度、资金和种子。下一页可调规则，返回第一页点开始游戏。
2. 点行情，选第一只股票，点顶部代码打开详情，点委托交易、预览订单、确认委托。初始 40% 在现货账户，20% 在保证金，10% 在衍生品，20% 在现金，10% 在银行。
3. 点右上角倍率控制时间。点 Capital 打开功能菜单。总资产打开快讯。点标题回主页。底部翻页，左上角箭头回到上级。
4. 进入持仓、持仓明细，点持仓发起平仓。未成交的单在订单管理点选撤销。空头通过做空新开，卖出现有多仓要从持仓进入。
5. 银行信用可借还款，账户划转可存取款。选中一只资产后连续推进，进入价格与量或策略回测。换标的会清空单资产历史。
6. 功能菜单第二页保存并退出。离线功能默认关闭，开启后按每分钟一时段计，单次最多 120 段。重大事件可能提前暂停，功能菜单末页继续结算或跳过。

金融生涯进阶需成交至少 4 次、信用至少 55、净值至少初始的 90%。危机、高通胀、去杠杆和泡沫改变初始状态。去杠杆还要还清贷款，稳健投资需最大回撤低于 10%。沙盒可调整利率和规则、触发事件。重开时记录同一槽位最近八次峰值，沙盒单列。

## 工程与构建

从仓库根执行 node capital/tools/check.cjs。CLT 6.1.1.280、Node 22 与 Pillow 11.3 环境下依次运行以下命令。资源脚本生成图标、行情插画与卡片。完整流水线见 [.github/workflows/capital.yml](../.github/workflows/capital.yml)。

```sh
python3 capital/tools/icon.py
python3 capital/tools/compile.py
python3 scripts/clean_config_in_app.py out/Capital.app
python3 capital/tools/pack.py
```

模拟器加载 SDK 的未签名 APP。手表使用单独转换的 FA7 HAP，公开版本未签名。真机需 com.googleedge.capital 对应设备的调试 Profile 和匹配证书与私钥，仅在私有环境签名。切勿提交签名材料。

[金融规则与存档](MODEL.md) · [验证记录](VERIFY.md)

原创代码及图标沿用根 MIT 许可。工程骨架、配置清洗沿用 lite-watch-starter，见 [Starter-LICENSE](../docs/Starter-LICENSE)。hmlwsim、JSZip、Playwright、Pillow 仅用于构建验证，未打入游戏。未分发华为 SDK 或第三方行情。

### 本地签名

私有工作区中安装cryptography 50 及 OpenSSL 3。安全注入 SIGN_CERT_BASE64（PEM 链）、SIGN_KEYSTORE_BASE64（P12）和 SIGN_STORE_PASSWORD。执行 python3 -I capital/tools/sign_local.py dist/Capital-unsigned.hap /private/profile.p7b /private/Capital-signed.hap 。输出必须在公开仓库之外，使用前核对身份及打包结果。脚本拒绝覆盖已有文件。

### FA7 安装说明

0.1.4 沿用方寸都市 0.3.3 的 FIT 4 配置。HAP 的 config.json 使用 API 7、default、version.code 0，pack.info 与 manifest 保留工程版本代码 10002。请使用已签名的独立 HAP 进行真机安装。APP 内的 HAP 只供 SDK 预览。旧 API 10 包若提示版本降级，请先保留原应用和存档，卸载会清空本地数据。

开局插画仅作装饰。进入市场后，价格与量页面展示已发生的模拟行情。主题和紧凑模式位于游戏设置。

## 0.1.4 操作

- 首页点 Capital 打开完整菜单，点倍率控制时间，点净值打开快讯或研究。折线下短柱表示净值变动幅度。节能模式跳过入场过渡。
- 行情选标的，交易直接打开当前标的。点图推进 6 小时，点星号收藏，点标的代码打开高级委托、策略与基本面。K 线由已观察的时段价聚合，略过没有成交且价格未变的休市样本。单标的最近 64 档，切换标的重置样本。
- 左右拖动刻度盘调数量，减号和加号微调，从左端向右滑到底确认。快捷卖出只处理最早一笔符合条件的手动现货多仓。卖出其他批次或平衍生品请在持仓明细中操作。休市时挂单，最终成交按开市时的价格、费用和余额决定。
- 新快讯的数值为政策利率或宏观冲击值的事件前后快照。旧版 v2 的三字段事件仍可阅读。点查看影响打开财经研究。风险提示与模拟行情仅供游戏使用。
