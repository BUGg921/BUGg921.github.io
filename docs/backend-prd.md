# BUGg921 个人网站后端 PRD

> 文档版本：v1.0
> 文档状态：待评审
> 更新日期：2026-07-23
> 产品负责人：BUGg921

## 1. 产品概述

### 1.1 背景

BUGg921 个人网站目前由 Vue 3、Vite SSG 和 GitHub Pages 构成，已经包含首页、工具、常用链接、服务、文章、项目和“关于我 / Now”等页面。

现有架构适合展示静态内容，但链接、服务状态和 Now 内容都保存在前端代码中。每次修改都需要修改代码、重新构建并发布，不适合长期维护，也无法自然扩展联系表单、后台管理、浏览数据等动态能力。

### 1.2 产品定位

新增一个独立的 Java Spring Boot 后端，为个人网站提供轻量、可靠、可扩展的内容 API。

前端继续由 GitHub Pages 托管，现有纯前端工具继续在浏览器本地运行。后端只负责需要动态读取、持久化或管理的数据。

### 1.3 产品原则

- 保留现有网站，不进行全站重构。
- 静态优先：不需要后端的能力继续静态化。
- 渐进增强：后端不可用时，前端仍能展示本地默认内容。
- 隐私优先：JSON、时间戳、Base64 和 URL 编解码内容不得上传。
- 小步上线：先完成只读 API，再逐步增加管理与写入能力。
- 资源可控：适配 2 核 2G Linux 服务器。

## 2. 产品目标

### 2.1 首版目标

1. 建立可独立部署的 Spring Boot API 服务。
2. 将常用链接、服务入口和 Now 内容迁移为可持久化数据。
3. 让现有 Vue 前端从 API 获取数据。
4. 后端异常时，前端自动使用现有静态配置，不出现空白页。
5. 在 2 核 2G 服务器上通过 HTTPS 稳定运行。
6. 建立数据库迁移、日志、健康检查、备份和回滚基础能力。

### 2.2 成功指标

- 首版三个内容 API 均可从生产网站正常访问。
- API 正常时，前端展示后端返回的最新内容。
- API 停止运行时，链接、服务和 Now 页面仍展示本地默认内容。
- 公共查询接口在正常负载下 P95 响应时间不高于 300 ms。
- Spring Boot 进程空闲 RSS 内存目标不高于 768 MB。
- 服务重启后数据不丢失。
- 生产环境仅通过 HTTPS 对外提供 API。

### 2.3 非目标

以下能力不属于首版范围：

- 用户注册和普通访客登录。
- 评论区、论坛和即时聊天。
- AI 能力。
- 在线支付。
- 文件和图片上传。
- 博客全文迁移到数据库。
- 将纯前端开发者工具改成服务端处理。
- 完整的可视化管理后台。
- 微服务、Kubernetes、消息队列或分布式缓存。

## 3. 用户与使用场景

### 3.1 访客

访客需要：

- 查看最新的常用链接。
- 查看当前可用的服务和平台入口。
- 了解站长最近正在做什么。
- 在后端暂时不可用时仍能正常浏览网站。

### 3.2 站长

站长需要：

- 在不修改 Vue 页面结构的情况下维护动态内容。
- 确认后端当前是否健康。
- 安全地升级或回滚后端。
- 查看必要的错误日志，但不保存访客提交的敏感内容。

首版暂不提供站内管理界面。数据通过数据库迁移或受控维护脚本更新；第二阶段再提供管理员登录和内容管理。

## 4. 整体架构

```text
访客浏览器
├── 页面、文章、静态资源
│   └── GitHub Pages：bugg921.github.io
│
└── HTTPS API 请求
    └── Nginx / Caddy
        └── Spring Boot：127.0.0.1:8080
            └── MySQL 8.4 LTS
```

### 4.1 仓库规划

建议使用两个独立仓库：

```text
BUGg921/BUGg921.github.io   Vue 3 前端
BUGg921/bugg-site-api      Spring Boot 后端
```

两个项目独立测试和部署，避免后端变更触发 GitHub Pages 构建，也避免前端静态发布依赖服务器状态。

### 4.2 技术基线

