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
    },
    hi: {
      title: 'अपना पिछला डेटा लाएँ',
      body: 'पिछले वर्शन की आपकी तस्बीह की गिनती, बुकमार्क, ख़त्म-ए-क़ुरआन और सेटिंग्स अब भी आपके ब्राउज़र में सेव हैं। इन्हें अभी यहाँ लाएँ और जहाँ रुके थे वहीं से जारी रखें।',
      start: 'मेरा डेटा लाएँ', later: 'बाद में', close: 'बंद करें',
      done: 'आपका पिछला डेटा आ गया है।',
      partial: 'आपका पिछला डेटा आ गया है, सिवाय कुछ बहुत बड़ी चीज़ों के।',
      failed: 'डेटा नहीं लाया जा सका। कृपया फिर कोशिश करें।',
      noBrowser: 'पिछला वर्शन जिस ब्राउज़र में चलता था वह नहीं मिला। उसे इंस्टॉल या चालू करें, फिर कोशिश करें।',
      settingDesc: 'पिछले वर्शन की तस्बीह, बुकमार्क और ख़त्म-ए-क़ुरआन',
      pageBody: 'यहाँ जो कुछ आपने सेव किया था उसे इसी फ़ोन के ज़ाद अल-मुस्लिम ऐप में भेजने के लिए बटन पर टैप करें। इंटरनेट पर कुछ नहीं भेजा जाता।',
      send: 'ऐप में भेजें',
      empty: 'इस ब्राउज़र में कोई सेव किया हुआ डेटा नहीं है। आप यह पेज बंद करके ऐप पर लौट सकते हैं।',
      direct: 'अपना डेटा लाने के लिए ज़ाद अल-मुस्लिम ऐप खोलें, सेटिंग्स में जाएँ और “अपना पिछला डेटा लाएँ” चुनें।',
      retry: 'अगर ऐप नहीं खुला, तो बटन पर फिर टैप करें।'
    },
    bn: {
      title: 'আগের ডেটা নিয়ে আসুন',
      body: 'আগের ভার্সনের তাসবিহর হিসাব, বুকমার্ক, খতম ও সেটিংস এখনো আপনার ব্রাউজারে সেভ আছে। এখনই নিয়ে আসুন এবং যেখানে থেমেছিলেন সেখান থেকে চালিয়ে যান।',
      start: 'আমার ডেটা আনুন', later: 'পরে', close: 'বন্ধ করুন',
      done: 'আপনার আগের ডেটা আনা হয়েছে।',
      partial: 'আপনার আগের ডেটা আনা হয়েছে, তবে খুব বড় কয়েকটি আইটেম আনা যায়নি।',
      failed: 'ডেটা আনা যায়নি। আবার চেষ্টা করুন।',
      noBrowser: 'আগের ভার্সন যে ব্রাউজারে চলত, সেটি পাওয়া যায়নি। ব্রাউজারটি ইনস্টল বা চালু করে আবার চেষ্টা করুন।',
      settingDesc: 'আগের ভার্সনের তাসবিহ, বুকমার্ক ও খতম',
      pageBody: 'এখানে যা সেভ করেছেন, তা এই ফোনের যাদ আল-মুসলিম অ্যাপে পাঠাতে বোতামটি চাপুন। ইন্টারনেটে কিছুই পাঠানো হয় না।',
      send: 'অ্যাপে পাঠান',
      empty: 'এই ব্রাউজারে কোনো ডেটা সেভ নেই। এই পৃষ্ঠা বন্ধ করে অ্যাপে ফিরে যেতে পারেন।',
      direct: 'ডেটা আনতে যাদ আল-মুসলিম অ্যাপ খুলে সেটিংসে যান এবং “আগের ডেটা নিয়ে আসুন” বেছে নিন।',
      retry: 'অ্যাপ না খুললে বোতামটি আবার চাপুন।'
    },
    id: {
      title: 'Pindahkan data lama Anda',
      body: 'Hitungan tasbih, penanda, khatam, dan pengaturan Anda dari versi sebelumnya masih tersimpan di browser. Pindahkan sekarang dan lanjutkan dari tempat Anda berhenti.',
      start: 'Pindahkan data saya', later: 'Nanti', close: 'Tutup',
      done: 'Data lama Anda sudah dipindahkan.',
      partial: 'Data lama Anda sudah dipindahkan, kecuali beberapa item yang sangat besar.',
      failed: 'Data tidak dapat dipindahkan. Silakan coba lagi.',
      noBrowser: 'Browser yang dipakai versi sebelumnya tidak ditemukan. Pasang atau aktifkan browser itu, lalu coba lagi.',
      settingDesc: 'Tasbih, penanda, dan khatam dari versi sebelumnya',
      pageBody: 'Ketuk tombol untuk mengirim data yang tersimpan di sini ke aplikasi Zad Al-Muslim di ponsel ini. Tidak ada yang dikirim lewat internet.',
      send: 'Kirim ke aplikasi',
      empty: 'Tidak ada data tersimpan di browser ini. Anda bisa menutup halaman ini dan kembali ke aplikasi.',
      direct: 'Untuk memindahkan data, buka aplikasi Zad Al-Muslim, masuk ke Pengaturan, lalu pilih “Pindahkan data lama Anda”.',
      retry: 'Jika aplikasi tidak terbuka, ketuk tombolnya lagi.'
    },
    fr: {
      title: 'Récupérer vos données précédentes',
      body: 'Vos tasbihs, signets, khatma et paramètres de la version précédente sont toujours enregistrés dans votre navigateur. Transférez-les maintenant et reprenez là où vous en étiez.',
      start: 'Transférer mes données', later: 'Plus tard', close: 'Fermer',
      done: 'Vos données précédentes ont été transférées.',
      partial: 'Vos données précédentes ont été transférées, à l\'exception de quelques éléments très volumineux.',
      failed: 'Impossible de transférer les données. Veuillez réessayer.',
      noBrowser: 'Le navigateur utilisé par la version précédente est introuvable. Installez-le ou activez-le, puis réessayez.',
      settingDesc: 'Tasbih, signets et khatma de la version précédente',
      pageBody: 'Appuyez sur le bouton pour envoyer ce que vous avez enregistré ici vers l\'application Zad Al-Muslim de ce téléphone. Rien n\'est envoyé sur Internet.',
      send: 'Envoyer vers l\'application',
      empty: 'Aucune donnée enregistrée dans ce navigateur. Vous pouvez fermer cette page et revenir à l\'application.',
      direct: 'Pour transférer vos données, ouvrez l\'application Zad Al-Muslim, allez dans les Paramètres et choisissez « Récupérer vos données précédentes ».',
      retry: 'Si l\'application ne s\'est pas ouverte, appuyez de nouveau sur le bouton.'
    },
    es: {
      title: 'Trae tus datos anteriores',
      body: 'Tus tasbihs, marcadores, jatma y ajustes de la versión anterior siguen guardados en tu navegador. Pásalos ahora y continúa donde lo dejaste.',
      start: 'Pasar mis datos', later: 'Más tarde', close: 'Cerrar',
      done: 'Tus datos anteriores ya están en la app.',
      partial: 'Tus datos anteriores ya están en la app, salvo algunos elementos muy grandes.',
      failed: 'No se pudieron pasar los datos. Inténtalo de nuevo.',
      noBrowser: 'No se encontró el navegador que usaba la versión anterior. Instálalo o actívalo e inténtalo de nuevo.',
      settingDesc: 'Tasbih, marcadores y jatma de la versión anterior',
      pageBody: 'Toca el botón para enviar lo que guardaste aquí a la app Zad Al-Muslim de este teléfono. No se envía nada por internet.',
      send: 'Enviar a la app',
      empty: 'No hay datos guardados en este navegador. Puedes cerrar esta página y volver a la app.',
      direct: 'Para pasar tus datos, abre la app Zad Al-Muslim, ve a Ajustes y elige «Trae tus datos anteriores».',
      retry: 'Si la app no se abrió, toca el botón otra vez.'
    },
    ml: {
      title: 'മുൻ ഡാറ്റ ഇവിടേക്കു മാറ്റുക',
      body: 'മുൻ പതിപ്പിലെ നിങ്ങളുടെ തസ്ബീഹ് എണ്ണം, ബുക്ക്മാർക്കുകൾ, ഖത്മ്, സെറ്റിങ്സ് എന്നിവ ഇപ്പോഴും ബ്രൗസറിലുണ്ട്. അവ ഇപ്പോൾ മാറ്റി, നിർത്തിയിടത്തുനിന്ന് തുടരുക.',
      start: 'എന്റെ ഡാറ്റ മാറ്റുക', later: 'പിന്നീട്', close: 'അടയ്ക്കുക',
      done: 'നിങ്ങളുടെ മുൻ ഡാറ്റ മാറ്റി.',
      partial: 'വളരെ വലിയ ചില ഇനങ്ങൾ ഒഴികെ നിങ്ങളുടെ മുൻ ഡാറ്റ മാറ്റി.',
      failed: 'ഡാറ്റ മാറ്റാനായില്ല. വീണ്ടും ശ്രമിക്കുക.',
      noBrowser: 'മുൻ പതിപ്പ് ഉപയോഗിച്ചിരുന്ന ബ്രൗസർ കണ്ടെത്തിയില്ല. അത് ഇൻസ്റ്റാൾ ചെയ്യുകയോ പ്രവർത്തനക്ഷമമാക്കുകയോ ചെയ്ത് വീണ്ടും ശ്രമിക്കുക.',
      settingDesc: 'മുൻ പതിപ്പിലെ തസ്ബീഹ്, ബുക്ക്മാർക്കുകൾ, ഖത്മ്',
      pageBody: 'ഇവിടെ സേവ് ചെയ്തവ ഈ ഫോണിലെ സാദുൽ മുസ്‌ലിം ആപ്പിലേക്ക് അയയ്ക്കാൻ ബട്ടൺ അമർത്തുക. ഇന്റർനെറ്റ് വഴി ഒന്നും അയയ്ക്കുന്നില്ല.',
      send: 'ആപ്പിലേക്ക് അയയ്ക്കുക',
      empty: 'ഈ ബ്രൗസറിൽ സേവ് ചെയ്ത ഡാറ്റയില്ല. ഈ പേജ് അടച്ച് ആപ്പിലേക്കു മടങ്ങാം.',
      direct: 'ഡാറ്റ മാറ്റാൻ, സാദുൽ മുസ്‌ലിം ആപ്പ് തുറന്ന് സെറ്റിങ്സിൽ പോയി “മുൻ ഡാറ്റ ഇവിടേക്കു മാറ്റുക” തിരഞ്ഞെടുക്കുക.',
      retry: 'ആപ്പ് തുറന്നില്ലെങ്കിൽ ബട്ടൺ വീണ്ടും അമർത്തുക.'
    },
    fa: {
      title: 'انتقال داده‌های پیشین شما',
      body: 'شمارش تسبیح، نشانه‌ها، ختم و تنظیمات شما از نسخهٔ پیشین هنوز در مرورگر ذخیره است. اکنون آن‌ها را منتقل کنید و از همان‌جا که بودید ادامه دهید.',
      start: 'انتقال داده‌هایم', later: 'بعداً', close: 'بستن',
      done: 'داده‌های پیشین شما منتقل شد.',
      partial: 'داده‌های پیشین شما منتقل شد، به‌جز چند مورد بسیار بزرگ.',
      failed: 'داده‌ها منتقل نشد. لطفاً دوباره امتحان کنید.',
      noBrowser: 'مرورگری که نسخهٔ پیشین با آن کار می‌کرد پیدا نشد. آن را نصب یا فعال کنید و دوباره امتحان کنید.',
      settingDesc: 'تسبیح، نشانه‌ها و ختم از نسخهٔ پیشین',
      pageBody: 'برای فرستادن آنچه اینجا ذخیره کرده‌اید به برنامهٔ زاد المسلم در همین گوشی، دکمه را بزنید. چیزی از راه اینترنت فرستاده نمی‌شود.',
      send: 'فرستادن به برنامه',
      empty: 'در این مرورگر دادهٔ ذخیره‌شده‌ای نیست. می‌توانید این صفحه را ببندید و به برنامه برگردید.',
      direct: 'برای انتقال داده‌ها، برنامهٔ زاد المسلم را باز کنید، به تنظیمات بروید و «انتقال داده‌های پیشین شما» را انتخاب کنید.',
      retry: 'اگر برنامه باز نشد، دکمه را دوباره بزنید.'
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
  const api = { TEXT, pick, rtl: lang => ['ar', 'ckb', 'ur', 'fa'].includes(lang) };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ZadTransferText = api;
})(typeof globalThis === 'object' ? globalThis : this);
