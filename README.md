<p align="center">
  <img src="./chat2Data/svc_gatewayService/www/images/favicon.svg" width="72" height="72" alt="DataPilot">
</p>

<h1 align="center">DataPilot</h1>

<p align="center">
  用中文提问，把 Excel、MySQL 和 SQLite 中的数据变成图表和解答。
</p>

<p align="center">
  <a href="#分析示例">看一段对话</a> ·
  <a href="#快速开始">试用样表</a> ·
  <a href="#部署指南">自行部署</a> ·
  <a href="#系统架构">系统架构</a> ·
  <a href="#仓库导航">开发文档</a>
</p>

## 为什么做 DataPilot

> 华南的销售额增长了 30%，增幅排第一。那按增长金额算，华南还排第一吗？

做销售月报时，这样的追问很常见。数据都在手边，可换个比较角度，你可能就得调整透视表，或请同事重新写一条 SQL。

DataPilot 是一个可以自己部署的对话式数据分析工具。上传工作簿或连接数据库后，你可以直接用中文提问。DataPilot 会生成并执行 SQL，把结果整理成文字和图表。有了新问题，在同一段对话里接着问就行。

![DataPilot 工作台，含文件上传、模型选择和三个提问示例](./docs/images/workspace.png)

## 分析示例

[销售明细样表](./docs/examples/regional-sales.xlsx)里有华东和华南两个月的销售额。用这四条记录，就能看出两种排名的区别。

> **你问**　2 月哪个地区的销售额环比增长最快？把两个地区 1 月和 2 月的销售额画成分组柱状图。

**华南增长最快**，销售额从 8,000 元涨到 10,400 元，增长了 30%。同期华东增长了 20%。

> **接着问**　那按增长金额排呢？

**两个地区并列第一**，都比上个月多卖了 2,400 元。华南 1 月的销售额较低，所以增长率更高。

| 地区 | 1 月销售额 | 2 月销售额 | 增长率 | 增长金额 |
| --- | ---: | ---: | ---: | ---: |
| 华南 | 8,000 元 | 10,400 元 | **30%** | **2,400 元** |
| 华东 | 12,000 元 | 14,400 元 | 20% | **2,400 元** |

## 你可以用它做什么

| 数据来源 | 在哪里操作 | 可以这样问 |
| --- | --- | --- |
| Excel | 在「Excel 分析」上传 `.xlsx`，预览工作表 | 哪些产品连续三个月销量下滑？把趋势画出来。 |
| MySQL | 在「数据库分析」连接数据库，选择要分析的表 | 上个月下过单的客户里，有多少人这个月又买了一次？ |
| SQLite | 在「数据库分析」上传 `.db` 文件，连接后选表 | 最近八周，每周有多少笔订单？哪一周的退款率最高？ |

在「结果分析」里可以查看图表。下次登录时，从「历史会话」打开原来的对话，就能继续分析。配置好邮件服务后，告诉 DataPilot「把刚才的分析发到我的邮箱」，它会把最近一次完整分析发到你的注册邮箱。

## 快速开始

