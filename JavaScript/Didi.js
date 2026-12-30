let obj = JSON.parse($response.body);
if (obj.data && obj.data.order_cards && obj.data.order_cards.widget_card) {
    delete obj.data.order_cards.widget_card;
}
$done({body: JSON.stringify(obj)});