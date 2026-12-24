const {test,expect}=require('@playwright/test');
test.use({serviceWorkers:'block'});
for(const [width,height,lang] of [[320,740,'ar'],[412,923,'ar'],[412,923,'en'],[1280,800,'ar']]){
  test(`navy Mushaf picker remains usable at ${width}x${height} ${lang}`,async({page})=>{
    await page.setViewportSize({width,height});
    await page.route(url=>url.origin!=='http://localhost:8080'||/\.(mp3|wav|ogg|m4a|mp4|webm)(\?|$)/i.test(url.href),r=>r.abort());
    await page.addInitScript(lang=>{
      localStorage.setItem('themeMode','dark');localStorage.setItem('zad_lang',lang);
      localStorage.setItem('zad_lang_chosen','1');localStorage.setItem('locationAsked','1');
    },lang);
    await page.goto('/index.html',{waitUntil:'domcontentloaded'});
    const modal=page.locator('#quranChoiceModal');
    await page.locator('[data-nav="quran"]').click();
    await expect(modal).toHaveClass(/active/);
    const panel=modal.locator('.qc-modal');
    await expect(panel).toBeVisible();
    const colors=await panel.evaluate(el=>({
      panel:getComputedStyle(el).backgroundImage,
      hint:getComputedStyle(el.querySelector('.qc-hint')).color,
      glass:getComputedStyle(el).backdropFilter,
      rect:el.getBoundingClientRect().toJSON(),viewport:innerWidth
    }));
    expect(colors.panel).toContain('rgba(28, 49, 67, 0.93)');
    expect(colors.hint).toBe('rgb(190, 203, 212)');
    expect(colors.glass).toContain('blur');
    expect(colors.rect.left).toBeGreaterThanOrEqual(0);
    expect(colors.rect.right).toBeLessThanOrEqual(colors.viewport);
    const remember=modal.locator('#rememberQuranChoice');
    await remember.click();
    await expect(remember).toBeChecked();
    await expect(remember).toHaveCSS('background-color','rgb(77, 135, 146)');
    await modal.locator('.qc-close').click();
    await expect(modal).not.toHaveClass(/active/);
    await page.evaluate(()=>{localStorage.setItem('preferredQuranVersion','image');openQuranChoice(true);});
    await expect(modal.locator('[data-qc="image"]')).toHaveAttribute('aria-current','true');
    await expect(modal.locator('[data-qc="image"]')).toHaveCSS('border-top-color','rgb(201, 177, 123)');
    await modal.locator('[data-qc="text"]').click();
    expect(await page.evaluate(()=>localStorage.getItem('preferredQuranVersion'))).toBe('text');
    await expect(modal).not.toHaveClass(/active/);
  });
}
