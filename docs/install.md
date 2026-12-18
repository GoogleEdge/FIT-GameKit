# 预览、签名和更新

## 无证书时

在公开 Release 下载 PocketCity-unsigned.zip 并解压。PocketCity-unsigned.app 可导入 hmlwsim。PocketCity-unsigned.hap 是未签名的 Lite Wearable 包，不能直接安装。audit.txt 是静态检查输出，Linux 可能无法用 System.Drawing 读取图片尺寸。若 Release 暂不可用，可从成功的 Pocket City 工作流下载同名构建产物。

## FIT 4 调试签名

在 main 推送游戏、共享组件、构建脚本或签名流程改动时，FIT 4 debug signing 会自动运行，也可以从 Actions 手动执行。0.2.0 固定使用 city-0.2.0-dev.5 的已核对原包。更新游戏请同步递增 version.code 和 version.name，新版本会从该提交构建。只签署 com.googleedge.pocketcity 的 Lite Wearable 调试包。

仅在仓库 Secrets 中配置 SIGN_CERT_BASE64（根、中间、开发证书组成的 PEM 链文件的 Base64）、SIGN_PROFILE_BASE64（已签发的调试 Profile）、SIGN_KEYSTORE_BASE64（原 P12）、SIGN_STORE_PASSWORD、SIGN_KEY_PASSWORD 和 SIGN_KEY_ALIAS。如别名未注入，程序仅在原 P12 中的私钥、公钥与 Profile 证书均匹配时读取该条目的别名。保护 main 和工作流的写入权限。不要在 PR 中使用签名 Secrets，也不要把真实材料、设备标识或已签名的包放进公开仓库。

流程用 SDK 的 haptobin_tool、hap-sign-tool 和 app_packing_tool 生成包含 signed.bin 的 HAP。验证包含 Profile 的 CMS 签名、证书链、别名、有效期、包名和设备列表非空，还会比对全部文件及 4096 字节分块摘要。只有实际绑定的设备可用于安装测试。

### 取回签名包

在同一次运行下载 sdk-input 和 fit4-encrypted 两个产物，有效期一天。解压后把 PocketCity-unsigned.hap 和 PocketCity-signed.enc 放在工程根目录。加密密钥由原 P12 文件字节和随机盐通过 HKDF 派生，使用 AES-256-GCM。保留原 P12，重新导出可能改变文件内容。

在可信 Linux 环境准备 Python 3、cryptography 和 OpenSSL 3。由本地安全存储注入 SIGN_CERT_BASE64、SIGN_PROFILE_BASE64 和 SIGN_KEYSTORE_BASE64，运行以下命令。解密不需要口令或私钥导出。核对打印的 SHA-256 与签名任务中的值。

```sh
python3 -I tools/sign/fit4.py open PocketCity-unsigned.hap PocketCity-signed.hap
```

通过配对手机的应用调测助手选择 PocketCity-signed.hap。签名包内含设备绑定信息，请仅私下传输。实际安装和运行需要在表上确认。

升级前先在游戏内保存，可额外复制到空位。新版本应沿用包名及签名身份并提高 version.code，优先覆盖更新。不要先卸载，卸载可能清除所有本地槽位，游戏内副本也会一起丢失。此版本没有手机导出或云同步。
