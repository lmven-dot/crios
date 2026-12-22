const book = document.getElementById('book');
const current = document.getElementById('current');
const message = document.getElementById('status');
const copyButton = document.getElementById('copy');
const both = new URLSearchParams(location.search).get('both') === '1';
const key = 'gogol-' + (both ? 'both' : 'down');
const total = 9;
let loading = false;
let lastScroll = 0;
let active = 0;
history.scrollRestoration = 'manual';

// Сначала проверяем ссылку, затем закладку в этом браузере.
function startChapter() {
    let value = new URLSearchParams(location.hash.slice(1)).get('chapter');
    if (!value) {
        try { value = localStorage.getItem(key); } catch {}
    }
    const n = Number(value);
    return Number.isInteger(n) && n >= 1 && n <= total ? n : 1;
}

function remember(n) {
    if (active === n) return;
    active = n;
    current.textContent = 'Глава ' + n + ' из ' + total;
    history.replaceState(null, '', '#chapter=' + n);
    try { localStorage.setItem(key, n); } catch {}
}

async function loadChapter(n, above = false) {
    if (loading || n < 1 || n > total) return;
    loading = true;
    try {
        const response = await fetch('chapters/glava' + n + '.html');
        if (!response.ok) throw new Error(response.status);
        const text = await response.text();
        const section = document.createElement('section');
        section.dataset.number = n;
        section.innerHTML = '<b>Глава ' + n + '</b><div class="text">' + text + '</div>';
        message.hidden = true;

        if (above) {
            // Сохраняем положение текста на экране при вставке сверху.
            const first = book.firstElementChild;
            const oldTop = first.getBoundingClientRect().top;
            book.prepend(section);
            window.scrollBy(0, first.getBoundingClientRect().top - oldTop);
        } else {
            book.append(section);
        }

        if (!active) {
            remember(n);
            // Как в примере, оставляем один пиксель для прокрутки вверх.
            window.scrollTo(0, both && n > 1 ? 1 : 0);
        }
        lastScroll = window.scrollY;
    } catch {
        message.hidden = false;
        message.textContent = 'Не удалось загрузить главу ' + n + '. ';
        const retry = document.createElement('button');
        retry.textContent = 'Повторить';
        retry.onclick = () => loadChapter(n, above);
        message.append(retry);
        if (!above) book.after(message);
        else book.before(message);
    } finally {
        loading = false;
    }
}

function checkScroll() {
    if (!active) return;
    const y = window.scrollY;
    const direction = y - lastScroll;
    lastScroll = y;

    // Запоминаем главу в верхней части экрана, а не последнюю загруженную.
    let number = Number(book.firstElementChild.dataset.number);
    for (const section of book.children) {
        if (section.getBoundingClientRect().top <= window.innerHeight / 4) {
            number = Number(section.dataset.number);
        }
    }
    remember(number);

    if (direction > 0 && y + window.innerHeight >= document.documentElement.scrollHeight - 10) {
        loadChapter(Number(book.lastElementChild.dataset.number) + 1);
    }
    if (both && direction < 0 && y <= 1) {
        loadChapter(Number(book.firstElementChild.dataset.number) - 1, true);
    }
}

copyButton.onclick = async function () {
    try {
        await navigator.clipboard.writeText(location.href);
        copyButton.textContent = 'Скопировано';
        setTimeout(() => copyButton.textContent = 'Скопировать ссылку', 1500);
    } catch {
        window.prompt('Скопируйте ссылку на главу', location.href);
    }
};

document.getElementById('start').onclick = function () {
    if (active === 1) window.scrollTo(0, 0);
    else location.hash = 'chapter=1';
};

window.addEventListener('scroll', checkScroll);
window.addEventListener('hashchange', () => location.reload());
loadChapter(startChapter());