如果团队已经部署了 DataPilot，打开网关的[登录页](./docs/images/login.png)（`/login.html`）。首次使用可点击「立即注册」或访问 `/register.html`。本机默认登录地址为 `http://127.0.0.1:9000/login.html`。还没有运行环境时，请先按[部署指南](#部署指南)启动服务。

1. 下载[销售明细样表（Excel）](./docs/examples/regional-sales.xlsx)，在「Excel 分析」选择模型并上传 `regional-sales.xlsx`。首次上传会自动创建会话。
2. 预览「销售明细」工作表，确认能看到月份、地区和销售额三列。
3. 依次发送[分析示例](#分析示例)中的两个问题，在「结果分析」中查看柱状图，核对增长率和增长金额。

> **再试一个问题**　两个地区合起来，2 月销售额比 1 月增长了百分之几？

合计销售额从 20,000 元增至 24,800 元，增长了 **24%**。如果你算出了 25%，看看是不是直接平均了两地的增长率。两地 1 月的销售额不同，计算整体增长率时要先把每个月的销售额分别加起来。

## 部署指南

DataPilot 包含一个网关和六个后端服务。运行时需要 Etcd、MySQL、Redis、FastDFS 和至少一个可用模型。可以通过 Ollama 在本地运行模型，也可以接入 DeepSeek、GPT 或 Qwen。邮件验证码和分析报告需要配置 [SMTP](./chat2Data/svc_notifyService/README.md#构建与启动)。

> [!IMPORTANT]
> 建议先在隔离环境里用样表试运行。使用外部模型时，表结构、样本和查询结果会发送给模型服务。填写密钥前，请核对[模型服务地址](./chat2Data/README.md#启动后端)。
>
> 数据库连接信息可能包含密码，会保存在 MySQL 和 Redis 中。共享 Excel 连接的[表级权限检查尚不完整](./chat2Data/svc_dbService/README.md#待修复的-excel_default-共享连接表级鉴权问题)，请避免让互不信任的用户共用实例。

### 从源码构建

准备好 [Linux 构建依赖](./chat2Data/README.md#1-准备依赖)后，在仓库根目录运行以下命令。如果 `bite_scaffold` 安装在其他位置，请调整 `CMAKE_PREFIX_PATH`。

```bash
cmake -S chat2Data -B chat2Data/build/release \
    -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTING=OFF \
    -DCMAKE_PREFIX_PATH="$PWD/../cpp-microservice-scaffold/install-release"
cmake --build chat2Data/build/release --parallel 2
```

### 启动并验证

进入 `chat2Data/` 目录，按[启动说明](./chat2Data/README.md#快速开始)配置服务。

1. 启动网关，检查登录页能否打开。登录和分析功能还需要后端服务。
2. 按[建表说明](./chat2Data/README.md#3-构建业务服务并准备数据库)准备数据库。用户表和会话表的初始化脚本含有删表语句，**请勿在已有数据的库上重复执行**。
3. 核对[服务地址、凭据和模型配置](./chat2Data/README.md#服务配置)，启动六个后端服务，再用[销售样表](#快速开始)验证上传、查询和追问。

<details>
<summary>如何单独检查网关和登录页？</summary>

在网关所在的机器上执行以下命令。如果修改了监听端口，请把 `9000` 换成实际端口。

```bash
curl -fsS http://127.0.0.1:9000/health
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:9000/login.html
```

健康检查应返回 `"status":"healthy"`，登录页应返回 `200`。如果使用容器端口映射，请在浏览器中使用宿主机地址和映射后的端口。

</details>

<details>
<summary>只想试试 Excel 上传，可以少启动几个服务吗？</summary>

可以单独运行 [chat2ExcelEasy](./chat2ExcelEasy/)。它把网页、HTTP 接口和 Excel 解析放在一个进程中，适合检查文件上传。

[单进程应用](./chat2ExcelEasy/source/chat2ExcelServer.cc)使用的模型名是 `deepseek-chat`，而仓库里的 [LLMKit](./cpp-ai-chat-sdk/sdk/src/ChatSDK.cc) 注册的是 `deepseek-flash`。配置密钥后，模型名不匹配会导致启动失败。下面的命令只为本次进程取消密钥，此时可以打开网页、上传文件，聊天接口会返回 `503`。要体验完整对话，请使用上面的 DataPilot。

在仓库根目录运行以下命令。

```bash
cmake -S chat2ExcelEasy -B chat2ExcelEasy/build/release \
    -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTING=OFF \
    -DCMAKE_PREFIX_PATH="$PWD/../cpp-microservice-scaffold/install-release"
cmake --build chat2ExcelEasy/build/release --target chat2ExcelEasy --parallel 2
env -u DEEPSEEK_API_KEY ./chat2ExcelEasy/build/release/chat2ExcelEasy \
    --host=127.0.0.1 --port=9080
```

浏览器打开 `http://127.0.0.1:9080/`，或另开一个终端，从仓库根目录上传样例文件。成功响应中会包含 `success=true` 和 `result.fileId`。

```bash
curl -fsS 'http://127.0.0.1:9080/api/uploadFile?fileName=regional-sales.xlsx' \
    -H 'Content-Type: application/octet-stream' \
    --data-binary @docs/examples/regional-sales.xlsx
```

</details>

## 系统架构

**模型负责生成查询，数据库负责计算。** 比如你问两个地区合计增长了多少，数据库可以先按月份汇总销售额，再用两个月的合计值计算增长率。

1. **准备数据。** 上传 Excel 时，文件服务把原件存入 FastDFS，Excel 解析服务识别表头和列类型，数据库服务将工作表导入 MySQL。连接 MySQL 或 SQLite 时，DataPilot 直接查询你选中的表。
2. **执行查询。** AI 服务将表结构和每张表最多 5 行样本交给模型生成 SQL。数据库服务[校验 SQL](./chat2Data/svc_dbService/dbDriver/sqlValidator.cc) 并检查引用的表，再执行查询。样本帮助模型理解列的含义，统计范围由查询条件决定。
3. **展示结果。** 模型根据查询结果生成解释和图表配置，网关把回答逐段发给浏览器。LLMKit 将消息保存在 SQLite 中，MySQL 记录会话归属和关联的数据源，Redis 缓存会话信息。

```mermaid
flowchart LR
    Browser["浏览器"] -->|HTTP| Gateway["API 网关"]
    Gateway -->|登录鉴权| User["用户服务"]
    Gateway -->|上传文件| File["文件服务"]
    Gateway -->|连接数据库| DB["数据库服务"]
    Gateway -->|提问与追问| AI["AI 服务"]
    File -->|解析工作簿| Excel["Excel 解析服务"]
    File -->|导入工作表| DB
    AI -->|执行 SQL| DB
    AI -->|LLMKit| Model["语言模型"]
    User -->|发送验证码| Mail["通知服务"]
    AI -->|发送分析结果| Mail
```

后端使用 C++17 开发，通过 Etcd 注册和发现服务。常规服务调用使用 brpc 和 Protobuf，网关通过 HTTP 和 Server-Sent Events（SSE）向浏览器[逐段返回分析结果](./chat2Data/README.md#流式发送)。

## 仓库导航

| 想了解什么 | 从哪里开始 |
| --- | --- |
| 部署、调试 DataPilot | [chat2Data](./chat2Data/) · [HTTP 接口](./chat2Data/README.md#接口示例) · [常见问题](./chat2Data/README.md#常见问题) |
| 跟踪一次分析请求 | [网关路由](./chat2Data/svc_gatewayService/gatewayServiceImpl.cc) · [AI 消息处理](./chat2Data/svc_aiService/aimessageHandler.cc) · [数据库执行](./chat2Data/svc_dbService/dbBusiness.cc) |
| 在 C++ 项目里接入模型 | [LLMKit 组件库](./cpp-ai-chat-sdk/) · [ChatSDK 接口](./cpp-ai-chat-sdk/sdk/include/ChatSDK.h) · [模型适配](./cpp-ai-chat-sdk/sdk/src/) · [调用示例](./cpp-ai-chat-sdk/examples/) |
| 单独运行 Excel 应用 | [chat2ExcelEasy](./chat2ExcelEasy/) · [服务入口](./chat2ExcelEasy/source/main.cc) · [网页](./chat2ExcelEasy/web/) |
| 修改协议和运行测试 | [RPC 协议](./chat2Data/proto/) · [代码生成与测试](./chat2Data/README.md#开发与测试) · [测试目录](./chat2Data/test/) |
| 学习各组件的用法 | [独立示例](./example/) · [RPC](./example/rpc/) · [FastDFS](./example/fastdfs/) · [Excel 解析](./example/openXLSX/) |

两个应用都通过 CMake 的 `add_subdirectory` 编译本仓库中的 LLMKit。单独使用模型组件时，也可以查看 [LLMKit 独立仓库](https://github.com/fw-QAQ/LLMKit)。微服务脚手架由 `find_package(bite_scaffold)` 加载，修改脚手架后需要重新构建并安装。相关说明见 [RPC 和 FastDFS 补丁](./chat2Data/patches/README.md)及[脚手架实验仓库](https://github.com/fw-QAQ/study1/tree/master/cpp_microservice_scaffold_test)。

### 来源与许可

[组件示例](./example/LICENSE)和[网关前端](./chat2Data/svc_gatewayService/frontendLicense.txt)分别附有木兰宽松许可证第 2 版。前端来源与适配记录见[网关说明](./chat2Data/svc_gatewayService/frontendSource.md)，单进程版网页使用的第三方库见[依赖清单](./chat2ExcelEasy/web/vendor/README.md)。
