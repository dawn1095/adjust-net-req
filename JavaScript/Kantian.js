var body = JSON.parse($response.body);

if (body && body.msg) {
    body.msg.isVip = 1;
    body.msg.isLifeVip = null;
    body.msg.vipStart = "2025-09-13";
    body.msg.vipEnd = "2999-12-31";
}

$done({ body: JSON.stringify(body) });
