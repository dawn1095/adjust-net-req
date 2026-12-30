// 百度地图广告接口拦截脚本（Loon http-request 脚本）
// 用途：拦截「导航结束页推荐卡 / 远方卡片」等营销卡片数据下发，
//       让灰色 X 关闭浮窗不再显示。
//
// 【核心原理】
// 之前的 bug：用 $done({response:{status:200,body:""}}) 返回"200 空响应"，
// 客户端解析空数据后 fallback 显示空框架（灰底 + X 关闭按钮）。
// 正确做法：$done() 直接断连，客户端判定"请求失败"→ 走无广告逻辑，
// 卡片整体（含 X）不再渲染。
//
// 【拦截的两个接口】
// 1. qt=ads           —— POST /client/phpui2/?...&qt=ads&...       (导航结束页推荐卡)
// 2. yuanfang_card    —— POST /client/crossmarketing/?container=...yuanfang_card... (远方卡片)
//
// 部署：
//   1. 将此文件放入 Loon 脚本目录（iCloud/Loon/Script/）
//   2. 插件 [Script] 段引用（http-request 需同时匹配 phpui2 和 crossmarketing）
//   3. [MITM] hostname 必须包含 newclient.map.baidu.com

let url = $request.url;

if (url.indexOf("qt=ads") !== -1) {
    // 1) 导航结束页推荐卡广告接口：断连
    $done();
} else if (url.indexOf("crossmarketing") !== -1 && url.indexOf("yuanfang_card") !== -1) {
    // 2) 远方卡片（yuanfang_card）营销接口：断连
    $done();
} else {
    // 其他接口（phpui2 的地图核心、crossmarketing 的搜索/出行tab等）正常放行
    $done({});
}