| 类别 | 技术选择 |
| --- | --- |
| Java | Java 17 |
| Maven 坐标 | `com.bugg:bugg-site-api` |
| 后端框架 | Spring Boot 4.1.x |
| 构建工具 | Maven Wrapper |
| Web | Spring Web MVC |
| 参数校验 | Jakarta Validation |
| 数据访问 | Spring Data JPA |
| 数据库 | MySQL 8.4 LTS |
| 数据库迁移 | Flyway |
| 健康检查 | Spring Boot Actuator |
| API 文档 | OpenAPI，第二阶段启用 |
| 测试 | JUnit 5、MockMvc、Testcontainers |
| 生产进程 | systemd |
| 反向代理 | Nginx 或 Caddy |

实现时应固定 Spring Boot 的补丁版本，并通过 Dependabot 或定期维护升级，不能使用浮动版本。

## 5. 功能范围

### 5.1 P0：首版必须完成

#### FR-01 健康检查

- 提供仅包含必要信息的健康检查接口。
- 能检测应用和数据库连接状态。
- 公网不得暴露环境变量、数据库地址、依赖版本或完整异常堆栈。
- Nginx、部署脚本和监控均使用该接口判断发布是否成功。

#### FR-02 常用链接查询

- 返回启用状态的链接分类和链接。
- 支持按分类筛选。
- 按后台配置的顺序返回。
- 不返回草稿或已停用链接。
- 所有外部地址必须是 `https://`。

#### FR-03 服务入口查询

- 返回公开服务的名称、简介、平台、状态和目标地址。
- 支持 `available`、`paused` 和 `draft` 三种状态。
- 默认不返回 `draft`。
- `paused` 服务可以展示，但必须明确标记“暂停接单”且不能误导访客立即购买。

#### FR-04 Now 内容查询

- 返回当前关注事项。
- 每项包含标题、描述、状态、开始日期和排序。
- 支持同时展示多项内容。
- 不返回已归档内容。

#### FR-05 前端 API 接入

- 前端通过统一的 API 客户端访问后端。
- 前后端同源部署时默认使用 `/api/v1`；跨域部署时通过 `VITE_API_BASE_URL` 注入，不写死在组件中。
- 请求超时时间为 3 秒。
- API 请求失败、超时或返回非法数据时，自动使用现有本地配置。
- 后端异常不得影响 JSON、时间戳和编解码工具。
- 不因 API 暂时不可用显示全屏错误页。

#### FR-06 初始数据迁移

- 将当前 `src/config/links.ts` 中的公开链接迁移到数据库。
- 将当前 `src/config/services.ts` 中的公开服务迁移到数据库。
- 将当前 `src/config/about.ts` 中的 Now 内容迁移到数据库。
- 数据迁移必须可重复验证，不能产生重复记录。
- 现有前端配置继续保留，作为降级数据源。

#### FR-07 可运维部署

- Spring Boot 仅监听 `127.0.0.1:8080`。
- 公网只暴露 80 和 443，80 自动跳转到 443。
- 使用 systemd 管理启动、停止、重启和开机自启。
- 部署完成后自动执行健康检查。
- 健康检查失败时恢复到上一版本 JAR。
- 日志必须轮转，不能无限占用磁盘。

### 5.2 P1：第二阶段

- 管理员登录。
- 链接、服务和 Now 内容的新增、编辑、排序、下架与归档。
- 简单管理页面。
- 联系表单。
- 验证码、频率限制和垃圾信息防护。
- 数据修改审计记录。
- OpenAPI 文档的受控访问。
- 博客浏览量和点赞。

### 5.3 P2：后续候选

- 图片与文件管理。
- 服务预约状态。
- 邮件或微信通知。
- 短链接和跳转统计。
- 站点状态页。
- 评论能力。

## 6. API 设计

### 6.1 通用约定

- API 前缀：`/api/v1`
- 数据格式：JSON
- 字符编码：UTF-8
- 时间格式：ISO 8601
- 正常响应使用标准 HTTP 状态码。
- 错误响应使用 `application/problem+json`。
- 列表响应中的顺序必须稳定。
- 不在 URL、日志或错误响应中返回凭据。

### 6.2 接口清单

