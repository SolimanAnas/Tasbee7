const {test,expect} = require('@playwright/test');
test.use({serviceWorkers:'block'});
for (const [width,height] of [[320,740],[412,923],[1280,800]]) {
  for (const lang of ['ar','en']) {
    test(`Antique Gold preserves ${lang} layout at ${width}x${height}`,async({page})=>{
      await page.setViewportSize({width,height});
      await page.route(url=>url.origin!=='http://localhost:8080'||/\.(mp3|wav|ogg|m4a|mp4|webm)(\?|$)/i.test(url.href),route=>route.abort());
      await page.addInitScript(lang=>{
        localStorage.setItem('themeMode','sepia');
        localStorage.setItem('zad_lang',lang);
        localStorage.setItem('zad_lang_chosen','1');
        localStorage.setItem('locationAsked','1');
        localStorage.setItem('lastPage','7');
      },lang);
      await page.goto('/index.html',{waitUntil:'domcontentloaded'});
      await expect.poll(()=>page.evaluate(()=>document.documentElement.dir)).toBe(lang==='ar'?'rtl':'ltr');
      await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.theme)).toBe('sepia');
      const actual=await page.evaluate(()=>{
        const el=document.querySelector('.quran-hero'),r=el.getBoundingClientRect();
        const art=getComputedStyle(el,'::after');
        return {hero:getComputedStyle(el).backgroundImage, image:art.backgroundImage,filter:art.filter,pointer:art.pointerEvents,
          card:getComputedStyle(document.querySelector('.feature-card')).backgroundColor, body:getComputedStyle(document.body).backgroundImage,
          overflow:document.documentElement.scrollWidth-innerWidth,hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
      });
      expect(actual.hero).toBe('none');
      expect(actual.image).toContain(lang==='ar'?'quran-hero-sepia.webp':'quran-hero-sepia-ltr.webp');
      expect(actual.image).toContain('linear-gradient');
      expect(actual.filter).toBe('saturate(0.89) hue-rotate(5deg) contrast(1.06) brightness(0.98)');
      expect(actual.pointer).toBe('none');
      expect(actual.hit).toBe(true);
      expect(actual.body).toContain('background-sepia.webp');
      expect(actual.overflow).toBeLessThanOrEqual(1);
      for (const theme of ['dark','light','plain-dark']) {
        await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
        const palette=await page.evaluate(()=>{
          const el=document.querySelector('.quran-hero');
          return {hero:getComputedStyle(el).backgroundImage,overlay:getComputedStyle(el,'::after').content};
        });
        expect(palette.hero).toContain('quran-hero-'+(theme==='light'?'light':'dark'));
        expect(palette.overlay).toBe('none');
      }
    });
  }
}
