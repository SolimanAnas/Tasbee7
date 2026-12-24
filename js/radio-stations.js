const RADIO_STATIONS = [
  {
    "name": "إذاعة القرآن الكريم - مكة",
    "url": "https://backup.qurango.net/radio/maher"
  },
  {
    "name": "إذاعة القرآن الكريم - القاهرة (بث مباشر)",
    // Official public Misr Quran player: https://misrquran.gov.eg/
    "url": "https://service.webvideocore.net/CL1olYogIrDWvwqiIKK7eCxOS4PStqG9DuEjAr2ZjZQtvS3d4y9r0cvRhvS17SGN/a_7a4vuubc6mo8.m3u8",
    "fallbacks": [
      "https://radio.xecod.com/station/quran-cairo"
    ],
    "legacyUrls": [
      "https://stream.radiojar.com/8s5u5tpdtwzuv"
    ]
  },
  {
    "name": "إذاعة القرآن الكريم - الشارقة",
    "url": "https://l3.itworkscdn.net/smcquranlive/quranradiolive/icecast.audio",
    "fallbacks": [
      "https://svs.itworkscdn.net/smcquranlive/quranradiolive/icecast.audio",
      "https://quran-stream-proxy.solimananas2012.workers.dev/smcquranlive/quranradiolive/playlist.m3u8",
      "https://svs.itworkscdn.net/smcquranlive/quranradiolive/playlist.m3u8"
    ]
  },
  {
    "name": "-الإذاعة العامة - اذاعة متنوعة لمختلف القراء",
    "url": "https://backup.qurango.net/radio/mix"
  },
  {
    "name": "إذاعة مصطفى إسماعيل",
    "url": "https://backup.qurango.net/radio/mustafa_ismail"
  },
  {
    "name": "إذاعة -تلاوات خاشعة-",
    "url": "https://backup.qurango.net/radio/salma"
  },
  {
    "name": "إذاعة الرقية الشرعية",
    "url": "https://backup.qurango.net/radio/roqiah"
  },
  {
    "name": "أذكار الصباح",
    "url": "https://backup.qurango.net/radio/athkar_sabah"
  },
  {
    "name": "أذكار المساء",
    "url": "https://backup.qurango.net/radio/athkar_masa"
  },
  {
    "name": "إذاعة ---سورة البقرة - لعدد من القراء---",
    "url": "https://backup.qurango.net/radio/albaqarah"
  },
  {
    "name": "-تراتيل قصيرة متميزة-",
    "url": "https://backup.qurango.net/radio/tarateel"
  },
  {
    "name": "إذاعة عبدالباسط عبدالصمد (ترتيل)",
    "url": "https://backup.qurango.net/radio/abdulbasit_abdulsamad"
  },
  {
    "name": "إذاعة محمد صديق المنشاوي (تجويد)",
    "url": "https://backup.qurango.net/radio/mohammed_siddiq_alminshawi_mojawwad"
  },
  {
    "name": "إذاعة محمود خليل الحصري (ترتيل)",
    "url": "https://backup.qurango.net/radio/mahmoud_khalil_alhussary"
  },
  {
    "name": "إذاعة محمود خليل الحصري (تجويد)",
    "url": "https://backup.qurango.net/radio/mahmoud_khalil_alhussary_mojawwad"
  },
  {
    "name": "إذاعة محمود علي البنا (تجويد)",
    "url": "https://backup.qurango.net/radio/mahmoud_ali__albanna_mojawwad"
  },
  {
    "name": "إذاعة محمد الطبلاوي",
    "url": "https://backup.qurango.net/radio/mohammad_altablaway"
  },
  {
    "name": "إذاعة أحمد نعينع",
    "url": "https://backup.qurango.net/radio/ahmad_nauina"
  },
  {
    "name": "إذاعة عبدالرحمن السديس",
    "url": "https://backup.qurango.net/radio/abdulrahman_alsudaes"
  },
  {
    "name": "إذاعة ماهر المعيقلي",
    "url": "https://backup.qurango.net/radio/maher"
  },
  {
    "name": "إذاعة ياسر الدوسري",
    "url": "https://backup.qurango.net/radio/yasser_aldosari"
  },
  {
    "name": "إذاعة محمد أيوب - قراءة مميزة",
    "url": "https://backup.qurango.net/radio/ayyoub2"
  },
  {
    "name": "إذاعة صلاح البدير",
    "url": "https://backup.qurango.net/radio/salah_albudair"
  },
  {
    "name": "إذاعة عبدالمحسن القاسم",
    "url": "https://backup.qurango.net/radio/abdulmohsen_alqasim"
  },
  {
    "name": "إذاعة علي بن عبدالرحمن الحذيفي",
    "url": "https://backup.qurango.net/radio/ali_alhuthaifi"
  },
  {
    "name": "إذاعة عبدالله المطرود",
    "url": "https://backup.qurango.net/radio/abdullah_almattrod"
  },
  {
    "name": "إذاعة محمد اللحيدان",
    "url": "https://backup.qurango.net/radio/mohammed_allohaidan"
  },
  {
    "name": "إذاعة مصطفى اللاهوني",
    "url": "https://backup.qurango.net/radio/mustafa_allahoni"
  },
  {
    "name": "إذاعة شيخ أبو بكر الشاطري",
    "url": "https://backup.qurango.net/radio/shaik_abu_bakr_al_shatri"
  },
  {
    "name": "إذاعة مشاري العفاسي",
    "url": "https://backup.qurango.net/radio/mishary_alafasi"
  },
  {
    "name": "إذاعة أحمد العجمي",
    "url": "https://backup.qurango.net/radio/ahmad_alajmy"
  },
  {
    "name": "إذاعة ناصر القطامي",
    "url": "https://backup.qurango.net/radio/nasser_alqatami"
  },
  {
    "name": "إذاعة وليد النائحي",
    "url": "https://backup.qurango.net/radio/waleed_alnaehi"
  },
  {
    "name": "إذاعة صلاح بو خاطر",
    "url": "https://backup.qurango.net/radio/slaah_bukhatir"
  },
  {
    "name": "إذاعة صلاح الهاشم",
    "url": "https://backup.qurango.net/radio/salah_alhashim"
  },
  {
    "name": "إذاعة يوسف الشويعي",
    "url": "https://backup.qurango.net/radio/yousef_alshoaey"
  },
  {
    "name": "إذاعة بندر بليلة",
    "url": "https://backup.qurango.net/radio/bandar_balilah"
  },
  {
    "name": "إذاعة فارس عباد",
    "url": "https://backup.qurango.net/radio/fares_abbad"
  },
  {
    "name": "أحمد طالب بن حميد",
    "url": "https://backup.qurango.net/radio/a_binhameed"
  },
  {
    "name": "إذاعة عبدالبارئ الثبيتي",
    "url": "https://backup.qurango.net/radio/abdelbari_altoubayti"
  },
  {
    "name": "إذاعة أحمد صابر",
    "url": "https://backup.qurango.net/radio/ahmad_saber"
  },
  {
    "name": "إذاعة محمد عبدالكريم",
    "url": "https://backup.qurango.net/radio/mohammad_abdullkarem"
  },
  {
    "name": "إذاعة عبدالعزيز الأحمد",
    "url": "https://backup.qurango.net/radio/abdul_aziz_alahmad"
  },
  {
    "name": "إذاعة عبدالمحسن العبيكان",
    "url": "https://backup.qurango.net/radio/abdulmohsin_alobaikan"
  },
  {
    "name": "إذاعة عبدالرشيد صوفي",
    "url": "https://backup.qurango.net/radio/abdulrasheed_soufi_khalaf"
  },
  {
    "name": "إذاعة عبدالرشيد صوفي رواية السوسي",
    "url": "https://backup.qurango.net/radio/abdulrasheed_soufi_assosi"
  },
  {
    "name": "إذاعة مفتاح السلطني (الدوري عن أبي عمرو)",
    "url": "https://backup.qurango.net/radio/muftah_alsaltany_aldori_an_abi_amr "
  },
  {
    "name": "إذاعة مفتاح السلطني (الدوري)",
    "url": "https://backup.qurango.net/radio/muftah_alsaltany_aldorai"
  },
  {
    "name": "إذاعة مفتاح السلطني (ابن ذكوان عن ابن عامر)",
    "url": "https://backup.qurango.net/radio/muftah_alsaltany_ibn_thakwan_an_ibn_amr"
  },
  {
    "name": "إذاعة محمد عبدالحكيم سعيد العبدالله (البزي)",
    "url": "https://backup.qurango.net/radio/mohammad_alabdullah_albizi"
  },
  {
    "name": "إذاعة محمد عبدالحكيم سعيد العبدالله (الدوري)",
    "url": "https://backup.qurango.net/radio/mohammad_alabdullah_aldorai"
  },
  {
    "name": "إذاعة ناصر الماجد",
    "url": "https://backup.qurango.net/radio/nasser_almajed"
  },
  {
    "name": "إذاعة هيثم الجدعاني",
    "url": "https://backup.qurango.net/radio/hitham_aljadani"
  },
  {
    "name": "إذاعة خالد الجليل",
    "url": "https://backup.qurango.net/radio/khalid_aljileel"
  },
  {
    "name": "إذاعة معيض الحارثي",
    "url": "https://backup.qurango.net/radio/moeedh_alharthi"
  },
  {
    "name": "إذاعة زكي داغستاني",
    "url": "https://backup.qurango.net/radio/zaki_daghistani"
  },
  {
    "name": "إذاعة شيرزاد عبدالرحمن طاهر",
    "url": "https://backup.qurango.net/radio/shirazad_taher"
  },
  {
    "name": "إذاعة أكرم العلاقمي",
    "url": "https://backup.qurango.net/radio/akram_alalaqmi"
  },
  {
    "name": "إذاعة إدريس أبكر",
    "url": "https://backup.qurango.net/radio/idrees_abkr"
  },
  {
    "name": "إذاعة الزين محمد أحمد",
    "url": "https://backup.qurango.net/radio/alzain_mohammad_ahmad"
  },
  {
    "name": "إذاعة القارئ ياسين",
    "url": "https://backup.qurango.net/radio/alqaria_yassen"
  },
  {
    "name": "إذاعة عمر القزابري",
    "url": "https://backup.qurango.net/radio/omar_alqazabri"
  },
  {
    "name": "إذاعة نعمة الحسان",
    "url": "https://backup.qurango.net/radio/neamah_alhassan"
  },
  {
    "name": "إذاعة يحيى حوا",
    "url": "https://backup.qurango.net/radio/yahya_hawwa"
  },
  {
    "name": "إذاعة محمد صالح عالم شاه",
    "url": "https://backup.qurango.net/radio/mohammad_saleh_alim_shah"
  },
  {
    "name": "إذاعة مصطفى رعد العزاوي",
    "url": "https://backup.qurango.net/radio/mustafa_raad_alazawy"
  },
  {
    "name": "إذاعة ماهر شخاشيرو",
    "url": "https://backup.qurango.net/radio/maher_shakhashero"
  },
  {
    "name": "إذاعة خالد المهنا",
    "url": "https://backup.qurango.net/radio/khalid_almohana"
  },
  {
    "name": "إذاعة موسى بلال",
    "url": "https://backup.qurango.net/radio/mousa_bilal"
  },
  {
    "name": "إذاعة عبدالله الكندري",
    "url": "https://backup.qurango.net/radio/abdullah_alkandari"
  },
  {
    "name": "إذاعة محمد عثمان خان",
    "url": "https://backup.qurango.net/radio/mohammed_osman_khan"
  },
  {
    "name": "إذاعة الدوكالي محمد العالم",
    "url": "https://backup.qurango.net/radio/addokali_mohammad_alalim"
  },
  {
    "name": "إذاعة الفاتح محمد الزبير",
    "url": "https://backup.qurango.net/radio/alfateh_alzubair"
  },
  {
    "name": "إذاعة طارق عبدالغني دعوب",
    "url": "https://backup.qurango.net/radio/tareq_abdulgani_daawob"
  },
  {
    "name": "إذاعة أحمد ديبان",
    "url": "https://backup.qurango.net/radio/ahmad_deban"
  },
  {
    "name": "إذاعة محمد الأمين قنيوة",
    "url": "https://backup.qurango.net/radio/qeniwa"
  },
  {
    "name": "عبدالعزيز سحيم",
    "url": "https://backup.qurango.net/radio/a_sheim"
  },
  {
    "name": "إذاعة خالد عبدالكافي",
    "url": "https://backup.qurango.net/radio/khalid_abdulkafi"
  },
  {
    "name": "إذاعة محمود الشيمي",
    "url": "https://backup.qurango.net/radio/mahmood_alsheimy"
  },
  {
    "name": "إذاعة صابر عبدالحكم",
    "url": "https://backup.qurango.net/radio/saber_abdulhakm"
  },
  {
    "name": "إذاعة سيد رمضان",
    "url": "https://backup.qurango.net/radio/sayeed_ramadan"
  },
  {
    "name": "إذاعة سهل ياسين",
    "url": "https://backup.qurango.net/radio/sahl_yassin"
  },
  {
    "name": "إذاعة توفيق الصايغ",
    "url": "https://backup.qurango.net/radio/tawfeeq_assayegh"
  },
  {
    "name": "إذاعة جمال شاكر عبدالله",
    "url": "https://backup.qurango.net/radio/jamal_shaker_abdullah"
  },
  {
    "name": "إذاعة علي حجاج السويسي",
    "url": "https://backup.qurango.net/radio/ali_hajjaj_alsouasi"
  },
  {
    "name": "إذاعة عماد زهير حافظ",
    "url": "https://backup.qurango.net/radio/emad_hafez"
  },
  {
    "name": "إذاعة هاني الرفاعي",
    "url": "https://backup.qurango.net/radio/hani_arrifai"
  },
  {
    "name": "إذاعة محمود الرفاعي",
    "url": "https://backup.qurango.net/radio/mahmood_al_rifai"
  },
  {
    "name": "إذاعة محمد رشاد الشريف",
    "url": "https://backup.qurango.net/radio/mohammad_rashad_alshareef"
  },
  {
    "name": "إذاعة أحمد خضر الطرابلسي",
    "url": "https://backup.qurango.net/radio/ahmad_khader_altarabulsi"
  },
  {
    "name": "إذاعة أحمد الطرابلسي",
    "url": "https://backup.qurango.net/radio/ahmed_altrabulsi"
  },
  {
    "name": "إذاعة أحمد خليل شاهين",
    "url": "https://backup.qurango.net/radio/ahmad_shaheen"
  },
  {
    "name": "أذاعة محمد أبوسنينة",
    "url": "https://backup.qurango.net/radio/sneineh"
  },
  {
    "name": "إذاعة --تفسير القران الكريم--",
    "url": "https://backup.qurango.net/radio/tafseer"
  },
  {
    "name": "تفسير القران الكريم-الخلاصة من تفسير الطبري",
    "url": "https://backup.qurango.net/radio/tabri"
  },
  {
    "name": "المختصر في تفسير القرآن الكريم",
    "url": "https://backup.qurango.net/radio/mukhtasartafsir"
  },
  {
    "name": "تفسير غريب القرآن",
    "url": "https://backup.qurango.net/radio/gareeb-quran"
  },
  {
    "name": "المختصر في السيرة النبوية",
    "url": "https://backup.qurango.net/radio/almukhtasar_fi_alsiyra"
  },
  {
    "name": "***قصص الأنبياء***",
    "url": "https://backup.qurango.net/radio/alanbiya"
  },
  {
    "name": "---إذاعة صور من حياة الصحابة والتابعين رضوان الله عليهم---",
    "url": "https://backup.qurango.net/radio/sahabah"
  },
  {
    "name": "رياض الصالحين",
    "url": "https://backup.qurango.net/radio/riyad"
  },
  {
    "name": "صحيح البخاري",
    "url": "https://backup.qurango.net/radio/saheh-bokharee"
  },
  {
    "name": "كتاب الاختيارات الفقهية في مسائل العبادات والمعاملات",
    "url": "https://backup.qurango.net/radio/alaikhtiarat_alfiqhayh_bin_baz"
  },
  {
    "name": "فضل شهر رمضان",
    "url": "https://backup.qurango.net/radio/ramadan"
  },
  {
    "name": "إذاعة الفتاوى العامة",
    "url": "https://backup.qurango.net/radio/fatwa"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الأوردية - عبدالباسط عبدالصمد",
    "url": "https://backup.qurango.net/radio/translation_quran_urdu_basit"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الأوردية - السديس والشريم",
    "url": "https://backup.qurango.net/radio/translation_quran_urdu_sds_shur"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الأوردية - المنشاوي",
    "url": "https://backup.qurango.net/radio/translation_quran_urdu_minsh"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الإنجليزية - عبدالباسط عبدالصمد",
    "url": "https://backup.qurango.net/radio/translation_quran_english_basit"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الإنجليزية - عبدالله بصفر",
    "url": "https://backup.qurango.net/radio/translation_quran_english_bsfr"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الإنجليزية -ترجمة والك-",
    "url": "https://backup.qurango.net/radio/translation_quran_english_walk_basit"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الفرنسية",
    "url": "https://backup.qurango.net/radio/translation_quran_french"
  },
  {
    "name": "ترجمة معاني القرآن باللغة البرتغالية",
    "url": "https://backup.qurango.net/radio/translation_quran_portuguese"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الفارسية",
    "url": "https://backup.qurango.net/radio/translation_quran_farsi"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الألبانية",
    "url": "https://backup.qurango.net/radio/translation_quran_albanian"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الأمازيغية",
    "url": "https://backup.qurango.net/radio/translation_quran_tamazight"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الهوسا",
    "url": "https://backup.qurango.net/radio/Translation_Quran_Hausa"
  },
  {
    "name": "ترجمة معاني القرآن باللغة المجرية",
    "url": "https://backup.qurango.net/radio/translation_quran_hungarian"
  },
  {
    "name": "إذاعة تكبيرات العيد",
    "url": "https://qurango.net/radio/eid"
  },
  {
    "name": "آيات السكينة",
    "url": "https://qurango.net/radio/sakeenah"
  },
  {
    "name": "سورة الملك",
    "url": "https://qurango.net/radio/Surah_Al-Mulk"
  },
  {
    "name": "إذاعة عبدالباسط عبدالصمد (تجويد)",
    "url": "https://qurango.net/radio/abdulbasit_abdulsamad_mojawwad"
  },
  {
    "name": "إذاعة عبدالباسط عبدالصمد (ورش)",
    "url": "https://qurango.net/radio/abdulbasit_abdulsamad_warsh"
  },
  {
    "name": "إذاعة محمد صديق المنشاوي (ترتيل)",
    "url": "https://qurango.net/radio/mohammed_siddiq_alminshawi"
  },
  {
    "name": "إذاعة محمود خليل الحصري (ورش)",
    "url": "https://qurango.net/radio/mahmoud_khalil_alhussary_warsh"
  },
  {
    "name": "إذاعة محمود علي البنا (ترتيل)",
    "url": "https://qurango.net/radio/mahmoud_ali__albanna"
  },
  {
    "name": "إذاعة سعود الشريم",
    "url": "https://qurango.net/radio/saud_alshuraim"
  },
  {
    "name": "إذاعة علي جابر",
    "url": "https://qurango.net/radio/ali_jaber"
  },
  {
    "name": "إذاعة محمد أيوب",
    "url": "https://qurango.net/radio/mohammed_ayyub"
  },
  {
    "name": "إذاعة سعد الغامدي",
    "url": "https://qurango.net/radio/saad_alghamdi"
  },
  {
    "name": "إذاعة علي الحذيفي (قالون)",
    "url": "https://qurango.net/radio/ali_alhuthaifi_qalon"
  },
  {
    "name": "إذاعة عبدالله عواد الجهني",
    "url": "https://qurango.net/radio/abdullah_aljohany"
  },
  {
    "name": "إذاعة عبدالله بصفر",
    "url": "https://qurango.net/radio/abdullah_basfer"
  },
  {
    "name": "إذاعة عبدالله خياط",
    "url": "https://qurango.net/radio/abdullah_khayyat"
  },
  {
    "name": "إذاعة عبدالمحسن الحارثي",
    "url": "https://qurango.net/radio/abdulmohsin_alharthy"
  },
  {
    "name": "إذاعة محمد جبريل",
    "url": "https://qurango.net/radio/mohammed_jibreel"
  },
  {
    "name": "هزاع البلوشي",
    "url": "https://qurango.net/radio/hazza"
  },
  {
    "name": "إذاعة إبراهيم الأخضر",
    "url": "https://qurango.net/radio/ibrahim_alakdar"
  },
  {
    "name": "إذاعة أحمد الحواشي",
    "url": "https://qurango.net/radio/ahmad_alhawashi"
  },
  {
    "name": "إذاعة خالد القحطاني",
    "url": "https://qurango.net/radio/khaled_alqahtani"
  },
  {
    "name": "إذاعة خليفة الطنيجي",
    "url": "https://qurango.net/radio/khalifa_altunaiji"
  },
  {
    "name": "إذاعة ياسر القرشي",
    "url": "https://qurango.net/radio/yasser_alqurashi"
  },
  {
    "name": "إذاعة ياسر المزروعي",
    "url": "https://qurango.net/radio/yasser_almazroyee"
  },
  {
    "name": "إذاعة ناصر العصفور",
    "url": "https://qurango.net/radio/nasser_alosfor"
  },
  {
    "name": "إذاعة عادل الكلباني",
    "url": "https://qurango.net/radio/adel_alkhalbany"
  },
  {
    "name": "إذاعة محمد عبدالكريم الأصبهاني",
    "url": "https://qurango.net/radio/mohammad_abdullkarem_alasbahani"
  },
  {
    "name": "إذاعة عبدالرحمن الماجد",
    "url": "https://qurango.net/radio/abdulrahman_almajed"
  },
  {
    "name": "إذاعة ماجد الزامل",
    "url": "https://qurango.net/radio/majed_alzamel"
  },
  {
    "name": "بدر التركي",
    "url": "https://qurango.net/radio/bader"
  },
  {
    "name": "إذاعة عبدالله الموسى",
    "url": "https://qurango.net/radio/abdullah_almousa"
  },
  {
    "name": "إذاعة عبدالله الخلف",
    "url": "https://qurango.net/radio/abdullah_alkhalaf"
  },
  {
    "name": "صالح الهبدان",
    "url": "https://qurango.net/radio/saleh_alhabdan"
  },
  {
    "name": "عبدالله البعيجان",
    "url": "https://qurango.net/radio/buajan"
  },
  {
    "name": "إذاعة جمعان العصيمي",
    "url": "https://qurango.net/radio/jamaan_alosaimi"
  },
  {
    "name": "إذاعة ابراهيم الدوسري",
    "url": "https://qurango.net/radio/ibrahim_aldosari"
  },
  {
    "name": "إذاعة العيون الكوشي",
    "url": "https://qurango.net/radio/aloyoon_alkoshi"
  },
  {
    "name": "حاتم فريد الواعر",
    "url": "https://qurango.net/radio/hatem_fareed_alwaer"
  },
  {
    "name": "إذاعة يوسف بن نوح أحمد",
    "url": "https://qurango.net/radio/yousef_bin_noah_ahmad"
  },
  {
    "name": "إذاعة عادل ريان",
    "url": "https://qurango.net/radio/adel_ryyan"
  },
  {
    "name": "إذاعة نبيل الرفاعي",
    "url": "https://qurango.net/radio/nabil_al_rifay"
  },
  {
    "name": "إذاعة أحمد عامر",
    "url": "https://qurango.net/radio/ahmed_amer"
  },
  {
    "name": "إذاعة عبدالرحمن الشحات",
    "url": "https://qurango.net/radio/a_alshahhat"
  },
  {
    "name": "في ظلال السيرة النبوية - 400 حلقة عن سيرة نبينا محمد صلى الله عليه وسلم",
    "url": "https://qurango.net/radio/fi_zilal_alsiyra"
  },
  {
    "name": "صحيح مسلم",
    "url": "https://qurango.net/radio/saheh-muslim"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الألمانية",
    "url": "https://qurango.net/radio/translation_quran_german"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الإسبانية",
    "url": "https://qurango.net/radio/translation_quran_spanish_afs"
  },
  {
    "name": "ترجمة معاني القرآن باللغة التركية",
    "url": "https://qurango.net/radio/translation_quran_turkish"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الروسية",
    "url": "https://qurango.net/radio/translation_quran_Russia"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الصينية",
    "url": "https://qurango.net/radio/translation_quran_chinese"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الكردية",
    "url": "https://qurango.net/radio/translation_quran_kurdish"
  },
  {
    "name": "ترجمة معاني القرآن باللغة البوسنية",
    "url": "https://qurango.net/radio/translation_quran_bosnia"
  },
  {
    "name": "ترجمة معاني القرآن باللغة الكورية",
    "url": "https://qurango.net/radio/translation_quran_Korean"
  },
  {
    "name": "ترجمة معاني القرآن باللغة اليونانية",
    "url": "https://qurango.net/radio/translation_quran_greek"
  }
];
