const { chromium } = require('playwright');

function clickByText(page, text) {
  return page.evaluate((text) => {
    const els = Array.from(document.querySelectorAll('button, a'));
    const visible = els.filter(e => e.textContent.trim() === text).find(e => e.getBoundingClientRect().width > 0);
    if (visible) { visible.click(); return true; }
    return false;
  }, text);
}
function clickByTextIncludes(page, text) {
  return page.evaluate((text) => {
    const els = Array.from(document.querySelectorAll('button, a'));
    const visible = els.filter(e => e.textContent.includes(text)).sort((a,b)=>a.textContent.length-b.textContent.length)
      .find(e => e.getBoundingClientRect().width > 0);
    if (visible) { visible.click(); return true; }
    return false;
  }, text);
}

const personaB_text = 'Тренируюсь дома по утрам перед работой, минут 20-25 есть на это. Из инвентаря — только коврик и резинки для фитнеса. Новичок, раньше спортом не занималась. Хочу просто держать тело в тонусе, 3 раза в неделю.';

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });

  for (let run = 1; run <= 5; run++) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto('file:///home/claude/tvoy-split.html');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForTimeout(600);
    await clickByText(page, 'Создать');
    await page.waitForTimeout(250);
    await clickByTextIncludes(page, 'Описать словами');
    await page.waitForTimeout(300);
    const ta = await page.$('textarea');
    await ta.fill(personaB_text);
    await page.waitForTimeout(150);
    await clickByTextIncludes(page, 'Понять запрос');
    await page.waitForTimeout(1100);
    await clickByTextIncludes(page, 'Всё верно, собрать программу');
    await page.waitForTimeout(900);

    const planJson = await page.evaluate(() => {
      const raw = localStorage.getItem('tvoySplit_v1_plan2');
      return raw ? JSON.parse(raw) : null;
    });
    if (planJson) {
      const summary = planJson.days.map(d => `${d.dayKey}:${Math.round(d.estMinutes)}min/${[...d.warmup,...d.lower,...d.upper,...d.core,...d.cooldown].length}ex`).join(' | ');
      console.log(`Run ${run}: ${summary}`);
    } else {
      console.log(`Run ${run}: NO PLAN`);
    }
    await page.close();
  }

  await browser.close();
})();