| 方法 | 路径 | 用途 | 是否公开 |
| --- | --- | --- | --- |
| GET | `/api/v1/health` | 简化健康检查 | 是 |
| GET | `/api/v1/links` | 查询公开链接 | 是 |
| GET | `/api/v1/services` | 查询服务入口 | 是 |
| GET | `/api/v1/now` | 查询当前事项 | 是 |

### 6.3 `GET /api/v1/health`

响应示例：

```json
{
  "status": "UP",
  "time": "2026-07-23T12:00:00Z"
}
```

### 6.4 `GET /api/v1/links`

查询参数：

| 参数 | 必填 | 说明 |
| --- | --- | --- |
| `category` | 否 | 分类代码，例如 `mine`、`learning`、`daily` |

响应示例：

```json
{
  "data": [
    {
      "code": "mine",
      "name": "我的站点",
      "links": [
        {
          "id": 1,
          "name": "GitHub",
          "description": "公开代码与项目记录",
          "url": "https://github.com/BUGg921",
          "icon": "github",
          "tags": ["代码", "项目"]
        }
      ]
    }
  ],
  "updatedAt": "2026-07-23T12:00:00Z"
}
```

### 6.5 `GET /api/v1/services`

响应示例：

```json
{
  "data": [
    {
      "id": 1,
      "slug": "xianyu-ebook-search",
      "name": "冷门电子书代查代下",
      "summary": "先咨询，确认可查找后再下单。",
      "platform": "xianyu",
      "status": "available",
      "url": "https://m.tb.cn/"
    }
  ],
  "updatedAt": "2026-07-23T12:00:00Z"
}
```

### 6.6 `GET /api/v1/now`

响应示例：

```json
{
  "data": [
    {
      "id": 1,
      "title": "完善数字空间",
      "description": "持续整理首页、工具、链接、服务、文章和项目。",
      "status": "active",
      "startedOn": "2026-07-01"
    }
  ],
  "updatedAt": "2026-07-23T12:00:00Z"
}
```

### 6.7 错误响应

错误响应示例：

```json
{
  "type": "https://api.example.com/problems/invalid-parameter",
  "title": "Invalid request parameter",
  "status": 400,
  "detail": "Unknown link category: other",
  "instance": "/api/v1/links",
  "requestId": "01J..."
}
```

生产环境不得在错误响应中返回 Java 类名、SQL、服务器路径和堆栈信息。

## 7. 数据模型

### 7.1 `link_category`

| 字段 | 类型 | 约束 |
| --- | --- | --- |
| `id` | bigint | 主键 |
| `code` | varchar(50) | 唯一、非空 |
| `name` | varchar(100) | 非空 |
| `sort_order` | integer | 非空、默认 0 |
| `enabled` | boolean | 非空、默认 true |
| `created_at` | timestamptz | 非空 |
| `updated_at` | timestamptz | 非空 |

### 7.2 `link_item`

| 字段 | 类型 | 约束 |
| --- | --- | --- |
| `id` | bigint | 主键 |
| `category_id` | bigint | 外键、非空 |
| `name` | varchar(100) | 非空 |
| `description` | varchar(500) | 非空 |
| `url` | varchar(2048) | 非空 |
| `icon` | varchar(100) | 可空 |
| `tags` | json | 非空 |
| `sort_order` | integer | 非空、默认 0 |
| `enabled` | boolean | 非空、默认 true |
| `created_at` | timestamptz | 非空 |
| `updated_at` | timestamptz | 非空 |

### 7.3 `service_item`

| 字段 | 类型 | 约束 |
| --- | --- | --- |
| `id` | bigint | 主键 |
| `slug` | varchar(100) | 唯一、非空 |
| `name` | varchar(150) | 非空 |
| `summary` | varchar(1000) | 非空 |
| `platform` | varchar(50) | 非空 |
| `status` | varchar(20) | `available`、`paused`、`draft` |
| `url` | varchar(2048) | 非空 |
| `sort_order` | integer | 非空、默认 0 |
| `created_at` | timestamptz | 非空 |
| `updated_at` | timestamptz | 非空 |

### 7.4 `now_item`

