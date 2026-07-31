# BUGg921 本地内容管理台

## 它解决什么问题

管理台用于修改服务器 MySQL 中的三类内容：

- 常用链接
- 服务入口
- “关于我 / Now”当前事项

保存后，公开页面下一次请求 API 时就会读取新数据，不需要为了文字改动重新构建前端。

## 为什么只能在本地打开

网站目前使用 HTTP。为了不让登录密码和管理接口经过公网，生产 Nginx 会对
`/admin` 与 `/api/v1/admin/**` 返回 404。

本地管理时，SSH 把本机端口安全转发到服务器只监听回环地址的 Spring Boot：

```text
浏览器 http://localhost:1212/admin
  └── Vue 管理页面
      └── http://127.0.0.1:18080/api/v1/admin
          └── SSH 隧道
              └── 服务器 127.0.0.1:8080
                  └── Spring Boot → MyBatis → MySQL
```

## 启动

在前端项目目录执行：

```bash
pnpm admin
```

然后打开：

```text
http://localhost:1212/admin
```

脚本退出时 SSH 隧道会一并关闭。

## 登录与凭据

- 用户名默认是 `BUGg921`。
- 密码不会写进 Git 仓库。
- 登录成功后获得 2 小时有效的 JWT。
- JWT 只放在当前标签页的 `sessionStorage`。
- 首次创建账号使用的 `ADMIN_BOOTSTRAP_PASSWORD` 会在成功部署后从服务器环境移除，
  MySQL 只保留 BCrypt 哈希。

## 内容状态

### 链接

- `公开显示`关闭后，访客页面不会显示该链接。
- `外部链接`开启后，前端会在新标签页打开。
- 地址只能以 `https://` 或 `/` 开头。

### 服务

- `available`：公开且可以访问。
- `paused`：公开展示暂停状态。
- `draft`：仅管理台可见。

### Now

- `active`、`paused`：公开页面可见。
- `archived`：仅管理台可见。

## 安全边界

- 不把 `/admin` 加入公开导航。
- Spring Boot 只监听服务器 `127.0.0.1:8080`。
- Nginx 不代理管理 API。
- MySQL 不开放公网端口。
- JWT 不能代替 HTTPS；如果以后将管理台放到公网，必须先配置 HTTPS，并补充登录限流、
  CSRF/安全头和审计日志。
