# PDF Diff 测试仓库

用同一路径下的两个 Git 版本，在 VS Code 里检查 PDF 双栏滚动与缩放。每组样本的对应页、暂停页和操作步骤见 [TESTING.md](TESTING.md)。

## 快速开始

需要 Git、Node.js 18 或以上版本、Yarn Classic 1.x 和待测的 VS Code PDF 预览扩展。脚本只使用 Node.js 内置模块，无需安装项目依赖。首次提交前请配置好 Git 用户名和邮箱。

在仓库根目录运行

```sh
yarn create:test
```

在 VS Code 的「源代码管理 → 更改」里点击 `tests/01-basic/M02.pdf`。左侧是已提交的旧版，右侧是工作区新版。滚动到右侧第 4 页并继续小幅滚动，左侧应暂停。进入右侧第 5 页后，左侧应恢复到第 3 页。

**请只在 `sources/` 维护样本。清理和生成都会清空整个 `tests/` 目录，包括手工添加的文件和本地修改。**

## 目录与命令

| 路径 | 用途 |
|---|---|
| `sources/before/` | 原始 PDF，作为 Git Diff 左侧 |
| `sources/after/` | 修改后的 PDF，作为 Git Diff 右侧 |
| `tests/` | 可重新生成的对比目录，保留和两套源文件相同的子目录 |
| `scripts/fixtures.mjs` | 检查配对、清理、复制和提交基线 |

| 推荐命令 | 兼容命令 | 效果 |
|---|---|---|
| `yarn clean:test` | `yarn clean test`、`yarn cleam test` | 清空并保留 `tests/`，不暂存、不提交 |
| `yarn create:test` | `yarn run create test` | 生成旧版基线，再覆盖新版，保留未暂存的差异 |

请注意冒号。Yarn Classic 内置的 `yarn create test` 可能尝试全局安装并运行 `create-test`。本仓库使用上表中的本地脚本。

## 生成时 Git 会发生什么

1. 先递归检查两套源文件的 PDF 相对路径是否一一对应。若缺少配对、没有样本或遇到源文件符号链接，脚本在清空前停止。
2. 清空 `tests/`，从 `sources/before/` 复制全部 PDF。
3. 仅暂存 `tests/` 中的增删改。旧版与 HEAD 不同时自动提交一次，内容相同则跳过提交。其他目录的暂存状态不变。
4. 用 `sources/after/` 覆盖同名文件，不再暂存或提交。内容完全相同的两份 PDF 不会出现在「更改」中。

单独执行清理后，Git 会显示已跟踪的测试文件被删除，这是正常现象。重新运行 `yarn create:test` 即可恢复对比。如果基线提交失败，请根据 Git 提示处理后重跑。脚本会在覆盖新版前停止。

## 添加、修改或删除用例

例如要新增 M23，将两份内容不同的文件放在以下位置，两个路径只有版本目录不同。

```text
sources/before/01-basic/M23.pdf
sources/after/01-basic/M23.pdf
```

1. 在 [TESTING.md](TESTING.md) 增加一行，链接指向 `tests/01-basic/M23.pdf`，注明两侧页码、暂停页和预期操作。
2. 单独提交两套源文件和手册。生成脚本不会替你提交这些文件。避免用 `git add .` 把生成的新版一起提交。
3. 运行 `yarn create:test`，在「源代码管理」中打开 M23 的差异。
4. 只更新新版时，替换 `sources/after/` 中的文件并重新生成即可。删除用例时，同时删除两套源文件和手册中的对应行，再重新生成。

可用 `git status --short` 检查结果。若源文件和手册都已提交，正常情况下只剩 `tests/` 下的未暂存修改。提交到仓库的 `tests/` 始终保留旧版，新克隆的工作区需要运行一次生成命令。
