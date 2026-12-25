# adjust-net-req

iOS 网络工具（Loon / Surge / Stash / Egern / Quantumult X / Shadowrocket）的脚本、规则与插件/模块/覆写集合。

## 目录

| 目录 | 格式 | 说明 |
|---|---|---|
| `Loon/` | `.plugin`、`.lsr`、`.lpx` | Loon 插件/规则/面板 |
| `Surge/` | `.sgmodule` | Surge 模块 |
| `Stash/` | `.stoverride` | Stash 覆写（大部分由 Loon/Surge/Egern 转换） |
| `Egern/` | `.module`、`.egern.yaml`、`.yml` | Egern 模块/片段 |
| `QX/` | `.list`、`.conf` | Quantumult X 规则/重写 |
| `Shadowrocket/` | `.sgmodule` | Shadowrocket 模块 |
| `js/` | `.js` | 跨平台 JavaScript 脚本（被插件远程引用） |
| `icon/` | 图片 | 插件图标 |

## 使用

在对应客户端导入各目录下的插件/模块/覆写即可。`js/` 中的脚本通过 jsDelivr CDN 被远程引用：

```
https://cdn.jsdelivr.net/gh/dawn1095/adjust-net-req@main/js/<文件名>
```

改动 `js/` 并推送到 `main` 后 CDN 有缓存，需等待刷新或手动 purge 才能立即生效：

```
https://purge.jsdelivr.net/gh/dawn1095/adjust-net-req@main/js/<文件名>
```

## 说明

- 各应用单独维护自己的插件/模块，不写通用模块
- 文件名如果是字母开头，首字母大写
- 规则效果需在真机上验证，仓库内不提供自动化测试
