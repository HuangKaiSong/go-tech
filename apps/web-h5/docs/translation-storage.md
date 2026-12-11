# 翻译数据持久化

动态翻译词典 `dynamic.json` 和待审核文本 `pending.json` 由服务端写入。开发环境默认读写
`apps/web-h5/translations`；生产环境可用 `H5_TRANSLATIONS_DIR` 指定单独的可写目录。
PM2 启动脚本使用跨版本共享的 `apps/web-h5/data/translations` 作为默认目录，并用旧 standalone 目录和源码的词典补齐缺失文件。

`next-intl` 使用同一目录下的 `locales/<语言>/index.json` 保存覆盖词条，例如
`$H5_TRANSLATIONS_DIR/locales/en-us/index.json` 中的 `{"Account":{"loginTitle":"Welcome"}}`。
只需写入要覆盖的词条。页面会从构建自带的词典补齐其余内容，保存后完整刷新即可看到修改。
`GET /api/locale/dictionary` 返回合并后的词典。使用管理员凭证向该接口发送 `POST`，按语言提交要修改的词条。
已有的人工修改需在重新构建前从旧的生效词典迁出，只把改动的词条放进对应语言的覆盖文件。

管理后台「国际化维护」通过 `/api/admin/translation-dictionary` 按原文、译文或词条键搜索两套词典。
同文案的命中会按所属词典和键列出，保存时只提交所选词条中修改过的语言。

`Dockerfile.h5` 将初始翻译文件复制到 `/app/data/translations` 并交给 `node` 用户管理。
`compose.h5.test.yaml` 将 `h5_translations` 命名卷挂载到该目录。首次创建卷时，Docker 会用镜像中的初始文件填充；
之后后台改动和自动翻译结果保存在卷内，容器重建时仍会保留。不要把宿主机源码目录直接挂到运行时写入路径，
否则宿主机文件权限可能阻止非 root 的 `node` 用户原子替换词典文件。
