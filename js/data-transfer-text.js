/* Words for moving a reader's data from the browser version into the Android app.
   Used by js/native-transfer.js (in the app) and pages/transfer.html (in the browser). They are
   kept here, not in js/i18n: the browser may still hold older cached dictionaries. */
(function (root) {
  'use strict';
  const TEXT = {
    ar: {
      title: 'نقل بياناتك السابقة',
      body: 'تسبيحك وعلاماتك وختمتك وإعداداتك من النسخة السابقة ما زالت محفوظة في المتصفح. انقلها الآن لتكمل من حيث توقفت.',
      start: 'نقل بياناتي', later: 'لاحقًا', close: 'إغلاق',
      done: 'تم نقل بياناتك السابقة.',
      partial: 'تم نقل بياناتك السابقة، عدا بعض العناصر الكبيرة جدًا.',
      failed: 'تعذّر نقل البيانات. حاول مرة أخرى.',
      noBrowser: 'لم نجد المتصفح الذي كانت تعمل به النسخة السابقة. ثبّته أو فعّله ثم حاول مرة أخرى.',
      settingDesc: 'التسبيح والعلامات والختمة من النسخة السابقة',
      pageBody: 'اضغط الزر لإرسال ما حفظته هنا إلى تطبيق زاد المسلم على هذا الهاتف. لا يُرسل شيء عبر الإنترنت.',
      send: 'إرسال إلى التطبيق',
      empty: 'لا توجد بيانات محفوظة في هذا المتصفح. يمكنك إغلاق هذه الصفحة والعودة إلى التطبيق.',
      direct: 'لنقل بياناتك، افتح تطبيق زاد المسلم ثم الإعدادات، واختر «نقل بياناتك السابقة».',
      retry: 'إن لم يفتح التطبيق فاضغط الزر مرة أخرى.'
    },
    en: {
      title: 'Bring your previous data',
      body: 'Your tasbih counts, bookmarks, khatma and settings from the previous version are still saved in your browser. Move them now and carry on where you stopped.',
      start: 'Move my data', later: 'Later', close: 'Close',
      done: 'Your previous data has been moved.',
      partial: 'Your previous data has been moved, except for a few very large items.',
      failed: 'The data could not be moved. Please try again.',
      noBrowser: 'The browser used by the previous version was not found. Install or enable it, then try again.',
      settingDesc: 'Tasbih, bookmarks and khatma from the previous version',
      pageBody: 'Tap the button to send what you saved here to the Zad Al-Muslim app on this phone. Nothing is sent over the internet.',
      send: 'Send to the app',
      empty: 'There is no saved data in this browser. You can close this page and return to the app.',
      direct: 'To move your data, open the Zad Al-Muslim app, go to Settings and choose “Bring your previous data”.',
      retry: 'If the app did not open, tap the button again.'
    },
    tr: {
      title: 'Önceki verilerinizi taşıyın',
      body: 'Önceki sürümdeki tesbih sayılarınız, yer imleriniz, hatminiz ve ayarlarınız hâlâ tarayıcınızda kayıtlı. Kaldığınız yerden devam etmek için şimdi taşıyın.',
      start: 'Verilerimi taşı', later: 'Daha sonra', close: 'Kapat',
      done: 'Önceki verileriniz taşındı.',
      partial: 'Çok büyük birkaç öğe dışında önceki verileriniz taşındı.',
      failed: 'Veriler taşınamadı. Lütfen tekrar deneyin.',
      noBrowser: 'Önceki sürümün kullandığı tarayıcı bulunamadı. Yükleyin veya etkinleştirin, sonra tekrar deneyin.',
      settingDesc: 'Önceki sürümdeki tesbih, yer imleri ve hatim',
      pageBody: 'Burada kaydettiklerinizi bu telefondaki Zad Al-Muslim uygulamasına göndermek için düğmeye dokunun. İnternet üzerinden hiçbir şey gönderilmez.',
      send: 'Uygulamaya gönder',
      empty: 'Bu tarayıcıda kayıtlı veri yok. Bu sayfayı kapatıp uygulamaya dönebilirsiniz.',
      direct: 'Verilerinizi taşımak için Zad Al-Muslim uygulamasını açın, Ayarlar’a gidin ve “Önceki verilerinizi taşıyın” seçeneğini seçin.',
      retry: 'Uygulama açılmadıysa düğmeye tekrar dokunun.'
    },
    ckb: {
      title: 'گواستنەوەی زانیارییەکانی پێشووت',
      body: 'تەسبیحات و نیشانەکان و خەتمە و ڕێکخستنەکانت لە وەشانی پێشوو هێشتا لە وێبگەڕەکەدا پارێزراون. ئێستا بیانگوازەرەوە و لەو شوێنەوە بەردەوام بە کە وەستابوویت.',
      start: 'زانیارییەکانم بگوازەرەوە', later: 'دواتر', close: 'داخستن',
      done: 'زانیارییەکانی پێشووت گواسترانەوە.',
      partial: 'زانیارییەکانی پێشووت گواسترانەوە، جگە لە هەندێک بڕگەی زۆر گەورە.',
      failed: 'نەتوانرا زانیارییەکان بگوازرێنەوە. دووبارە هەوڵ بدەرەوە.',
      noBrowser: 'ئەو وێبگەڕە نەدۆزرایەوە کە وەشانی پێشوو بەکاری دەهێنا. دایبمەزرێنە یان چالاکی بکە، پاشان دووبارە هەوڵ بدەرەوە.',
      settingDesc: 'تەسبیحات و نیشانەکان و خەتمە لە وەشانی پێشوو',
      pageBody: 'دوگمەکە دابگرە بۆ ناردنی ئەوەی لێرە پاراستووتە بۆ ئەپی زاد المسلم لەم مۆبایلەدا. هیچ شتێک بە ئینتەرنێت نانێردرێت.',
      send: 'ناردن بۆ ئەپەکە',
      empty: 'هیچ زانیارییەکی پارێزراو لەم وێبگەڕەدا نییە. دەتوانیت ئەم پەڕەیە دابخەیت و بگەڕێیتەوە بۆ ئەپەکە.',
      direct: 'بۆ گواستنەوەی زانیارییەکانت، ئەپی زاد المسلم بکەرەوە، بڕۆ بۆ ڕێکخستنەکان و «گواستنەوەی زانیارییەکانی پێشووت» هەڵبژێرە.',
      retry: 'ئەگەر ئەپەکە نەکرایەوە، دووبارە دوگمەکە دابگرە.'
    },
    ur: {
      title: 'اپنا پچھلا ڈیٹا منتقل کریں',
      body: 'پچھلے ورژن کی آپ کی تسبیحات، نشانات، ختم اور ترتیبات ابھی تک براؤزر میں محفوظ ہیں۔ انہیں ابھی منتقل کریں اور وہیں سے جاری رکھیں جہاں آپ رکے تھے۔',
      start: 'میرا ڈیٹا منتقل کریں', later: 'بعد میں', close: 'بند کریں',
      done: 'آپ کا پچھلا ڈیٹا منتقل ہو گیا۔',
      partial: 'چند بہت بڑی چیزوں کے سوا آپ کا پچھلا ڈیٹا منتقل ہو گیا۔',
      failed: 'ڈیٹا منتقل نہیں ہو سکا۔ دوبارہ کوشش کریں۔',
      noBrowser: 'پچھلے ورژن کا براؤزر نہیں ملا۔ اسے انسٹال یا فعال کریں، پھر دوبارہ کوشش کریں۔',
      settingDesc: 'پچھلے ورژن کی تسبیحات، نشانات اور ختم',
      pageBody: 'یہاں محفوظ ڈیٹا اس فون پر زاد المسلم ایپ کو بھیجنے کے لیے بٹن دبائیں۔ انٹرنیٹ پر کچھ نہیں بھیجا جاتا۔',
      send: 'ایپ کو بھیجیں',
      empty: 'اس براؤزر میں کوئی محفوظ ڈیٹا نہیں۔ آپ یہ صفحہ بند کر کے ایپ پر واپس جا سکتے ہیں۔',
      direct: 'اپنا ڈیٹا منتقل کرنے کے لیے زاد المسلم ایپ کھولیں، ترتیبات میں جائیں اور «اپنا پچھلا ڈیٹا منتقل کریں» منتخب کریں۔',
      retry: 'اگر ایپ نہیں کھلی تو بٹن دوبارہ دبائیں۔'
    }
  };
  // The first name that is one of the app's languages; Arabic otherwise.
  function pick(...names) {
    for (const name of names) {
      const code = String(name || '').toLowerCase().split('-')[0];
      if (Object.hasOwn(TEXT, code)) return code;
    }
    return 'ar';
  }
  const api = { TEXT, pick, rtl: lang => ['ar', 'ckb', 'ur'].includes(lang) };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ZadTransferText = api;
})(typeof globalThis === 'object' ? globalThis : this);
