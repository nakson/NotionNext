# 像素漫游素材

## 目录约定

| 路径 | 用途 |
|------|------|
| `banners/` | 分类页顶栏横幅（站点资源，按 catalog id 命名） |
| `Top-Down_Retro_Interior/` | 室内 tileset（门、家具等原包） |
| `Top-Down_Character_Animations/` | 角色精灵（已接入） |

## 分类页 Banner

放在 `banners/`，命名 `banner-{catalogId}.ext`：

| 扩展名（按优先级尝试） | 说明 |
|------|------|
| `.png` → `.gif` → `.jpg` → `.jpeg` → `.webp` | 有哪个用哪个 |
| `banner-defaut.gif` | 以上都没有时回退（文件名拼写 defaut） |
| `pixel_door.png` | 走廊左出口门 |

例：`banner-recipe.jpg`、`banner-reading.png` 均可，无需改配置。

大厅底板可选：`lobby-hall.png`（320×180，放本目录根下）。

门区：`themes/custom/components/pixel-walk/config/lobbyMap.js`  
走廊：`themes/custom/components/pixel-walk/config/corridors.js`
