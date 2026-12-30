// 库迪咖啡 广告位接口响应清洗脚本（Egern）
// 命中 capi.cotticoffee.com 的 /customer/position/* 广告位接口，在响应阶段清空
// 广告素材数组（bannerList 等），保留业务包裹结构，客户端解析不会失败。
// 新版 v6 加密响应（仅 {"data":"<base64 密文>"}）无法按字段清洗：冷启动开屏位置
// 请求体 data 密文以 "ZfMVxe10WJY45vylgxA6" 开头，命中时回放抓包中观测到的
// “无广告位”通用密文（见 js/Cotti-adblock.js 头部抓包说明）。
const EMPTY_CIPHER = "3pOfCwCFU0NqdmwawHEN3JEyTjhp/X6N86nS4LWKGk8YzM7v/USL9DWoeYcUksPdmFm4OvvwpVpPyT+i53xuCpdtm3t6HlGFF4Lu0bzBPaY0Lyk6YlYP3q3X11TYh22Z";
const SPLASH_REQ_PREFIX = "ZfMVxe10WJY45vylgxA6";
const AD_LIST_KEYS = [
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
    for (let i = 0; i < node.length; i++) node[i] = scrub(node[i], ep);
    if (node.length && node.every(isBanner)) return [];
    return node;
  }
  if (node && typeof node === "object") {
    for (const k in node) {
      if (!Object.prototype.hasOwnProperty.call(node, k)) continue;
      const v = node[k];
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

function isEncryptedEnvelope(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
  if (typeof obj.data !== "string" || obj.data.length < 64) return false;
  return !/^[\{\[]/.test(obj.data);
}

export default async function (ctx) {
  const resp = ctx.response;
  if (!resp) return;
  const url = String((ctx.request && ctx.request.url) || "");

  let endpoint = "";
  if (/\/customer\/position\/list(?:\?|$)/.test(url)) endpoint = "list";
  else if (/\/customer\/position\/adSortList(?:\?|$)/.test(url)) endpoint = "adSortList";
  else if (/\/customer\/position\/config\/list(?:\?|$)/.test(url)) endpoint = "configList";
  else if (/\/customer\/position\/landPage(?:\?|$)/.test(url)) endpoint = "landPage";
  if (!endpoint) return;

  let json;
  try {
    json = await resp.json();
  } catch (e) {
    return;
  }
  if (json === null || json === undefined) return;

  if (isEncryptedEnvelope(json)) {
    let reqBody = "";
    try {
      const b = ctx.request && ctx.request.body;
      if (typeof b === "string") reqBody = b;
      else if (b && typeof b.toString === "function") reqBody = String(b);
    } catch (e) {}
    if (endpoint === "list" && reqBody.indexOf(SPLASH_REQ_PREFIX) >= 0) {
      return { body: { data: EMPTY_CIPHER } };
    }
    return;
  }

  scrub(json, endpoint);
  if ((endpoint === "adSortList" || endpoint === "configList") &&
    typeof json === "object" && Array.isArray(json.data)) {
    json.data = [];
  }
  return { body: json };
}
