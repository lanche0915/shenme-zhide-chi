# 什么值得吃？

**两个人，100 元，菜单有三页。怎么点一桌？** 拍下菜单或粘贴文字，核对菜名、规格和价格，再设置人数、整桌预算与忌口。可以比较不同搭配，单独换掉一道菜，看总价怎么变。

[打开点菜工具](https://shenme-zhide-chi.pages.dev/) · [本地运行](#本地运行) · [使用与授权](#使用与授权) · [兰彻的项目集](https://github.com/lanche0915/projects-of-lanche)

![一桌家常菜](./dian-cai/dist/dinner.webp)

## 先试一次

1. 在首页点 **试试示例菜单**，无需准备照片。
2. 填入人数和整桌预算，选择 **用足预算** 或 **省钱优先**，点 **帮我配一桌**。
3. 想换菜就单独调整。使用真实菜单时，请先核对识别出的菜名、规格、单价，再向餐厅确认配料和费用。

菜单照片由浏览器在本机识别，点菜记录由你选择是否保存在当前浏览器。只有另外勾选并确认提交时，才会分享一条菜价，包含城市、餐厅、菜名、份量、价格和可选的再点意愿。拒绝分享或价格服务不可用时仍能点菜。

## 源码导览

| 想了解什么 | 从这里开始 |
| --- | --- |
| 图片如何变成可编辑的菜单 | [浏览器识别](./dian-cai/dist/reader.js) · [分栏识别](./dian-cai/dist/columns.js) |
| 如何控制预算、避免同一道菜选两个规格 | [配餐策略](./cf-publish/budget.js) · [基础算法](./dian-cai/dist/plan.js) |
| 用户同意后如何保存单项报价 | [分享界面](./cf-publish/contribute.js) · [价格接口](./cf-publish/functions/api/prices.js) · [D1 表结构](./cf-publish/migrations/0001_prices.sql) |
| 如何从基础前端生成 Pages 站点 | [构建脚本](./cf-publish/build.mjs) · [本地配置模板](./cf-publish/wrangler.base.json) |

## 本地运行

使用 Node.js 24，在全新克隆的仓库根目录执行。构建从 `dian-cai/dist/` 读取基础前端，合并 `cf-publish/` 中的功能，输出到 `cf-publish/public/`。修改源文件后请重新构建。

```sh
cd cf-publish
node build.mjs
node budget-test.mjs
npm ci
npx wrangler d1 migrations apply local-prices --local
npx wrangler pages dev public --ip 127.0.0.1 --port 8845
```

打开 [本地点菜页](http://127.0.0.1:8845/)。已安装 Chrome 时，可在第二个终端进入 `cf-publish/`，运行 `node test.mjs`，用模拟报价检查交互、同意流程和重复提交处理。全新克隆不含私人菜单，照片样本测试会自动跳过。

首次构建在缺少 `wrangler.json` 时使用本机的 `.local/wrangler.base.json` 或仓库里的占位模板。上述命令只初始化本地测试库。请勿提交本机配置、访问凭据、数据库、真实报价、菜单、照片或生成目录。

## 自行建站

公开的非商业站点可使用自己的 Cloudflare Pages 项目和 D1 数据库。将工作目录设为 `cf-publish/`，构建命令为 `node build.mjs`，输出目录为 `public/`。在自己的部署环境绑定名为 `DB` 的数据库，应用 [迁移文件](./cf-publish/migrations/0001_prices.sql)，保留同目录下的 `functions/`。模板的全零 ID 只供本地示例使用。请在部署时用自己的配置替换占位值，自行管理真实配置，并在上线前核对数据说明、页脚署名和源码链接。

## 使用与授权

个人、学校和企业内部可免费使用和修改。允许免费搭建非商业网站，包括原样部署。公开站点须在页脚注明原作者兰彻、原仓库、非官方身份，并链接所部署版本的完整源码与构建说明。改版还须说明改动，按相同条款公开对应源码。对外收费、广告变现和商业集成需事先取得书面授权。

[软件许可全文](./LICENSE) · [商业授权](./COMMERCIAL.md) · [原创文字、插画和标识](./ASSETS-LICENSE.md)

第三方组件保留原有许可，见 [OCR 模型声明](./dian-cai/dist/ocr/model-license.txt)、[ONNX Runtime 许可](./dian-cai/dist/ocr/ort-license.txt) 和 [Paddle 许可](./dian-cai/dist/ocr/paddle-license.txt)。这些组件、用户菜单、照片与报价均不纳入本项目的原创素材授权。
