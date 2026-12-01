# HarnessStudio 容器版

日常服务由 `/Users/xiaochen/Work/docker/compose-env/docker-compose.yml` 中的 `harnessstudio` 管理。双击本目录的「启动容器版.command」同时启动 Studio 和 Mac 客户端桥接服务；双击「停止容器版.command」只停止这两项。

在 compose-env 目录运行 `docker compose up -d --build harnessstudio` 启动工作台，`docker compose stop harnessstudio` 停止，`docker compose logs -f harnessstudio` 查日志。页面地址为 http://127.0.0.1:4272 。直接用 Compose 启动时，如需调用 Mac 上的 Codex 或 Qoder，另在本目录运行 `node mac-bridge.mjs`，或使用双击入口。

- 容器的 /studio/数据 挂载到 `/Users/xiaochen/Work/docker/docker-harnessstudio/data`。studio.sqlite 包含工作区与浏览器草稿，缓存/ 保存运行缓存与 Mac 桥接日志。
- 原有容器版数据库已从 `/Users/xiaochen/Desktop/HarnessStudio/数据/容器版` 一致性备份到新目录。旧副本保留，新工作区写入新目录。
- 知识库、Skill 和 MCP 分别从 `/Users/xiaochen/Work/docker/docker-harnessstudio/资源/` 的同名子目录挂载到容器 /studio/资源/ 下。该挂载入口是指向桌面项目「资源」目录的符号链接，两种运行方式共用同一份文件。项目代码构建上下文为 `/Users/xiaochen/Desktop/HarnessStudio/项目`。
- 本目录 compose.yaml 保留为独立部署样例。当前 Mac 的日常启停使用上述统一配置。