| 字段 | 类型 | 约束 |
| --- | --- | --- |
| `id` | bigint | 主键 |
| `title` | varchar(150) | 非空 |
| `description` | varchar(1000) | 非空 |
| `status` | varchar(20) | `active`、`paused`、`archived` |
| `started_on` | date | 可空 |
| `sort_order` | integer | 非空、默认 0 |
| `created_at` | timestamptz | 非空 |
| `updated_at` | timestamptz | 非空 |

## 8. 安全与隐私

### 8.1 网络安全

- API 必须使用 HTTPS。
- Spring Boot 端口不直接暴露到公网。
- CORS 首版只允许：
  - `https://bugg921.github.io`
  - 本地开发地址，例如 `http://localhost:1212`
- 不使用 `*` 作为生产环境 CORS 来源。
- 数据库端口不得对公网开放。

### 8.2 密钥管理

- 数据库密码和其他密钥只通过环境变量或服务器密钥文件提供。
- `.env`、生产配置和私钥不得提交到 Git。
- 仓库只提供 `.env.example`，其中不得包含真实值。

### 8.3 数据与日志

- 首版 API 不收集访客账号、设备指纹和工具输入内容。
- 访问日志不得记录完整查询中的敏感参数。
- 生产日志默认保留 7 天，或总量达到 200 MB 时轮转。
- Actuator 公网只开放健康状态，不开放环境和 Bean 信息。

## 9. 性能与资源要求

### 9.1 服务器基线

```text
CPU：2 核
内存：2 GB
系统：主流 Linux LTS
```

### 9.2 JVM 建议

首版建议从以下参数开始，并根据真实监控调整：

```text
-Xms128m
-Xmx512m
-XX:+UseG1GC
```

### 9.3 性能目标

- 公共查询接口正常负载下 P95 不高于 300 ms。
- 单次列表响应建议不超过 100 KB。
- 数据库连接池最大连接数首版不超过 10。
- 应用冷启动目标不超过 30 秒。
- 对公开只读接口设置 60 秒缓存策略。
- 不引入 Redis。

## 10. 可用性与降级

### 10.1 前端降级

API 请求失败时：

1. 记录一次不含敏感内容的前端错误。
2. 使用现有 TypeScript 配置中的本地内容。
3. 页面保持可操作。
4. 不反复弹出错误提示打扰访客。

### 10.2 后端恢复

- systemd 在异常退出时自动重启。
- 连续重启失败时停止重试并保留日志。
- 发布脚本在健康检查失败时恢复上一版本。
- 数据库每日备份一次，至少保留最近 7 份。
- 每月执行一次备份恢复演练。

## 11. 环境与部署

### 11.1 本地开发

```text
Vue：       http://localhost:1212
Spring：    http://localhost:8080
MySQL：     localhost:3306
```

本地开发允许通过 Docker 仅启动 MySQL，但生产环境不要求将所有服务容器化。

### 11.2 生产环境

```text
前端：https://bugg921.github.io
后端：https://<待确定的 API 域名>
```

生产服务器目录建议：

```text
/opt/bugg921-api/
├── releases/
│   ├── <version>/app.jar
│   └── ...
├── current -> releases/<version>
└── config/
```

### 11.3 发布流程

1. Pull Request 执行单元测试、集成测试和 Maven 打包。
2. 合并后生成带版本号的可执行 JAR。
3. 手动触发生产部署。
4. 上传新 JAR，不在服务器上执行 Maven 或前端构建。
5. 切换 `current` 软链接并重启 systemd 服务。
6. 调用健康检查。
7. 成功则完成发布；失败则切换回上一版本并重启。

## 12. 测试计划

### 12.1 单元测试

- 分类筛选。
- 状态过滤。
- 排序规则。
- URL 和字段校验。
- 空数据处理。
- DTO 映射。

### 12.2 集成测试

- 在空数据库上执行全部 Flyway 迁移。
- 使用 MySQL Testcontainers 验证查询。
- 验证 API 响应结构和状态码。
- 验证不存在的分类返回 400。
- 验证数据库不可用时健康检查返回非健康状态。
- 验证生产配置不会暴露敏感 Actuator 端点。

### 12.3 前端契约测试

- API 正常返回时使用远程数据。
- API 超时后使用本地数据。
- API 返回缺失字段时使用本地数据。
- API 返回空数组时正确展示空状态。
- API 不可用时三个纯前端工具保持可用。

