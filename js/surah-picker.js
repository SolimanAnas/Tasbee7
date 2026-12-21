/* Shared Surah/Juz picker display. Arabic text remains accessible and searchable. */
(() => {
  'use strict';
  const data = [["الفاتحة",1,7],["البقرة",2,286],["آل عمران",50,200],["النساء",77,176],["المائدة",106,120],["الأنعام",128,165],["الأعراف",151,206],["الأنفال",177,75],["التوبة",187,129],["يونس",208,109],["هود",221,123],["يوسف",235,111],["الرعد",249,43],["إبراهيم",255,52],["الحجر",262,99],["النحل",267,128],["الإسراء",282,111],["الكهف",293,110],["مريم",305,98],["طه",312,135],["الأنبياء",322,112],["الحج",332,78],["المؤمنون",342,118],["النور",350,64],["الفرقان",359,77],["الشعراء",367,227],["النمل",377,93],["القصص",385,88],["العنكبوت",396,69],["الروم",404,60],["لقمان",411,34],["السجدة",415,30],["الأحزاب",418,73],["سبأ",428,54],["فاطر",434,45],["يس",440,83],["الصافات",446,182],["ص",453,88],["الزمر",458,75],["غافر",467,85],["فصلت",477,54],["الشورى",483,53],["الزخرف",489,89],["الدخان",496,59],["الجاثية",499,37],["الأحقاف",502,35],["محمد",507,38],["الفتح",511,29],["الحجرات",515,18],["ق",518,45],["الذاريات",520,60],["الطور",523,49],["النجم",526,62],["القمر",528,55],["الرحمن",531,78],["الواقعة",534,96],["الحديد",537,29],["المجادلة",542,22],["الحشر",545,24],["الممتحنة",549,13],["الصف",551,14],["الجمعة",553,11],["المنافقون",554,11],["التغابن",556,18],["الطلاق",558,12],["التحريم",560,12],["الملك",562,30],["القلم",564,52],["الحاقة",566,52],["المعارج",568,44],["نوح",570,28],["الجن",572,28],["المزمل",574,20],["المدثر",575,56],["القيامة",577,40],["الإنسان",578,31],["المرسلات",580,50],["النبأ",582,40],["النازعات",583,46],["عبس",585,42],["التكوير",586,29],["الانفطار",587,19],["المطففين",587,36],["الانشقاق",589,25],["البروج",590,22],["الطارق",591,17],["الأعلى",591,19],["الغاشية",592,26],["الفجر",593,30],["البلد",594,20],["الشمس",595,15],["الليل",595,21],["الضحى",596,11],["الشرح",596,8],["التين",597,8],["العلق",597,19],["القدر",598,5],["البينة",598,8],["الزلزلة",599,8],["العاديات",599,11],["القارعة",600,11],["التكاثر",600,8],["العصر",601,3],["الهمزة",601,9],["الفيل",601,5],["قريش",602,4],["الماعون",602,7],["الكوثر",602,3],["الكافرون",603,6],["النصر",603,3],["المسد",603,5],["الإخلاص",604,4],["الفلق",604,5],["الناس",604,6]];
  const medinan = new Set([2,3,4,5,8,9,13,22,24,33,47,48,49,55,57,58,59,60,61,62,63,64,65,66,76,98,99,110]);
  const ordinal = ['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر','الحادي عشر','الثاني عشر','الثالث عشر','الرابع عشر','الخامس عشر','السادس عشر','السابع عشر','الثامن عشر','التاسع عشر','العشرون','الحادي والعشرون','الثاني والعشرون','الثالث والعشرون','الرابع والعشرون','الخامس والعشرون','السادس والعشرون','السابع والعشرون','الثامن والعشرون','التاسع والعشرون','الثلاثون'];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]);
  const arabic = s => /[\u0621-\u064a]/u.test(s);
  const rtl = () => document.documentElement.dir === 'rtl';
  const num = n => rtl() ? String(n).replace(/[0-9]/g, c => '٠١٢٣٤٥٦٧٨٩'[c]) : String(n);
  const digits = v => String(v).replace(/[٠-٩۰-۹]/g, c => String(c.charCodeAt(0) & 15));
  const art = (kind, label, glyph, dir) => '<span class="sp-art sp-' + kind + '"><span class="sp-reader">' + esc(label) + '</span><bdi aria-hidden="true" dir="' + dir + '" class="sp-shape" data-glyph="' + esc(glyph) + '"></bdi></span>';
  const surahGlyph = n => ({ 82:'الإنفطار',84:'الإنشقاق' })[n] || data[n-1]?.[0];
  const marker = (s, v) => art('meta', s, v, 'ltr');
  const name = (n, label) => data[n-1] && arabic(label) ? art('surah', label, surahGlyph(n), 'rtl') : esc(label);
  function row(n, label, pageLabel) {
    const entry = data[n-1];
    const ar = rtl() && arabic(label);
    const meta = ar && entry ? '<span class="sp-metadata" dir="rtl">' +
      marker(medinan.has(n) ? 'مدنية' : 'مكية', medinan.has(n) ? 136 : 135) +
      '<span aria-hidden="true">·</span>' + marker('آياتها',137) + ' <bdi dir="ltr">' + num(entry[2]) + '</bdi></span>' : '';
    const page = pageLabel == null ? (ar && entry ? 'ص ' + num(entry[1]) : '') : (ar ? num(pageLabel) : pageLabel);
    return '<bdi class="num-badge item-num sp-badge" dir="ltr">' + num(n) + '</bdi>' +
      '<span class="sp-details"><span class="name sp-name">' + name(n,label) + '</span>' + meta + '</span>' +
      (page ? '<span class="page-tag sp-page">' + esc(page) + '</span>' : '');
  }
  function juz(n, title, surahNumber, surahName, start, end, pageLabel) {
    const artTitle = arabic(title) && ordinal[n-1] ? art('juz', 'الجزء ' + ordinal[n-1], n, 'ltr') : esc(title);
    const rawName = String(surahName || '').replace(/^سورة\s+/, '');
    const jis = data[surahNumber-1]?.[0];
    const specialNames = { 3:'3', 82:'الإنفطار', 84:'الإنشقاق' };
    const note = jis && arabic(rawName) ? art('juz-surah', rawName, specialNames[surahNumber] || jis, surahNumber === 3 ? 'ltr' : 'rtl') : esc(rawName);
    const page = pageLabel != null ? esc(rtl() ? num(pageLabel) : pageLabel) : '<bdi dir="ltr">' + num(start) + '–' + num(end) + '</bdi>';
    return '<bdi class="num-badge sp-badge" dir="ltr">' + num(n) + '</bdi>' +
      '<span class="sp-juz-details"><span class="sp-juz-title">' + artTitle + '</span><span class="sp-juz-note">' + note + '</span></span>' +
      '<span class="page-tag sp-page">' + page + '</span>';
  }
  let fitFrame;
  function fitSoon() {
    if (fitFrame) cancelAnimationFrame(fitFrame);
    fitFrame = requestAnimationFrame(() => {
      fitFrame = 0;
      document.querySelectorAll('#juzSelectorModal.active .sp-juz-details').forEach(group => {
        const title = group.querySelector('.sp-juz-title');
        const note = group.querySelector('.sp-juz-note');
        for (const el of [title,note]) el.style.fontSize = '';
        const available = group.clientWidth - 8;
        const used = title.offsetWidth + note.offsetWidth;
        if (available > 0 && used > available) {
          title.style.fontSize = Math.max(.52, (available - note.offsetWidth - 1) / title.offsetWidth) + 'em';
          const ratio = available / (title.offsetWidth + note.offsetWidth);
          if (ratio < 1) {
            title.style.fontSize = (parseFloat(title.style.fontSize) * ratio * .97) + 'em';
            note.style.fontSize = (ratio * .97) + 'em';
          }
        }
      });
    });
  }
  window.SurahPicker = { row, juz, digits, fitSoon };
  window.addEventListener('resize', fitSoon);
  if (document.fonts) {
    const faces = [['surah','Picker Surah Names','الفاتحة'], ['meta','Picker Metadata','135'], ['juz','Picker Juz','30'], ['juz-surah','Picker Juz Surahs','الفاتحة3']];
    faces.forEach(([key,family,sample]) => {
      document.fonts.load('16px "' + family + '"', sample).then(loaded => {
        if (loaded.length) {
          document.documentElement.classList.add('sp-loaded-' + key);
          fitSoon();
        }
      }).catch(() => { /* font unavailable: the original text stays visible */ });
    });
  }
})();
