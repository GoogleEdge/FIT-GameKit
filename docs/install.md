# 预览、签名和更新

## 无证书时

在公开 Release 下载 PocketCity-unsigned.zip 并解压。PocketCity-unsigned.app 可导入 hmlwsim。PocketCity-unsigned.hap 是未签名的 Lite Wearable 包，不能直接安装。audit.txt 是静态检查输出，Linux 可能无法用 System.Drawing 读取图片尺寸。若 Release 暂不可用，可从成功的 Pocket City 工作流下载同名构建产物。

## 受控真机调试

需要与你的设备和应用绑定的有效调试 Profile，以及签发调试证书时使用的匹配私钥。应用标识为 com.googleedge.pocketcity。现有其他应用的资料不一定能用。不要把私钥粘贴到聊天或公共仓库，也不要使用公开示例密钥。

1. 在华为开发者后台为本应用和测试设备办理调试证书与 Profile。确认适用设备、证书有效期和标识一致。如果没有这些材料，可以先体验模拟器。
2. 在自己控制且仅授权人员可读的独立私有仓库中导入已审核的源码，设置 fit4-device 环境和保护规则。将未加密 PKCS#8 PEM 文本放入该环境的 PC_KEY_PEM Secret，将 .p7b 的 Base64 单行内容放入 PC_PROFILE Secret。公有仓库的签名任务会跳过。仅对审核过的 main 执行 Private device signing。私有构建产物仍对该仓库的读者可见，保留一天。
3. 也可在已有的可信签名机上安装 Node 22，执行 npm ci --ignore-scripts --prefix tools/sign。由受控密钥管理器注入 PC_KEY_PEM 后执行 node tools/sign/sign.mjs PocketCity-unsigned.app /安全路径/profile.p7b PocketCity.hap。脚本核对包名、证书和私钥。签名链尚未使用真实资料验证。
4. 将签名后的 PocketCity.hap 交给已配对手机上支持本地调试安装的华为穿戴管理工具。仅在当前手机、地区、固件提供相应入口时选择本地安装并确认目标手表。iPad 端安装路径未验证。如无入口，需使用华为支持的设备调测渠道。记录完整报错和固件版本，不要公开设备标识。

升级前先在游戏内保存，可额外复制到空位。新版本应沿用包名及签名身份并提高 version.code，优先覆盖更新。不要先卸载，卸载可能清除所有本地槽位，游戏内副本也会一起丢失。此版本没有手机导出或云同步。
