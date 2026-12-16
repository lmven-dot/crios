// Время отсчитывается от начала загрузки страницы.
document.addEventListener('DOMContentLoaded', async () => {
    const loaded = new Promise(resolve => window.addEventListener('load', resolve));

    // В версиях с LESS ждём окончания компиляции стилей.
    if (window.less) {
        await less.pageLoadFinished;
    }

    // Оценка времени отображения, как в задании 5.
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    await frame();
    await frame();
    const display = performance.now();

    await loaded;
    const nav = performance.getEntriesByType('navigation')[0];
    const result = document.createElement('p');
    result.style.cssText = 'padding: 15px; color: black; font: 16px Arial';
    result.textContent = 'DOMContentLoaded: ' + nav.domContentLoadedEventStart.toFixed(2) +
        ' мс, load: ' + nav.loadEventStart.toFixed(2) +
        ' мс, отображение: ' + display.toFixed(2) + ' мс';
    document.body.append(result);
});
