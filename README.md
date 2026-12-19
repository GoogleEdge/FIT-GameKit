# FIT GameKit

面向 HUAWEI WATCH FIT 4 的离线游戏合集。首款作品《方寸都市》让你在 64×64 的地图上铺设道路、引入水电、规划街区，观察城市如何成长。

[构建记录](https://github.com/GoogleEdge/FIT-GameKit/actions) · [公开版本](https://github.com/GoogleEdge/FIT-GameKit/releases)

开发中。调试证书和设备绑定安装包请勿提交到公开仓库。

## 先体验

在 [Releases](https://github.com/GoogleEdge/FIT-GameKit/releases) 下载 PocketCity-unsigned.zip，解压出 PocketCity-unsigned.app，导入 [HML Wearable Simulator](https://github.com/kqakqakqa/hmlwsim)。选择方屏 336×396 或使用 FIT3+ 预设检查 408×480。点空位新建，挑选模式，点右上角开始计时。

**公开预览包未签名，不能直接安装到手表。** [安装与更新](docs/install.md) · [验证与限制](docs/device.md) · [贡献指南](AGENTS.md)

## 代码与许可

- [华为轻智能手表开发规范](https://github.com/AlanLinYu/huawei-lite-watch-development) 随仓库保留 MIT 许可、参考资料和审计器。
- 工程骨架及配置清洗改编自 [lite-watch-starter](https://github.com/lantianhcgp/lite-watch-starter)，见 docs/Starter-LICENSE。
- 私有签名工具改编自 [hap-sign-utils](https://github.com/kqakqakqa/hap-sign-utils)，见 tools/sign/LICENSE。已移除预置密钥，保留版本并检查证书和应用身份。
- 游戏代码与程序绘制素材采用仓库根目录 MIT 许可。仓库不包含华为 SDK。

### Capital · 0.1.3

[离线金融市场模拟](capital/README.md) · [机制](capital/MODEL.md) · [验证](capital/VERIFY.md)

<!--catalog-->

### 方寸都市 · 0.3.3

[游戏和操作指南](games/pocket-city/README.md) · [构建与下载](https://github.com/GoogleEdge/FIT-GameKit/releases)