### 12.4 生产冒烟测试

- HTTPS 证书有效。
- `/api/v1/health` 返回 `UP`。
- 三个内容接口均返回合法 JSON。
- GitHub Pages 可以跨域请求 API。
- Spring Boot 端口不能通过公网 IP 直接访问。
- 重启服务器后 API 自动恢复。

## 13. 验收标准

首版满足以下全部条件才能发布：

- [x] 后端使用 Java 17 和固定版本的 Spring Boot 构建。
- [ ] Maven Wrapper 可在干净环境完成测试和打包。
- [ ] Flyway 可以在空 MySQL 数据库中创建全部表。
- [ ] 初始数据与现有前端公开内容一致。
- [ ] 四个 P0 接口达到约定的响应格式。
- [ ] API 仅通过 HTTPS 对外访问。
- [ ] CORS 仅允许生产站点和本地开发地址。
- [ ] 前端成功接入 API。
- [ ] 后端关闭后，前端自动使用本地配置。
- [ ] 工具输入不会发送到后端。
- [ ] systemd 开机自启和异常重启有效。
- [ ] 发布失败可以恢复上一版本。
- [ ] 数据库完成自动备份并验证至少一次恢复。
- [ ] 2 核 2G 服务器正常运行时无持续内存交换或 OOM。

## 14. 里程碑

### M1：后端工程基线

- 创建独立仓库。
- 初始化 Java 17、Spring Boot、Maven Wrapper。
- 完成健康检查、统一错误响应和测试框架。

### M2：内容 API

- 建立 MySQL 和 Flyway。
- 实现链接、服务和 Now 查询接口。
- 导入初始数据。

### M3：前端接入与降级

- 建立统一 API 客户端。
- 接入三个内容接口。
- 完成超时、校验和本地回退。

### M4：生产部署

- 配置 API 域名和 HTTPS。
- 配置 systemd、反向代理、日志轮转和备份。
- 完成发布、健康检查和回滚演练。

### M5：第二阶段评审

- 根据实际使用情况决定是否建设管理员后台、联系表单和浏览统计。

## 15. 风险与应对

| 风险 | 影响 | 应对 |
| --- | --- | --- |
| 2 GB 内存不足 | SSH 卡顿或进程被系统终止 | 限制 JVM 堆、减小连接池、日志轮转、监控内存，不在服务器构建项目 |
| 后端宕机 | 动态内容无法读取 | 前端保留并自动使用静态配置 |
| 跨域配置错误 | GitHub Pages 无法请求 API | 使用明确的 CORS 白名单并加入生产冒烟测试 |
| 没有 API 域名 | 无法稳定配置 HTTPS | 上线前购买域名或选择自带 HTTPS 域名的托管平台 |
| 数据误删 | 内容丢失 | Flyway 管理结构、每日备份、恢复演练 |
| 写接口遭遇垃圾请求 | 数据污染和资源消耗 | 首版不开放公共写接口；第二阶段加入验证码和频率限制 |
| 管理后台范围膨胀 | 延迟首版上线 | 首版只提供只读 API，管理能力单独评审 |

## 16. 待确认事项

以下事项不阻塞本地开发，但必须在生产部署前确定：

1. 后端仓库命名为 `bugg-site-api`。
2. API 使用哪个域名。
3. 生产服务器的 Linux 发行版和 Java 安装方式。
4. MySQL 与 Spring Boot 是否同机部署。
5. 首版内容是否允许通过受控 SQL 脚本维护。
6. 第二阶段管理员登录采用独立管理页还是后端自带管理界面。

## 17. 参考资料

- [GitHub Pages：静态站点托管说明](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- [Spring Boot：系统要求](https://docs.spring.io/spring-boot/system-requirements.html)
- [Spring Boot：部署方式](https://docs.spring.io/spring-boot/how-to/deployment/)
- [Spring Boot：作为 systemd 服务运行](https://docs.spring.io/spring-boot/how-to/deployment/installing.html)
- [MySQL 8.4：LTS 版本说明](https://dev.mysql.com/doc/refman/8.4/en/mysql-releases.html)
