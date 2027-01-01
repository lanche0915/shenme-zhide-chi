# 什么值得吃？

[打开线上网站](https://shenme-zhide-chi.pages.dev/)

从菜单照片或文字中提取菜名和价格，按人数、预算、忌口和偏好搭配一桌菜。照片在浏览器内识别。用户单独确认分享后，价格接口才会收到该条报价。

## 目录

- `dian-cai/dist/` 是基础前端，包含浏览器端 OCR 模型、运行时及原许可文件。
- `cf-publish/` 包含预算算法、清单导入、分享界面、Pages Functions、D1 建表脚本及构建工具。修改源码后重新构建，避免直接编辑生成的 `public/`。

## 本地构建和验证

使用 Node.js 24。在仓库根目录执行以下命令即可生成静态文件并检查配餐逻辑，无需连接线上数据库。

```sh
cd cf-publish
node build.mjs
node budget-test.mjs
```

首次构建在缺少 `wrangler.json` 时从模板生成本地配置，优先读取本机的 `.local/wrangler.base.json`，仓库自带模板使用占位 ID。可通过本机环境变量 `PRIVATE_NAME` 指定额外的构建隐私检查词。

全新克隆使用仓库自带模板时，可以在同一目录执行以下命令测试价格接口。已配置自有数据库的开发环境请使用相应的本地库名。

```sh
npm ci
npx wrangler d1 migrations apply local-prices --local
npx wrangler pages dev public --port 8845
```

在另一终端进入 `cf-publish/`，有 Chrome 时可运行 `node test.mjs`。浏览器测试会向本地测试库写入模拟报价。未提供私有菜单样本时，跳过照片识别和批量菜单复测。

## 发布边界

仓库仅保存源码和依赖版本。这里没有生产数据库配置、真实报价、照片、登录凭据或自动部署流程。推送 Git 提交不会更新线上站点。请把实际部署配置保存在仓库之外或本机已忽略的文件中。

## 在原项目里同步 GitHub

在已经配置好的开发电脑上，`dian-cai/dist/` 与 `cf-publish/` 同属项目根目录下的一个 Git 仓库。直接在原位置修改代码。在 Codex 提交，或用 Git 选择要提交的文件后执行 `git commit`，本机的提交后钩子会把当前分支推送至私有仓库。保存文件或只暂存不会上传。

推送失败时，本地提交仍然保留。用 `git status -sb` 查看状态，恢复网络或处理分支冲突后执行 `git push -u origin HEAD`。本机钩子位于 `.git/hooks/`，重新克隆或换电脑后不会自动安装。

## 网站使用与源码授权

**[什么值得吃？](https://shenme-zhide-chi.pages.dev/) 可供个人、学校和企业内部免费使用。** 可以分享官网链接、学习公开部分、在合法取得的范围内修改自用。不得将本仓库、网站资源或数据库整套复制后另行分发、部署或出售。网站可访问不代表后端或私人数据已获得公开许可。

此仓库保持私有。已有仓库访问权限不等于取得对外发布权。商业集成、收费服务或其他经营用途须事先与[兰彻](https://github.com/lanche0915)另行签订授权。未来若单独发布可供非商业建站的前端，以该版本的明示许可为准。

[免费使用条款与商业授权](./LICENSE) · [OCR 模型声明](./dian-cai/dist/ocr/model-license.txt) · [ONNX Runtime 许可](./dian-cai/dist/ocr/ort-license.txt) · [Paddle 许可](./dian-cai/dist/ocr/paddle-license.txt)

第三方模型与运行库遵循各自的许可。发布时请保留相应声明，不要将真实菜单、订单、用户数据或生产配置作为示例公开。
