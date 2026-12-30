// ============================================================
// 百度地图 导航结束页推荐卡关闭脚本（Loon http-response 脚本）
// 文件名: Baidu_map_disable_navi_rec.js
//
// 作用：修改导航初始化配置 naviinit 的响应，从配置层关闭
//       「导航结束页推荐卡」（就是那个灰色背景 + X 关闭按钮的浮窗）。
//
// 原理：灰色X浮窗是客户端本地 UI，拦截网络数据（qt=ads 断连）
//       只能去掉卡片内容，去不掉卡片框架。本脚本把 naviinit 里
//       控制推荐卡显示的开关全部关闭，让客户端根本不再渲染该卡片。
//
// 修改的字段：
//   can_show_recommend_switch      true  -> false   （推荐卡总开关）
//   open_recommend                 1     -> 0        （打开推荐）
//   finish_page_preload_setting    disabled:false -> true （结束页预加载）
//   attraction_recommend_config    清空              （景点推荐）
//   hotel_recommend_config         清空              （酒店推荐）
//
// 部署：
//   1. 放入 Loon 脚本目录（iCloud/Loon/Script/）
//   2. 插件 [Script] 段引用（http-response 匹配 /mop/naviinit）
//   3. [MITM] hostname 必须包含 appnavi.baidu.com
// ============================================================

let body = $response.body;

if (typeof body === "string" && body.length > 0) {
    // 关闭推荐卡总开关
    body = body.replace(/"can_show_recommend_switch":true/g, '"can_show_recommend_switch":false');
    // 关闭打开推荐
    body = body.replace(/"open_recommend":1/g, '"open_recommend":0');
    // 禁用结束页预加载
    body = body.replace(/"finish_page_preload_setting":\{"disabled":false/g,
                        '"finish_page_preload_setting":{"disabled":true');
    // 清空景点推荐配置
    body = body.replace(/"attraction_recommend_config":\{[^{}]*\}/g,
                        '"attraction_recommend_config":{}');
    // 清空酒店推荐配置
    body = body.replace(/"hotel_recommend_config":\{[^{}]*\}/g,
                        '"hotel_recommend_config":{}');
}

$done({ body: body });
