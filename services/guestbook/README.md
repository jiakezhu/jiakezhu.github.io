# 网站留言 · 短信会话

访客可从蜘蛛侠临时推出的通知、主导航的「留言」（手机上在菜单内）或「我的故事」后的入口进入 /guestbook/。首页每次打开或刷新，开场结束并在前台浏览约 18 秒后弹出一次；滚动中会等停下来，不抢键盘焦点。关闭或约八秒后收回，悬停或聚焦时暂停。建议、提问、吐槽或随口聊天都用同一个输入框，不要求分类。访客不用注册或提供手机号；默认匿名，也可在发送区选择自定义并输入名字或昵称。留言最多 600 字。这是网站公开留言，不会发真实短信。服务确认收到之后，发送者会在当前页面看到「已收到 · 等待审核」，其他访客在审核通过前看不到。

/guestbook/manage/ 是站主收件箱，可从留言对话右上角的「站主审核」打开，仍用单独的审核口令访问。可选中单条留言回复，写作区显示原消息和昵称；「通过并回复」会把待审留言和回复一起公开。已公开留言可编辑站主回复；撤下会同时隐藏原留言及其回复。访客不能访问待审核记录或替站主回复。欢迎语是界面文案，不是访客投稿；没有连接服务时不会假装发送成功。

首页邀请是一条可点击的短信通知。留言页用单一会话与底部输入框，和网站共用基础字体与深浅色设置。

参考 [Apple 的逐条回复交互](https://support.apple.com/en-us/104974)、[GetStream 的短信气泡示例](https://github.com/GetStream/SwiftUIMessagesUIClone)，以及 [Sara Joy 的留言簿](https://sarajoy.dev/guestbook/) 提前说明审核的做法。[DreamCore 的气泡式留言簿](https://note.com/dreamcore/n/ne8d69be87ff6?hl=en) 是类似的公开例子。页面和功能独立实现，未复制第三方代码、素材或商标。

## 本地预览与检查

用 Node.js 22 或更高版本，在本目录安装开发依赖，设置一个仅供本机使用、至少 32 字符的 GUESTBOOK_PREVIEW_TOKEN，再运行 npm run preview。终端会打印首页、留言簿和审核页的本机地址。预览使用本地 D1 数据，不向正式服务提交。默认建独立临时数据库；如需在重启后继续同一套草稿，给 GUESTBOOK_PREVIEW_STORE 指定本机目录。

npm test 使用本地 D1，覆盖投稿去重、未审核不可读、回复权限、指定留言的原子审核与回复、编辑、成对撤下、分页、频率限制和重启保留。新迁移 0002_replies.sql 单独添加回复表，不改写旧留言。

## 发布前接入

1. 在站主的 Cloudflare 账号创建专用 D1 库，把 wrangler.example.toml 复制为不提交的 wrangler.toml，填入数据库 ID，保留 SITE_ORIGIN，并按 [D1 文档](https://developers.cloudflare.com/d1/get-started/) 应用 migrations。
2. 部署 jiake-guestbook Worker。它不直接公开域名，由同账号内的 jiake-notes-api Pages 项目通过 [Service binding](https://developers.cloudflare.com/pages/functions/bindings/#service-bindings) 转发 /notes 和 /review；在本目录的 pages 子目录部署。个人站仍由 GitHub Pages 托管。启用 RATE_FROM_PAGES 时保持 Worker 的直接公共入口关闭。
3. 分别以 Worker 私密变量设置 OWNER_TOKEN 和 RATE_KEY（随机生成、至少 32 字符，仅使用字母、数字和 -_）。不把口令放进前端、链接、命令输出或提交，两项均设置前不接收访客留言。
4. 从访客使用的网络验证 Pages 接入地址和 /notes；跨会话验证一条自检消息：待审不可见，站主通过并回复后两者一起出现，撤下后两者都消失。通过后才将 HTTPS 地址填到 assets/guestbook-service.json 的 api 字段。未配置时，网站不开放 Notes 和 Story 绿牌入口，本机预览不受影响。

公开接口只返回审核通过的昵称、文字和日期（以及分页用的编号），如有站主回复另含回复文本与时间。内容按纯文本显示，不收集手机号或邮箱。不保存原始 IP；仅对短期频率限制保留带密钥的按日标识，定时清除超过 24 小时的旧值。Worker 请求必须通过服务端口令校验才可读待审留言、通过、撤下或回复。口令识别的是持有者，不绑定姓名、昵称或 GitHub 账号；如果口令泄露，需要在 Worker 配置中轮换。配置的 api 留空表示网站尚未开放留言，即使后台已部署也是如此。
