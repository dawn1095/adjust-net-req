let body = $response.body;
body = body.替换(/"popTitle":".+?"/g, '"popTitle":""');
$done({body});
