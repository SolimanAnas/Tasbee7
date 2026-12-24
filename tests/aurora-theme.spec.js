const {test, expect}=require('@playwright/test');
const URL='http://localhost:8080';
test.use({serviceWorkers:'block'});
test.beforeEach(async({page})=>{
  await page.route(url=>!url.href.startsWith(URL)||/\.(mp3|wav|ogg|m4a|mp4|webm)(\?|$)/i.test(url.href),route=>route.abort());
  await page.addInitScript(()=>{
    if(!localStorage.getItem('themeMode')) localStorage.setItem('themeMode','dark');
    localStorage.setItem('zad_lang','ar');
    localStorage.setItem('zad_lang_chosen','1');
    localStorage.setItem('locationAsked','1');
  });
});
test('Aurora Silk on phone and tablet retains glass, artwork, and all four theme choices',async({page})=>{
  await page.goto(URL+'/index.html',{waitUntil:'domcontentloaded'});
  for(const size of [{width:320,height:740},{width:412,height:923},{width:1440,height:900}]){
    await page.setViewportSize(size);
    await page.evaluate(()=>document.documentElement.dataset.theme='dark');
    const state=await page.evaluate(()=>{
      const css=e=>getComputedStyle(e);
      const card=css(document.querySelector('.feature-card:not(.feature-wide)'));
      return {
        bg:css(document.body).backgroundImage,
        gradient:css(document.documentElement).getPropertyValue('--zad-aurora-image'),
        card:card.backgroundImage,glass:card.backdropFilter,
        nav:css(document.querySelector('.bottom-nav')).backdropFilter,
        hero:css(document.querySelector('.quran-hero')).backgroundImage,
        width:document.documentElement.scrollWidth,viewport:innerWidth,
      };
    });
    expect(state.gradient).toContain('#275266');
    expect(state.bg).toContain('radial-gradient');
    expect(state.bg).not.toContain('Background-dark.webp');
    expect(state.card).toContain('linear-gradient');
    expect(state.glass).toContain('blur');
    expect(state.nav).toContain('blur');
    expect(state.hero).toContain('quran-hero-dark.webp');
    expect(state.width).toBe(state.viewport);
  }
  for(const [theme,image] of [['light','Background-light.webp'],['sepia','background-sepia.webp'],['plain-dark','none']]){
    await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
    const bg=await page.evaluate(()=>getComputedStyle(document.body).backgroundImage);
    expect(bg).toContain(image);
    expect(bg).not.toContain('rgb(39, 82, 102)');
  }
});
for(const file of ['audio.html','audio-new.html','audio-download.html','radio.html','azkar.html','notifications.html','about.html','privacy.html','howto.html','takrar.html','tasmee-dashboard.html','tasmee-review.html','video-maker.html']){
  test(`${file} uses the shared dark background without changing light and sepia artwork`,async({page})=>{
    await page.setViewportSize({width:412,height:923});
    await page.goto(URL+'/pages/'+file,{waitUntil:'load'});
    await expect.poll(()=>page.evaluate(()=>getComputedStyle(document.body).backgroundImage)).toContain('radial-gradient');
    const actual=await page.evaluate(()=>({
      image:getComputedStyle(document.body).backgroundImage,
      token:getComputedStyle(document.documentElement).getPropertyValue('--zad-aurora-image'),
    }));
    expect(actual.token).toContain('#275266');
    expect(actual.image).toContain('radial-gradient');
    expect(actual.image).not.toContain('Background-dark.webp');
    const supported = file==='azkar.html' ? ['light','warm'] : file==='privacy.html' ? ['light','plain-dark'] : ['light','sepia'];
    for (const theme of supported) {
      // Use each page's real persisted theme path rather than changing a
      // single DOM attribute while its initialization or transition runs.
      await page.evaluate(({theme,isTasmee})=>localStorage.setItem(isTasmee?'theme':'themeMode',theme),{theme,isTasmee:file.startsWith('tasmee-')});
      await page.reload({waitUntil:'load'});
      await expect.poll(()=>page.evaluate(()=>getComputedStyle(document.body).backgroundImage)).not.toContain('rgb(39, 82, 102)');
    }
  });
}
