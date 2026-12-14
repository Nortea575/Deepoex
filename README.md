<div align="center">

<img src="bundle/icon.svg" width="68" height="68" alt="" />

# Deepoex

将 Codex 的本地项目和全局规则带到 DeepSeek Harness，继续使用原来的项目目录。

[安装](#安装) · [使用指南](#使用指南) · [从源码构建](#从源码构建) · [更新日志](CHANGELOG.md)

</div>

Deepoex 是一款非官方的 Windows 桌面插件。它读取 Codex 桌面端的项目列表，在 DeepSeek Harness（DSH）中登记你选中的路径。**不复制源码，不导入 Codex 对话，也不会自动覆盖规则。**

除同步外，插件还支持在新分支中编辑并重发消息、退出后删除本地会话，以及查看 Magpie 额度快照。

## 安装

适用于 **Windows · DeepSeek Harness Desktop `0.3.0-rc.1`**。插件依赖该版本的界面接口和会话存储格式。

1. 从 [Releases](https://github.com/Nortea575/Deepoex/releases) 下载 `Deepoex-v1.1.2.zip`。如果还没有发布包，或下载的是 `Source code`，请按[源码构建步骤](#从源码构建)生成插件。
2. 将 ZIP 解压到准备长期保留的目录。打开该目录，应直接看到 `package.json`、`cordis.patch.yml` 和 `client.js`。
3. 在 DSH 中打开 **插件 → 添加插件**，选择解压目录并启用 **Deepoex**。如提示重启，请按提示操作。
4. 在左侧栏打开 **Deepoex → 工作区同步 → 扫描本机项目**。这一步只展示扫描结果，不会添加工作区。

预构建包不需要运行 `npm install`。DSH 可能直接引用插件目录，使用期间请勿移动或删除。若已安装旧版 Codex Bridge 或 Deepoex，先在插件管理器移除旧版，再安装新包。

<details>
<summary>可选：用 PowerShell 校验下载文件</summary>

把 ZIP 和同版本的 `.zip.sha256` 文件放在同一目录，进入该目录后运行：

```powershell
$zip = 'Deepoex-v1.1.2.zip'
$expected = ((Get-Content -LiteralPath "$zip.sha256" -Raw) -split "\s+")[0]
if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $expected) { throw '校验失败，请重新下载' }
'SHA-256 校验通过'
```

</details>

## 使用指南

### 添加工作区

在 **工作区同步** 中勾选「待同步」项目，点击 **同步所选**。也可以选择 **全部同步**。插件会重新检查目录，跳过已经注册、失效或从 Codex 清单中移除的路径。

项目列表来自 Codex 桌面端已添加的项目，而非 `config.toml` 的信任记录。插件不会创建缺失的目录，也不会移除 DSH 已有的工作区。以后新增项目时，重新扫描即可。

### 选择性同步全局规则

打开 **全局 AGENTS.md 对比**。左侧是 Codex，右侧是 DSH，写入方向始终是 **Codex → DSH**。

| 目标 | 操作 |
| --- | --- |
| 添加一条 Codex 规则 | 勾选左侧新增行，保留右侧内容 |
| 替换一条 DSH 规则 | 同时勾选左侧新行和右侧要删除的旧行 |
| 保留 DSH 专属规则 | 不勾选右侧要保留的行，使用 **预览所选** |
| 让两份文件完全相同 | 选择 **预览全部覆盖**，核对后确认 |

预览不会写入文件。确认前若任一文件发生变化，请重新对比。完整覆盖会替换 DSH 专属规则和换行格式，请先保留仍需使用的内容。仅支持单份不超过 1 MiB 的 UTF-8 文本；差异过大时会拒绝比较。

### 编辑已发送的消息

将鼠标移到自己发出的纯文本消息上，选择 **编辑并重新生成** 或 **重新生成**，确认后在新分支发送。新分支保留这条消息之前的上下文，不包含原消息和之后的回复。原会话仍可打开。

重发会调用当前模型，可能产生费用。**创建分支不会撤销已经执行的命令或文件修改。** 带附件的消息不支持自动重发。

### 删除本地会话

> [!WARNING]
> 永久删除不可撤销。若只想从列表中隐藏会话，请使用 DSH 的归档功能。

1. 在会话行打开 **… → 永久删除**，核对标题和会话 ID。
2. 确认后，若提示「已排队」，请在 **30 分钟内完全退出 DSH，包括托盘进程**。每次退出只能排队一条。
3. 等待约 15 秒后重新打开 DSH，核对结果。排队不代表已经删除。

自动清理需要 Windows 默认安装位置的 Node.js。若弹窗只显示 PowerShell 命令，请在完全退出 DSH 后按提示执行。仅支持默认 JSONL 日志、JSON 存储和内存搜索。活动会话、受保护的关联会话、计划任务或日志变化都可能阻止清理。

清理范围包括目标会话的本机日志、投影缓存及其备份、工作区列表中的关联记录。项目文件、共享附件、其他会话和自行导出的副本不受影响。排队后如果会话目录列表变化，或目标日志的文件标识、大小、修改时间发生变化，清理会取消。

### 查看 Magpie 额度

点击左下角账户右侧的 **额度**。此功能可选，需要本机 Magpie 网关监听 `127.0.0.1:3425`。面板读取的是本机缓存，不要求填写 API Key。若快照过期，先在 Magpie 刷新，再点击 **重新读取**。

不同账户的配额分别显示，未必对应当前对话所用账户。**订阅剩余百分比不是 OpenAI API 美元余额。**

## 数据与权限

| 数据 | 访问范围 |
| --- | --- |
| Codex 用户目录 | 从 `CODEX_HOME`（默认 `~/.codex`）读取 `.codex-global-state.json` 和 `AGENTS.md`，不写入 Codex |
| DSH 用户目录 | 经确认后写入 `DSH_HOME`（默认 `~/.dsh`）下的 `AGENTS.md`；退出后清理仅针对确认的会话 |
| DSH 服务 | 工作区通过注册接口添加；同步、额度和清理请求限制为所有者。重发的内容交给 DSH 配置的模型服务 |

## 从源码构建

使用 Windows、Node.js 22.14 或更新版本及 npm。构建和测试只依赖 Node.js 内置模块，无需安装第三方包。

```powershell
git clone https://github.com/Nortea575/Deepoex.git
cd Deepoex
npm run check
```

通过后在 DSH 中选择生成的 **`dist/`**，不要选择仓库根目录。

| 命令 | 作用 |
| --- | --- |
| `npm run build` | 合并客户端模块、复制插件资源并检查 JavaScript 语法 |
| `npm test` | 使用临时目录和模拟数据运行隔离测试 |
| `npm run check` | 构建并运行测试 |
| `npm run release` | 完成检查后，使用 Windows 自带的 `tar.exe` 在 `release/` 生成 ZIP 和 SHA-256 校验文件 |

界面代码位于 [src/client](src/client)，本地服务位于 [src/host](src/host)。[bundle](bundle) 存放插件清单、图标和语言资源；[scripts](scripts) 与 [test](test) 分别用于构建和测试。GitHub Actions 在 Windows 上执行同一套打包检查，不会自动发布 Release。
