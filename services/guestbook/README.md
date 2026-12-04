# 网站留言簿

访客可从顶栏站名旁（手机上在站名下方，不用打开菜单）或「我的故事」后的邀请进入 /guestbook/。访客不必注册；昵称选填，留言最多 600 字。收到的便签先保存在待审核列表，作者通过后才会出现在公开页。/guestbook/manage/ 用单独的审核口令访问；可通过、撤下或恢复，不会在前端暴露待审记录。不给访客显示假留言；没有服务连接时也不会假装提交成功。

参考 [Josh Pigford 的留言簿](https://joshpigford.com/guestbook) 的短表单，以及 [Sara Joy 的留言簿](https://sarajoy.dev/guestbook/) 提前解释审核的做法。页面样式、文案和功能在本站独立实现。

## 本地预览与检查

用 Node.js 22 或更高版本，在本目录安装开发依赖，设置一个仅供本机使用、至少 32 字符的 GUESTBOOK_PREVIEW_TOKEN，再运行 npm run preview。终端会打印首页、留言簿和审核页的本机地址。预览使用本地 D1 数据，不向正式服务提交。默认建独立临时数据库；如需在重启后继续同一套草稿，给 GUESTBOOK_PREVIEW_STORE 指定本机目录。

npm test 使用真实的本地 D1，覆盖投稿、去重、未审核不可读、审核授权、撤下、分页、频率限制和重启后仍有记录。

## 发布前接入

1. 以站主授权的 Cloudflare 账号建专用 D1 库，把 wrangler.example.toml 复制为本地 wrangler.toml，填入数据库 ID；保留正式 GitHub Pages 页面来源 SITE_ORIGIN。
2. 按 [Cloudflare D1 文档](https://developers.cloudflare.com/d1/get-started/) 应用 migrations 下的迁移。分别以 Workers 私密变量设置 OWNER_TOKEN 和 RATE_KEY（随机生成、至少 32 字符，仅使用字母、数字和 -_）。不把口令放进前端、链接、命令输出或提交。
3. 部署 Worker，将确认可用的 HTTPS 地址填到 assets/guestbook-service.json 的 api 字段。保留 GitHub Pages 原托管，不在首页加载留言服务脚本。
4. 用正式地址跨会话从头测试一张便签：未审不可见、通过可见、撤下不可见。确认后再交付公开入口。

公开接口只返回通过的昵称、文字和日期（以及分页用的编号）。留言按纯文本显示，不收集邮箱。不保存原始 IP；仅对短期频率限制保留带密钥的按日标识，定时清除超过 24 小时的旧值。Worker 和 D1 生产资源尚未从本项目创建；配置的 api 留空表示尚未开放。
