<div align="center">

<img src="bundle/icon.svg" width="68" height="68" alt="" />

# Deepoex

将 Codex 的本地项目和全局规则带到 DeepSeek Harness，继续使用原来的项目目录。

[安装](#安装) · [使用指南](#使用指南) · [从源码构建](#从源码构建) · [更新日志](CHANGELOG.md)

</div>

Deepoex 是一款非官方的 Windows 桌面插件。它读取 Codex 桌面端的项目列表，在 DeepSeek Harness（DSH）中登记你选中的路径。**不复制源码，不导入 Codex 对话，也不会自动覆盖规则。**

插件还可管理 DSH 工作区内的项目 `AGENTS.md`，忽略并恢复失效的 Codex 目录；也支持在新分支中编辑并重发消息、单条或批量永久删除本地会话，以及查看 Magpie 额度快照。

## 安装

适用于 **Windows · DeepSeek Harness Desktop `0.3.0-rc.2`**。插件依赖该版本的界面接口和会话存储格式。

1. 从 [Releases](https://github.com/Nortea575/Deepoex/releases) 下载 `Deepoex-v1.4.0.zip`。如果还没有发布包，或下载的是 `Source code`，请按[源码构建步骤](#从源码构建)生成插件。
2. 将 ZIP 解压到准备长期保留的目录。打开该目录，应直接看到 `package.json`、`cordis.patch.yml` 和 `client.js`。
3. 在 DSH 中打开 **插件 → 添加插件**，选择解压目录并启用 **Deepoex**。如提示重启，请按提示操作。
4. 在左侧栏打开 **Deepoex → 工作区同步 → 扫描本机项目**。这一步只展示扫描结果，不会添加工作区。

预构建包不需要运行 `npm install`。DSH 可能直接引用插件目录，使用期间请勿移动或删除。若已安装旧版 Codex Bridge 或 Deepoex，先在插件管理器移除旧版，再安装新包。

<details>
<summary>可选：用 PowerShell 校验下载文件</summary>

把 ZIP 和同版本的 `.zip.sha256` 文件放在同一目录，进入该目录后运行：

```powershell
$zip = 'Deepoex-v1.4.0.zip'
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

### 管理项目 AGENTS.md

打开 **项目 AGENTS.md**，选择一个 DSH 已登记且目录可用的工作区。面板读取并编辑该工作区目录中的 `AGENTS.md`；文件不存在时可以创建。点击 **预览修改** 检查完整写入内容，再确认保存。确认前不会更改文件；如果工作区或文件在预览后发生变化，需要重新读取并预览。

只支持普通 UTF-8 文本文件，拒绝符号链接、NUL 字符和超过 1 MiB 的文件或内容。此功能修改的是所选工作区内的文件，仍由 DSH 按项目目录规则加载。

### 忽略失效的 Codex 目录

扫描后，失效目录旁可以选择 **忽略**。忽略项会从待同步列表中隐藏，并显示在已忽略列表；之后可以选择 **取消忽略** 恢复。忽略记录保存在 DSH 用户目录 `DSH_HOME/deepoex-ignored-workspaces.json`（默认 `~/.dsh/deepoex-ignored-workspaces.json`），包含被忽略的目录路径，不会改写 Codex 文件。

### 编辑已发送的消息

将鼠标移到自己发出的纯文本消息上，选择 **编辑并重新生成** 或 **重新生成**，确认后在新分支发送。新分支保留这条消息之前的上下文，不包含原消息和之后的回复。原会话仍可打开。

重发会调用当前模型，可能产生费用。**创建分支不会撤销已经执行的命令或文件修改。** 带附件的消息不支持自动重发。

### 删除本地会话

> [!WARNING]
> 永久删除不可撤销。若只想从列表中隐藏会话，请使用 DSH 的归档功能。

1. 在会话行打开 **… → 永久删除**，核对标题和会话 ID。
2. 点击 **确认删除** 后立即执行。删除不可撤销。

仅支持默认 JSONL 日志、JSON 存储和内存搜索。已归档会话、子会话和带计划任务的会话也可以删除；每条会话单独校验和执行。

清理范围包括目标会话的本机日志、投影缓存及其备份、工作区列表中的关联记录。项目文件、共享附件、其他会话和自行导出的副本不受影响。

### 批量删除会话

> [!WARNING]
> 批量删除同样不可撤销。请先核对所选会话的数量和标题。

1. 悬停会话行，点击行尾的 **选择** 按钮（触屏可用 **… → 选择以批量删除**），可跨工作区继续选择；归档会话也可以选择。
2. 底部会出现「已选会话 N」操作条。点击 **删除…** 核对标题和数量，再点击 **确认删除**。
3. 删除按列表顺序逐条执行，过程中显示进度；单条失败不会回滚已成功的删除。
4. 完成后显示成功、失败和仍驻留内存的数量。失败项保持选中，关闭对话框后可重试；成功项从选择中移除。

选择状态只保存在当前页面内，刷新页面或重新打开 DSH 后会清空。仍在运行的会话删除后，列表项可能保留到 Harness 重启。

### 查看 Magpie 额度

点击左下角账户右侧的 **额度**。此功能可选，需要本机 Magpie 网关监听 `127.0.0.1:3425`。面板读取的是本机缓存，不要求填写 API Key。若快照过期，先在 Magpie 刷新，再点击 **重新读取**。

不同账户的配额分别显示，未必对应当前对话所用账户。**订阅剩余百分比不是 OpenAI API 美元余额。**

## 数据与权限

| 数据 | 访问范围 |
| --- | --- |
| Codex 用户目录 | 从 `CODEX_HOME`（默认 `~/.codex`）读取 `.codex-global-state.json` 和 `AGENTS.md`，不写入 Codex |
| DSH 用户目录 | 全局规则经预览确认后写入 `DSH_HOME/AGENTS.md`；忽略的 Codex 路径写入 `DSH_HOME/deepoex-ignored-workspaces.json` |
| DSH 工作区 | 读取已登记工作区列表；仅经预览确认后写入所选工作区的 `AGENTS.md`。不接收客户端任意路径，不删除工作区 |
| DSH 服务 | 所有 Deepoex RPC 限制为所有者。单条或批量删除只针对确认的会话；重发的内容交给 DSH 配置的模型服务 |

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
