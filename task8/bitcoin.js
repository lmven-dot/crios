const cells = document.querySelectorAll('td');
const info = document.getElementById('info');
const message = document.getElementById('status');
const button = document.getElementById('update');
let previous = null;

// Каждый раз запрашиваем данные заново, без кеша браузера.
async function getJSON(url, timeout = 6000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
        const response = await fetch(url, {cache: 'no-store', signal: controller.signal});
        if (!response.ok) throw new Error(response.status);
        return await response.json();
    } finally {
        clearTimeout(timer);
    }
}

async function getBitcoin() {
    const time = Date.now();
    const sources = [
        ['luky3.jinr.ru', 'https://luky3.jinr.ru/bitcoin.json?t=' + time],
        ['Blockchain.info', 'https://api.blockchain.info/stats?cors=true&t=' + time]
    ];

    for (const [name, url] of sources) {
        try {
            const data = await getJSON(url);
            const price = Number(data.market_price_usd);
            const volume = Number(data.trade_volume_btc);
            const cost = Number(data.trade_volume_usd);
            if (price > 0 && volume > 0 && cost > 0) {
                return {name, price, volume, cost, market: 'blockchain'};
            }
        } catch {
            // При ошибке переходим к следующему источнику.
        }
    }

    // Резерв на случай недоступности обоих адресов из задания.
    const data = await getJSON('https://api.kraken.com/0/public/Ticker?pair=XBTUSD&t=' + time, 15000);
    const ticker = data.result.XXBTZUSD;
    const price = Number(ticker.c[0]);
    const volume = Number(ticker.v[1]);
    const cost = volume * Number(ticker.p[1]); // Средневзвешенная цена за 24 часа
    if (!(price > 0 && volume > 0 && cost > 0)) throw new Error('Нет котировок');
    return {name: 'Kraken (резерв, торги на бирже за 24 ч)', price, volume, cost, market: 'kraken'};
}

function format(value) {
    return value.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}

async function update() {
    if (button.disabled) return;
    button.disabled = true;
    message.textContent = 'Загрузка данных…';
    try {
        const [btc, rates] = await Promise.all([
            getBitcoin(),
            getJSON('https://www.cbr-xml-daily.ru/daily_json.js', 20000)
        ]);
        const usd = rates.Valute.USD;
        const rate = usd.Value / usd.Nominal;
        if (!Number.isFinite(rate) || rate <= 0) throw new Error('Нет курса доллара');

        const cost = Math.round(btc.cost * rate * 100) / 100;
        cells[0].textContent = format(btc.price * rate);
        cells[1].textContent = format(btc.volume);
        cells[2].textContent = format(cost);

        // Сравниваем стоимость сделок только для одного и того же рынка.
        cells[3].textContent = '—';
        if (previous && previous.market === btc.market) {
            const change = cost - previous.cost;
            cells[3].textContent = (change > 0 ? '+' : '') + format(change);
        }
        previous = {cost, market: btc.market};

        info.textContent = 'Источник — ' + btc.name + '. Курс ЦБ — ' + rate +
            ' ₽ за доллар. Обновлено в ' + new Date().toLocaleTimeString('ru-RU') + '.';
        message.textContent = '';
    } catch {
        message.textContent = 'Не удалось обновить данные. Следующая попытка через минуту.';
    } finally {
        button.disabled = false;
    }
}

button.onclick = update;
update();
setInterval(update, 60000);
