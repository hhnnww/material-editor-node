# @material-editor/adobe-cep

同项目双扩展（**Photoshop 2026 + Illustrator 2026**）Adobe CEP 面板，基于 React 19 + MUI v9 + Vite 单文件打包 + 结构化 ES3 ExtendScript。

## 包含扩展

| 扩展 Bundle ID | 宿主 | 菜单名称 | 主要功能 | 远程调试端口 |
| :--- | :--- | :--- | :--- | :--- |
| `com.material-editor.cep.ps` | Photoshop (`PHXS`/`PHSP`) | 小夕素材助手 (PS) | 导出预览 PNG 并关闭（覆盖）、导出预览 PNG（保留/递增编号）、导出全部顶层可见图层 | `8088` |
| `com.material-editor.cep.ai` | Illustrator (`ILST`) | 小夕素材助手 (AI) | 选中对象创建画板（支持剪切蒙版）、导出全部画板 PNG（支持 EPS 自动转 AI） | `8089` |

## 常用命令（在 Monorepo 根目录执行）

```powershell
# 构建 PS + AI 两个 CEP 扩展产物（输出至 apps/adobe-cep/dist/ps 与 dist/ai）
pnpm build:cep

# 一键建立软链接到 %APPDATA%\Adobe\CEP\extensions 并开启 CSXS.11/12/13 PlayerDebugMode
pnpm link:cep

# 浏览器热更新预览 UI（自动启用 Mock 桥接层）
pnpm dev:cep:ps
pnpm dev:cep:ai
```

## 使用方式

1. 执行 `pnpm build:cep` 与 `pnpm link:cep`。
2. 重启 **Photoshop 2026** → 顶部菜单 `窗口 → 扩展(旧版) → 小夕素材助手 (PS)`。
3. 重启 **Illustrator 2026** → 顶部菜单 `窗口 → 扩展 → 小夕素材助手 (AI)`。
