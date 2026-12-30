// 库迪咖啡 广告位接口响应清洗脚本（Surge / Loon / Stash 通用）
// 命中 capi.cotticoffee.com 的 /customer/position/* 广告位接口（开屏、首页 Banner、
// 弹窗、广告落地页内容均由此下发）。
//
// 两条协议分支（2026-12-24 抓包 1378_1798078646892.har；旧版结论来自 IPA 静态分析）：
// 1) 旧版明文 JSON：清空广告素材数组（bannerList 等），保留 code/message/data 包裹结构。
// 2) 新版（api-version: v6）加密响应：响应体仅 {"data":"<base64 密文>"}，客户端本地解密
//    后渲染，脚本无法按字段清洗。抓包结论：
//    - 不同广告位请求的“无广告位”响应返回完全相同的 128 字符密文，即加密后的通用空
//      结构（确定性加密，固定常量），回放给客户端可被正常解析为无广告位；
//    - 冷启动开屏广告位请求 /customer/position/list，请求体 data 密文以
//      "ZfMVxe10WJY45vylgxA6" 开头（同一位置多次请求前缀稳定），其它位置（首页/弹窗等）
//      前缀不同，据此只拦开屏、不影响首页布局。
//    故：开屏请求命中指纹时，响应替换为通用“无广告位”密文。
(function () {
  var EMPTY_CIPHER = "3pOfCwCFU0NqdmwawHEN3JEyTjhp/X6N86nS4LWKGk8YzM7v/USL9DWoeYcUksPdmFm4OvvwpVpPyT+i53xuCpdtm3t6HlGFF4Lu0bzBPaY0Lyk6YlYP3q3X11TYh22Z";
  var SPLASH_REQ_PREFIX = "ZfMVxe10WJY45vylgxA6";

  var resp = (typeof $response !== "undefined" && $response) ? $response : null;
  if (!resp || typeof resp.body !== "string" || resp.body.length === 0) {
    $done({});
    return;
  }
  var url = "";
  if (typeof $request !== "undefined" && $request && $request.url) {
    url = String($request.url);
  } else if (resp.url) {
    url = String(resp.url);
  }

  function getRequestBody() {
    if (typeof $request === "undefined" || !$request) return "";
    var b = $request.body;
    if (b == null) return "";
    if (typeof b === "string") return b;
    if (typeof b === "object") {
      try { return JSON.stringify(b); } catch (e) { return ""; }
    }
    return String(b);
  }

  function isEncryptedEnvelope(obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
    if (typeof obj.data !== "string" || obj.data.length < 64) return false;
    // 明文 data 若为 JSON 字符串（"{"/"[" 开头）不当作密文
    return !/^[\{\[]/.test(obj.data);
  }

  var endpoint = "";
  if (/\/customer\/position\/list(?:\?|$)/.test(url)) endpoint = "list";
  else if (/\/customer\/position\/adSortList(?:\?|$)/.test(url)) endpoint = "adSortList";
  else if (/\/customer\/position\/config\/list(?:\?|$)/.test(url)) endpoint = "configList";
  else if (/\/customer\/position\/landPage(?:\?|$)/.test(url)) endpoint = "landPage";
  if (!endpoint) {
    $done({});
    return;
  }

  var json;
  try {
    json = JSON.parse(resp.body);
  } catch (e) {
    $done({});
    return;
  }

  // 新版 v6 加密响应：只对冷启动开屏位置回放“无广告位”密文，其余加密响应原样放行
  if (isEncryptedEnvelope(json)) {
    if (endpoint === "list" && getRequestBody().indexOf(SPLASH_REQ_PREFIX) >= 0) {
      $done({ body: JSON.stringify({ data: EMPTY_CIPHER }) });
    } else {
      $done({});
    }
    return;
  }

  // 广告素材数组键（PositionInfoEntity.bannerList 等，见 IPA 静态分析证据）
  var AD_LIST_KEYS = [
    "bannerList", "adList", "ads", "adSortList",
    "popupList", "landPageList", "splashList", "advertList"
  ];

  function isBanner(o) {
    return !!o && typeof o === "object" && !Array.isArray(o) &&
      Object.prototype.hasOwnProperty.call(o, "adCode") &&
      (Object.prototype.hasOwnProperty.call(o, "advertTitle") ||
        Object.prototype.hasOwnProperty.call(o, "bannerimgUrl") ||
        Object.prototype.hasOwnProperty.call(o, "adSpaceCashTime") ||
        Object.prototype.hasOwnProperty.call(o, "backgroundClickJumpUrl"));
  }

  function scrub(node, ep) {
    if (Array.isArray(node)) {
      for (var i = 0; i < node.length; i++) node[i] = scrub(node[i], ep);
      if (node.length && node.every(isBanner)) return [];
      return node;
    }
    if (node && typeof node === "object") {
      for (var k in node) {
        if (!Object.prototype.hasOwnProperty.call(node, k)) continue;
        var v = node[k];
        if (AD_LIST_KEYS.indexOf(k) >= 0 && Array.isArray(v)) {
          node[k] = [];
          continue;
        }
        if (ep === "landPage" &&
          (k === "components" || k === "componentList") && Array.isArray(v)) {
          node[k] = [];
          continue;
        }
        node[k] = scrub(v, ep);
      }
    }
    return node;
  }

  scrub(json, endpoint);
  // 纯广告接口：data 直接为数组时整体置空
  if ((endpoint === "adSortList" || endpoint === "configList") &&
    json && typeof json === "object" && Array.isArray(json.data)) {
    json.data = [];
  }

  $done({ body: JSON.stringify(json) });
})();
