# FIT GameKit 接手指南

先读 skills/huawei-lite-watch-development/SKILL.md、相关 references 和 docs/device.md。目标为 FIT 4 的 Lite Wearable FA 工程，原生 HML、CSS 与 JerryScript。不要用网页布局或其他 Wearable 的能力替代真机验证。

1. 逻辑修改集中在 games/pocket-city/entry/src/main/js/MainAbility。地图数值编码和存档格式见游戏 README。新增存档版本必须保留旧数据的迁移路径，先写失败与损坏恢复用例。
2. 跨游戏存档代码修改 kit/vault.js，紧凑网格修改 kit/grid.js。不要直接修改构建时复制到 common 的副本。不同应用必须分配不同 bundleName。不得将 SDK、证书、设备号、私钥、调试安装包或玩家存档提交到仓库。
3. 使用 Python 3、Pillow 11.3、Node 22 和 HarmonyOS CLT 6.1.1.280。按 .github/workflows/city.yml 顺序生成资源、复制模块、测试、编译并检查包。用 scripts/compile.py 创建隔离构建，脚本文件尺寸、JerryScript 解析及模拟器均需检查。不要将 release 快照转换警告当作成功。先后运行审计，编译后加 BuiltJsPath。Linux 下图片尺寸检查可能无效，另以 Pillow 核查。
4. 改版本时同步 config.json、CHANGELOG.md、游戏说明，执行 python3 scripts/readme.py。检查 diff。推送 main 会公开发布未签名预览。只有受控的私有仓库可用 private-sign.yml。
5. 检查 336×396 与 408×480，验证单击、拖动、购建、断网、熄屏、存档恢复、密集城市和长时间运行。分别说明主机测试、编译、网页模拟、DevEco 模拟、实机结果。
