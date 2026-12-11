# 翻译数据持久化

## 两套词典的保存位置

两套词典都保存在 H5 运行时使用的翻译目录下。设置 `H5_TRANSLATIONS_DIR` 时，使用该变量指定的目录。
未设置时，开发环境使用 `apps/web-h5/translations`，仓库的 PM2 启动脚本使用跨版本共享的
`apps/web-h5/data/translations`。

| 数据                           | 翻译目录内的位置                                             |
| ------------------------------ | ------------------------------------------------------------ |
| 动态词典                       | `dynamic.json`                                               |
| `next-intl` 页面词条的人工覆盖 | `locales/<语言>/index.json`，例如 `locales/en-us/index.json` |
| 动态翻译的待审核原文           | `pending.json`                                               |

`next-intl` 的默认词条来自构建自带的 `apps/web-h5/locales/<语言>/index.json`。运行时人工译文优先，其余词条使用默认值。
覆盖文件只需保存改过的词条，保存后完整刷新页面即可读取。`GET /api/locale/dictionary` 返回合并后的词典，
管理员也可以通过该接口的 `POST` 按语言提交修改。

管理后台「国际化维护」通过 `/api/admin/translation-dictionary` 按原文、译文或词条键搜索两套词典。
同文案的命中会按所属词典和键列出，保存时只提交所选词条中修改过的语言。

## 线上重新编译与重启

- **线上已设置 `H5_TRANSLATIONS_DIR`**。保留它指向的整个目录，并让各版本的 PM2 进程继续使用同一个绝对路径。
  目录应位于发布目录之外，且对 H5 运行用户可写。备份时一起保留 `dynamic.json`、`pending.json` 和 `locales/`。
- **未设置 `H5_TRANSLATIONS_DIR`，使用仓库的 PM2 启动脚本**。保留 `apps/web-h5/data/translations`。
  启动脚本会让各个构建版本的 `translations/` 指向这个共享目录，构建自带的词典只补齐缺失文件。如果部署会替换
  整个工作区，先把该目录移到发布目录之外，再为 `go-tech-next` 配置 `H5_TRANSLATIONS_DIR` 指向它。

如果旧版本把人工译文写在 `.next/standalone` 等构建目录里，在首次重新编译前把那份实际生效的词典备份并迁到固定目录。
以前只写入 SQLite 的修改需要先导出到对应的 JSON 文件。

确认目录后，从仓库根目录构建并重启。

```bash
pnpm build:h5
pm2 restart ecosystem.config.cjs --only go-tech-next --update-env
```

## Docker

`Dockerfile.h5` 将初始翻译文件复制到 `/app/data/translations` 并交给 `node` 用户管理。
`compose.h5.test.yaml` 将 `h5_translations` 命名卷挂载到该目录。首次创建卷时，Docker 会用镜像中的初始文件填充该卷。
之后后台改动和自动翻译结果保存在卷内，容器重建时仍会保留。不要把宿主机源码目录直接挂到运行时写入路径，
否则宿主机文件权限可能阻止非 root 的 `node` 用户原子替换词典文件。

## 撤回 SQLite 后的本地验证（2026-12-11）

1. 在临时工作区用 `pnpm --config.verify-deps-before-run=ignore --filter web-h5 build` 做第一次生产构建。
   使用隔离的 PM2 运行当前 standalone 启动脚本，测试服务仅监听本机。分别验证设置了 `H5_TRANSLATIONS_DIR`
   的临时固定目录和未设置变量时的 `apps/web-h5/data/translations`。
2. 用同一句 `Welcome back` 作为找回密码页的动态译文和登录页的默认译文。调用后台使用的
   `GET /api/admin/translation-dictionary` 搜索，在两种目录配置下都返回了独立的 `dynamic` 和 `next-intl` 记录。
3. 通过同一接口的 `POST` 分别修改两个结果的英文。检查 `dynamic.json` 和 `locales/en-us/index.json` 已落盘，
   并读取 `/en-us/account/forget-password` 和 `/en-us/account/login` 的实际页面标题。两个页面都即时显示各自的新译文。
4. 只重启 PM2，两种目录配置下的译文都保留。然后在临时工作区改动随构建发布的默认词典，执行第二次生产构建，
   确认 `BUILD_ID` 变化后再次重启 PM2。重新搜索和读取页面，两个手工译文仍然生效，第二次构建新增的默认词条也能读取。

后台页面 1 项、H5 词典接口 5 项和 standalone 启动脚本 1 项测试也通过。
