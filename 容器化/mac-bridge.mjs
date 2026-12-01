// 使用本机用户的模板、登录态及桌面应用，仅接收本机容器工作台的两种工具请求。
process.env.HARNESS_DATA_DIR ??= '/Users/xiaochen/Work/docker/docker-harnessstudio/data';
process.env.HARNESS_MODE = 'mac-bridge';
process.env.HARNESS_PORT = '4273';
process.env.HARNESS_UI_ORIGIN = 'http://127.0.0.1:4272';
await import('../项目/server/serve.mjs');
