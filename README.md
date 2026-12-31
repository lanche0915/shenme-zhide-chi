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

首次构建会从模板生成已忽略的 `wrangler.json`。模板中的数据库 ID 为占位值。可通过本机环境变量 `PRIVATE_NAME` 指定额外的构建隐私检查词。

要在本地测试价格接口，在同一目录执行以下命令。

```sh
npm ci
npx wrangler d1 migrations apply local-prices --local
npx wrangler pages dev public --port 8845
```

在另一终端进入 `cf-publish/`，有 Chrome 时可运行 `node test.mjs`。浏览器测试会向本地测试库写入模拟报价。未提供私有菜单样本时，跳过照片识别和批量菜单复测。

## 发布边界

仓库仅保存源码和依赖版本。这里没有生产数据库配置、真实报价、照片、登录凭据或自动部署流程。推送 Git 提交不会更新线上站点。请把实际部署配置保存在仓库之外或本机已忽略的文件中。
