// ============================================================
// 百度地图 广告/营销请求拦截脚本（Loon http-request 脚本）
// 文件名: Baidu_map_block_ads.js
//
// 拦截以下广告/营销接口（断连，客户端走"无广告"逻辑）：
//   1. qt=ads           —— 广告/推荐卡数据
//   2. crossmarketing 营销 container（yuanfang_card 远方卡片、
//      du_card_ugc_talos UGC卡片）
//   3. yongche(gomarketing) —— 用车营销弹窗/活动
//
// 注意：crossmarketing 同接口还承载「搜索/出行tab/语音配置」等
//       功能 container，本脚本只拦营销类，其余正常放行。
//
// 部署：
//   1. 放入 Loon 脚本目录（iCloud/Loon/Script/）
//   2. 插件 [Script] 段引用（见插件文件）
//   3. [MITM] hostname 必须包含 newclient.map.baidu.com 和 yongche.baidu.com
// ============================================================

let url = $request.url;

// 1) 广告接口 qt=ads
if (url.indexOf("qt=ads") !== -1) {
    $done();  // 断连
}

// 2) crossmarketing 营销卡片
else if (url.indexOf("crossmarketing") !== -1) {
    // 只拦营销 container，功能 container 放行
    let adContainers = [
        "yuanfang_card",      // 远方卡片（营销推荐）
        "du_card_ugc_talos"   // UGC 内容卡片（探店/笔记推荐）
    ];
    let isAd = adContainers.some(function (c) {
        return url.indexOf(c) !== -1;
    });
    if (isAd) {
        $done();  // 断连营销卡片
    } else {
        $done({}); // 搜索/出行tab/语音配置等放行
    }
}

// 3) 用车营销（gomarketing / operationgirdle）
else if (url.indexOf("yongche.baidu.com") !== -1 &&
         (url.indexOf("gomarketing") !== -1 || url.indexOf("operationgirdle") !== -1)) {
    $done();  // 断连用车营销
}

// 其他请求放行
else {
    $done({});
}
