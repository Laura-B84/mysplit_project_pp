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

const personaA_text = 'Тренируюсь в зале 3 раза в неделю больше года, средний уровень. Хочу сделать акцент на ягодицы и пресс, но чтобы и руки со спиной не забывались. В зале полное оборудование — тренажёры, штанги, гантели. На тренировку обычно час времени.';

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  for (let run = 1; run <= 3; run++) {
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
    await ta.fill(personaA_text);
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
      planJson.days.forEach(d => {
        console.log(`Run ${run} ${d.dayKey}: lower=[${d.lower.map(e=>e.name).join(' | ')}] upper=[${d.upper.map(e=>e.name).join(' | ')}]`);
      });
      const allGroups = new Set();
      planJson.days.forEach(d => { d.lower.forEach(e=>allGroups.add(e.primary)); d.upper.forEach(e=>allGroups.add(e.primary)); });
      console.log(`Run ${run} unique muscle groups touched all week:`, [...allGroups].join(', '));
      const equipSet = new Set();
      planJson.days.forEach(d => [...d.lower,...d.upper,...d.core].forEach(e => e.equipment.forEach(eq=>equipSet.add(eq))));
      console.log(`Run ${run} equipment actually used:`, [...equipSet].join(', '));
    }
    await page.close();
  }
  await browser.close();
})();
