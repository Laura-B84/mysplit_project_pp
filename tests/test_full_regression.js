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

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  const consoleErrors = [];

  async function setupPlan(page) {
    await page.goto('file:///home/claude/tvoy-split.html');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForTimeout(800);
    await clickByText(page, 'Создать');
    await page.waitForTimeout(300);
    await clickByTextIncludes(page, 'Собрать по дням');
    await page.waitForTimeout(400);
    await clickByText(page, 'Квадрицепс');
    await clickByText(page, 'Ягодицы');
    await page.waitForTimeout(150);
    await clickByTextIncludes(page, 'Собрать программу');
    await page.waitForTimeout(1000);
  }

  // ============ MAIN REGRESSION PASS (390px) ============
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', e => { errors.push('PAGEERROR: ' + e.message); });
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });

    await setupPlan(page);
    console.log('1. Plan created OK');

    // --- High #5: day builder validation should NOT show before submit attempt ---
    await page.goto('file:///home/claude/tvoy-split.html');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForTimeout(600);
    await clickByText(page, 'Создать');
    await page.waitForTimeout(300);
    await clickByTextIncludes(page, 'Собрать по дням');
    await page.waitForTimeout(400);
    let warningVisible = await page.evaluate(() => document.body.textContent.includes('Выбери хотя бы одну группу мышц для каждого дня'));
    console.log('2. Day builder: warning visible BEFORE any interaction =', warningVisible, '(expect false)');
    if (warningVisible) errors.push('Day builder: validation warning shown prematurely on load');
    // now click confirm without selecting anything -> warning SHOULD appear
    await clickByTextIncludes(page, 'Собрать программу');
    await page.waitForTimeout(300);
    warningVisible = await page.evaluate(() => document.body.textContent.includes('Выбери хотя бы одну группу мышц для каждого дня'));
    console.log('3. Day builder: warning visible AFTER clicking submit empty =', warningVisible, '(expect true)');
    if (!warningVisible) errors.push('Day builder: validation warning did not appear after submit attempt');
    // now select groups, submit should work
    await clickByText(page, 'Квадрицепс');
    await clickByText(page, 'Ягодицы');
    await page.waitForTimeout(150);
    await clickByTextIncludes(page, 'Собрать программу');
    await page.waitForTimeout(1000);
    const planCreated = await page.evaluate(() => document.body.textContent.includes('Моя неделя') || !!localStorage.getItem('plan2'));
    console.log('4. Day builder: plan created after valid submit =', planCreated);
    if (!planCreated) errors.push('Day builder: plan not created after valid submit');

    // --- High #3: session mode "Как выполнять" opens full detail screen with photo ---
    await clickByText(page, 'Моя неделя');
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('button, a, div[role="button"]'));
      const mon = cards.find(c => c.textContent.includes('Пн') && c.getBoundingClientRect().width > 0 && c.getBoundingClientRect().height < 200);
      if (mon) mon.click();
    });
    await page.waitForTimeout(500);
    await clickByTextIncludes(page, 'Начать тренировку');
    await page.waitForTimeout(600);
    await clickByTextIncludes(page, 'Как выполнять');
    await page.waitForTimeout(500);
    const detailOpened = await page.evaluate(() => {
      const img = document.querySelector('img, picture, [class*="ExerciseMedia"]');
      return document.body.textContent.includes('Вернуться к тренировке');
    });
    console.log('5. Session "Как выполнять" opens full detail with "Вернуться к тренировке" =', detailOpened);
    if (!detailOpened) errors.push('Session detail: full ExerciseDetailScreen did not open from session');
    await page.screenshot({ path: '/home/claude/ux/fix_session_detail.png' });
    // return to session
    await clickByTextIncludes(page, 'Вернуться к тренировке');
    await page.waitForTimeout(400);
    const backInSession = await page.evaluate(() => document.body.textContent.includes('Как выполнять') && document.body.textContent.includes('Дальше'));
    console.log('6. Returned to session after detail close =', backInSession);
    if (!backInSession) errors.push('Session: did not return to session after closing detail screen');

    // --- Session navigation: "Дальше"/"Назад" must actually advance the step counter
    // (regression guard for the setShowCue dead-reference bug — it silently broke
    // every click on these two buttons across the whole session flow) ---
    const stepMatch = () => page.evaluate(() => document.body.innerText.match(/(\d+)\s*из\s*(\d+)/));
    let stepInfo = await stepMatch();
    if (!stepInfo) {
      errors.push('Session navigation: could not read step counter to start the check');
    } else {
      const totalSteps = parseInt(stepInfo[2], 10);
      let advanceOk = true;
      for (let i = 1; i < totalSteps; i++) {
        await clickByTextIncludes(page, 'Дальше');
        await page.waitForTimeout(200);
        const next = await stepMatch();
        const expectedIdx = i + 1;
        if (!next || parseInt(next[1], 10) !== expectedIdx) {
          advanceOk = false;
          errors.push(`Session navigation: "Дальше" did not advance to step ${expectedIdx} (got ${next ? next[0] : 'no counter'})`);
          break;
        }
      }
      console.log('6a. Session "Дальше" advances through all', totalSteps, 'steps =', advanceOk);
      if (advanceOk) {
        // "Назад" should step back down by one
        await clickByTextIncludes(page, 'Назад');
        await page.waitForTimeout(200);
        const back = await stepMatch();
        const backOk = !!back && parseInt(back[1], 10) === totalSteps - 1;
        console.log('6b. Session "Назад" steps back correctly =', backOk);
        if (!backOk) errors.push('Session navigation: "Назад" did not step back correctly');
        // walk forward to the end and confirm the finish screen appears
        await clickByTextIncludes(page, 'Дальше');
        await page.waitForTimeout(200);
        await clickByTextIncludes(page, 'Завершить тренировку');
        await page.waitForTimeout(500);
        const finished = await page.evaluate(() => document.body.textContent.includes('Тренировка завершена'));
        console.log('6c. Session reaches "Тренировка завершена" after last step =', finished);
        if (!finished) errors.push('Session navigation: did not reach finish screen after last step');
        await clickByTextIncludes(page, 'Отлично!');
        await page.waitForTimeout(300);
      }
    }

    await page.close();
  }

  // ============ Medium #6: edit-mode up/down buttons have visible labels ============
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await setupPlan(page);
    await clickByText(page, 'Моя неделя');
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('button, a, div[role="button"]'));
      const mon = cards.find(c => c.textContent.includes('Пн') && c.getBoundingClientRect().width > 0 && c.getBoundingClientRect().height < 200);
      if (mon) mon.click();
    });
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find(bt => bt.textContent.includes('Изменить') && bt.getBoundingClientRect().width > 0);
      if (b) b.click();
    });
    await page.waitForTimeout(400);
    // expand a row to see up/down buttons
    await page.evaluate(() => {
      const rows = Array.from(document.querySelectorAll('button[aria-expanded]'));
      if (rows[0]) rows[0].click();
    });
    await page.waitForTimeout(300);
    const hasLabels = await page.evaluate(() => document.body.textContent.includes('Вверх') && document.body.textContent.includes('Вниз'));
    console.log('7. Edit mode up/down buttons have visible text labels =', hasLabels);
    if (!hasLabels) errors.push('Edit mode: up/down buttons missing visible labels');
    await page.screenshot({ path: '/home/claude/ux/fix_edit_mode_labels.png' });
    await page.close();
  }

  // ============ Medium #7: add-picker names not truncated ============
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await setupPlan(page);
    await clickByText(page, 'Моя неделя');
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('button, a, div[role="button"]'));
      const mon = cards.find(c => c.textContent.includes('Пн') && c.getBoundingClientRect().width > 0 && c.getBoundingClientRect().height < 200);
      if (mon) mon.click();
    });
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find(bt => bt.textContent.includes('Изменить') && bt.getBoundingClientRect().width > 0);
      if (b) b.click();
    });
    await page.waitForTimeout(400);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find(bt => bt.textContent.trim().includes('Добавить упражнение') && bt.getBoundingClientRect().width > 0);
      if (b) b.click();
    });
    await page.waitForTimeout(500);
    const truncateClassCount = await page.evaluate(() => document.querySelectorAll('.truncate').length);
    const hasNoWrapOnNames = await page.evaluate(() => {
      const ps = Array.from(document.querySelectorAll('p.font-bold.text-\\[14px\\]'));
      return ps.every(p => !p.classList.contains('truncate'));
    });
    console.log('8. Add picker: exercise name truncate class removed =', hasNoWrapOnNames);
    await page.screenshot({ path: '/home/claude/ux/fix_add_picker_names.png' });
    await page.close();
  }

  // ============ Medium #8: touch targets enlarged ============
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await setupPlan(page);
    await clickByText(page, 'Моя неделя');
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('button, a, div[role="button"]'));
      const mon = cards.find(c => c.textContent.includes('Пн') && c.getBoundingClientRect().width > 0 && c.getBoundingClientRect().height < 200);
      if (mon) mon.click();
    });
    await page.waitForTimeout(500);
    const checkboxSize = await page.evaluate(() => {
      const btn = document.querySelector('button[aria-pressed]');
      if (!btn) return null;
      const r = btn.getBoundingClientRect();
      return { w: r.width, h: r.height };
    });
    console.log('9. Exercise-done checkbox size =', JSON.stringify(checkboxSize), '(was 28x28, expect ~36x36)');
    if (!checkboxSize || checkboxSize.w < 34) errors.push('Touch target: checkbox still too small: ' + JSON.stringify(checkboxSize));
    await page.close();
  }

  // ============ Medium #9: profile regenerate has persistent warning text ============
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await setupPlan(page);
    await clickByText(page, 'Профиль');
    await page.waitForTimeout(400);
    const hasWarningText = await page.evaluate(() => document.body.textContent.includes('Упражнения на все дни подберутся заново'));
    console.log('10. Profile regenerate: persistent warning text present =', hasWarningText);
    if (!hasWarningText) errors.push('Profile: persistent warning text for regenerate missing');
    await page.screenshot({ path: '/home/claude/ux/fix_profile_warning.png' });
    await page.close();
  }

  // ============ Low #10: filter reset on empty search (exercises library + add picker) ============
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await setupPlan(page);
    await clickByText(page, 'Упражнения');
    await page.waitForTimeout(400);
    const input = await page.$('input[placeholder="Поиск по названию"]');
    await input.fill('zzzzzzzznonexistent');
    await page.waitForTimeout(300);
    const resetBtnVisible = await page.evaluate(() => document.body.textContent.includes('Сбросить фильтры и поиск'));
    console.log('11. Exercises library: reset filters button visible on empty search =', resetBtnVisible);
    if (!resetBtnVisible) errors.push('Exercises library: reset filters button missing on empty search');
    await page.screenshot({ path: '/home/claude/ux/fix_search_reset.png' });
    // click it, verify search cleared
    await clickByTextIncludes(page, 'Сбросить фильтры и поиск');
    await page.waitForTimeout(300);
    const inputCleared = await page.evaluate(() => document.querySelector('input[placeholder="Поиск по названию"]').value === '');
    const resultsBack = await page.evaluate(() => !document.body.textContent.includes('Ничего не нашлось'));
    console.log('12. After reset: input cleared =', inputCleared, ', results back =', resultsBack);
    if (!inputCleared || !resultsBack) errors.push('Exercises library: reset filters button did not actually reset state');
    await page.close();
  }

  // ============ Low #11: aria-label present on icon-only day header buttons ============
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await setupPlan(page);
    await clickByText(page, 'Моя неделя');
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('button, a, div[role="button"]'));
      const mon = cards.find(c => c.textContent.includes('Пн') && c.getBoundingClientRect().width > 0 && c.getBoundingClientRect().height < 200);
      if (mon) mon.click();
    });
    await page.waitForTimeout(500);
    const ariaOk = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const regen = btns.find(b => b.getAttribute('aria-label') === 'Пересобрать день');
      const edit = btns.find(b => b.getAttribute('aria-label') === 'Изменить');
      return { regen: !!regen, edit: !!edit };
    });
    console.log('13. Day header buttons aria-label present =', JSON.stringify(ariaOk));
    if (!ariaOk.regen || !ariaOk.edit) errors.push('Day header: aria-label missing on regenerate/edit buttons');
    await page.close();
  }

  // ============ Contrast: verify /65 minimum applied broadly, spot check computed style ============
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await setupPlan(page);
    await clickByText(page, 'Упражнения');
    await page.waitForTimeout(400);
    const contrastSample = await page.evaluate(() => {
      function srgbToLinear(c) { c = c / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
      function luminance(rgb) { const [r, g, b] = rgb; return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b); }
      function contrast(rgb1, rgb2) { let L1 = luminance(rgb1), L2 = luminance(rgb2); if (L1 < L2) [L1, L2] = [L2, L1]; return (L1 + 0.05) / (L2 + 0.05); }
      const el = document.querySelector('p.text-ink\\/65, p[class*="text-ink/65"]');
      if (!el) return null;
      const color = getComputedStyle(el).color;
      const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!m) return { raw: color };
      const rgb = [parseInt(m[1]), parseInt(m[2]), parseInt(m[3])];
      const bg = [246, 244, 239]; // #F6F4EF
      return { rgb, contrastVsPaper: contrast(rgb, bg) };
    });
    console.log('14. Sample text-ink/65 computed contrast vs paper bg =', JSON.stringify(contrastSample));
    if (contrastSample && contrastSample.contrastVsPaper && contrastSample.contrastVsPaper < 4.5) {
      errors.push('Contrast: /65 sample still below 4.5:1 -- ' + JSON.stringify(contrastSample));
    }
    await page.close();
  }

  // ============ Responsive: no horizontal scroll at 360/390/430 across key screens ============
  for (const width of [360, 390, 430]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    await setupPlan(page);
    for (const tabName of ['Сегодня', 'Моя неделя', 'Упражнения', 'Профиль']) {
      await clickByText(page, tabName);
      await page.waitForTimeout(300);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
      if (overflow) errors.push(`Horizontal overflow at ${width}px on tab "${tabName}"`);
    }
    console.log(`15. width=${width}: responsive check done`);
    await page.close();
  }

  await browser.close();

  console.log('\n=== CONSOLE ERRORS ===');
  console.log(consoleErrors.length ? JSON.stringify(consoleErrors, null, 2) : 'NONE');
  console.log('\n=== TEST ERRORS ===');
  console.log(errors.length ? JSON.stringify(errors, null, 2) : 'NONE - ALL CHECKS PASSED');
})();
