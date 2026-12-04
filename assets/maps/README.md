# 本地足迹地图

`countries.geojson` 来自 Natural Earth 的 1:110m 国家边界，保留几何与国家标识，移除不使用的属性。

- Source: https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson
- Public domain: https://www.naturalearthdata.com/about/terms-of-use/
- Retrieved: 2026-10-03

japan-50m.geojson 从 [Natural Earth 1:50m Admin 0](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson) 提取日本一项，坐标保留四位小数。在同一个本地数据包中替换日本的低精度轮廓，不新增地图服务请求。数据适用 [Natural Earth 公有领域条款](https://www.naturalearthdata.com/about/terms-of-use/)。

`china-provinces.geojson` 提取 Natural Earth 1:50m 数据中的中国省级边界，仅保留名称和几何，坐标保留三位小数（约 130 KB）。

- Source: https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_1_states_provinces.geojson
- Public domain: https://www.naturalearthdata.com/about/terms-of-use/
- Retrieved: 2026-10-03

`places.json` 保留原有城市与学习节点（包括此前确认的佛山、惠州、深圳、广州、东莞、圣米歇尔山）。台湾地区点细化为台北和新北，新增日本的东京与镰仓。仅记录已确认的城市，不添加旅行日期、顺序或未确认的景点。新点用近似市中心坐标；「新补足迹」可单独定位相邻的台北和新北，日本视图聚焦东京与镰仓。

`visited.json` 是 17 个国家标签和地区分类的来源；地点的 country 字段用于地图筛选，与卡片上的城市及地区文案独立。总览显示东亚和欧洲，欧洲按西欧、中欧、北欧、南欧分组。点地区或国家只筛选已记录的足迹，不代表旅行顺序。

- Coordinate sources: https://www.wikidata.org/wiki/Q34412 , https://www.wikidata.org/wiki/Q59173 , https://www.wikidata.org/wiki/Q15174 , https://www.wikidata.org/wiki/Q16572 , https://www.wikidata.org/wiki/Q59218 , https://www.wikidata.org/wiki/Q22502 , https://www.wikidata.org/wiki/Q20883

海浪纹理、山峰、帆船、建筑线稿是旅行主题装饰；圣米歇尔山修道院图标对应真实地图点。广东五个城市在概览缩放下合并为可点击的岭南标记，放大后显示各城市。地图展示地域概览、足迹与节点关系，保留本地 Leaflet 1.9.4 的拖动、缩放、城市定位和还原视野。

## 地点卡片与照片

`city-guide.json` 为全部 68 个地点提供中、英、法、西四种语言的名称、介绍、国家/地区背景和三个景观线索。求学节点和已有个人回忆继续保留，不推断旅行日期、顺序或未确认的城市。

每个地点都有本地 WebP 实景图；六张原有个人旅行照片继续使用，部分地点可在实景与个人照片之间切换。区域参考图通过图注说明具体景观。图片按当前选中的地点加载，可以放大查看原始比例。

参考图来自 Wikimedia Commons、Unsplash 与 Pexels，按各自的开放许可或图库许可使用。新增四城的图片均为地点参考图，并非本人旅行照片。作者、原始文件页、开放许可和转换说明记录在 `images/atlas/ATTRIBUTION.md`，卡片和放大图也保留来源入口。个人照片标为个人收藏，不声称摄影作者。运行 `node scripts/build-atlas.mjs` 会核对本地图片、四语文字与署名信息，再生成惰性加载的数据包。

默认卡片完整显示中、英、法、西四语的两至三句地点介绍和三个景观线索。卡片随正文自然增高，桌面地图随卡片伸展，窄屏改为上下排列；不再用三行截断正文。已有个人回忆仍保留在独立区域，完整照片、资料与故事入口可在阅读窗查看。
