// 支付宝 mPaaS CDP/UCDP 广告 RPC 拦截脚本（Surge / Loon / Stash 通用接口）
// 工作原理：支付宝移动网关（mobilegw.*.alipay.com/mgw.htm）RPC 请求中携带
// Operation-Type 字段；命中 alipay.cdp.* / alipay.cdps.* / alipay.ucdp.* 广告接口时，
// 在请求阶段直接返回空 JSON 响应，阻止广告数据下发。
(function () {
  var req = (typeof $request !== "undefined" && $request) ? $request : null;
  if (!req) {
    $done({});
    return;
  }

  var hay = String(req.url || "");
  if (req.headers && typeof req.headers === "object") {
    try {
      hay += "\n" + JSON.stringify(req.headers);
    } catch (e) {}
  }
  if (req.body) {
    hay += "\n" + (typeof req.body === "string" ? req.body : "");
  }

  // 兼容 form（Operation-Type=alipay.cdp.xxx）、JSON（"operationType":"alipay.cdp.xxx"）
  // 与 URL 编码（%22）形式。
  var adRpc = /(?:Operation[-_]?Type|operationType)["']?\s*[:=]\s*["']?(?:%22)?alipay\.(?:cdp|cdps|ucdp)\./i;

  if (adRpc.test(hay)) {
    $done({
      response: {
        status: 200,
        headers: { "Content-Type": "application/json" },
        body: "{}"
      }
    });
  } else {
    $done({});
  }
})();
