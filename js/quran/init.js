    // ========== PAGE TURN AND BOUNDED PINCH ==========
    let pageTurnAudio = null;
    let pageTurnSound = null;
    function playPageTurnSound() {
      if (!pageTurnSoundEnabled || isPlaying || document.querySelector('.tp-rec-dot.recording')) return;
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        pageTurnAudio ||= new Audio();
        const ctx = pageTurnAudio;
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        if (!pageTurnSound) {
          const samples = Math.ceil(ctx.sampleRate * 0.18);
          pageTurnSound = ctx.createBuffer(1, samples, ctx.sampleRate);
          const data = pageTurnSound.getChannelData(0);
          for (let i = 0; i < samples; i++) {
            const t = i / samples;
            const flutter = 0.68 + 0.32 * Math.cos(2 * Math.PI * 3 * t);
            data[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t) ** 1.6 * flutter;
          }
        }
        const strip = ctx.createBufferSource();
        strip.buffer = pageTurnSound;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1450, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(780, ctx.currentTime + 0.18);
        filter.Q.value = 0.8;
        const volume = ctx.createGain();
        volume.gain.value = 0.13;
        strip.connect(filter).connect(volume).connect(ctx.destination);
        strip.start();
      } catch { /* A sound device is optional; the turn still works. */ }
    }

    // Keep the calibrated scan at its reading fit even if a pinch begins
    // over a label, toolbar or sheet. Safari may ignore viewport zoom limits.
    // Do not stop propagation: the two framed editions still receive their
    // dedicated border-removal gesture on the page itself.
    const blockBrowserPinch = e => {
      if (e.touches?.length > 1 && e.cancelable) e.preventDefault();
    };
    document.addEventListener('touchstart', blockBrowserPinch, {capture:true, passive:false});
    document.addEventListener('touchmove', blockBrowserPinch, {capture:true, passive:false});
    for (const type of ['gesturestart', 'gesturechange']) {
      document.addEventListener(type, e => { if (e.cancelable) e.preventDefault(); }, {passive:false});
    }

    function setupPageGestures(frame) {
      let swipe = null;
      let pinch = null;
      let preview = null;
      let previewPage = 0;
      let busy = false;
      let dragged = false;
      let suppressClickUntil = 0;
      const source = document.getElementById('mushafContainer');
      const pageImg = document.getElementById('pageImg');
      const distance = touches => Math.hypot(touches[1].clientX - touches[0].clientX, touches[1].clientY - touches[0].clientY);
      const desktop = () => window.innerWidth >= 700;
      const atPage = dx => {
        const step = desktop() && dualPage ? 2 : 1;
        return Math.min(604, Math.max(1, currentPage + (dx > 0 ? step : -step)));
      };

      function resetVisuals() {
        frame.classList.remove('mushaf-settling');
        frame.style.removeProperty('--mushaf-drag-x');
        frame.style.removeProperty('--mushaf-preview-x');
        preview?.remove();
        preview = null;
        previewPage = 0;
      }

      function preparePreview(target, direction) {
        if (previewPage === target || (desktop() && dualPage)) return;
        preview?.remove();
        const variant = getVariantInfo(currentMushafVariant);
        preview = document.createElement('div');
        preview.className = 'mushaf-swipe-preview';
        preview.toggleAttribute('data-opening-scan', target <= 2);
        preview.setAttribute('aria-hidden', 'true');
        preview.style.setProperty(direction > 0 ? '--mushaf-shadow-right' : '--mushaf-shadow-left', '0px');
        const crop = document.createElement('div');
        crop.className = 'mushaf-container';
        crop.style.transform = source.style.transform;
        const img = pageImg.cloneNode(false);
        img.removeAttribute('id');
        img.alt = '';
        img.style.opacity = '1';
        img.src = getImagePath(currentMushafVariant, String(target).padStart(3, '0'), variant.ext);
        crop.appendChild(img);
        preview.appendChild(crop);
        frame.appendChild(preview);
        previewPage = target;
      }

      function paint(dx, direction, width) {
        frame.style.setProperty('--mushaf-drag-x', dx + 'px');
        frame.style.setProperty('--mushaf-preview-x', (dx - direction * width) + 'px');
      }

      function settle(advance) {
        const current = swipe;
        swipe = null;
        if (!current || !current.direction) return;
        const width = frame.clientWidth;
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const animated = !reduced && dragged;
        const direction = current.direction;
        const target = current.target;
        const startPage = current.page;
        dragged = false;
        if (advance) playPageTurnSound();
        if (!animated) {
          resetVisuals();
          if (advance && currentPage === startPage) goToPage(target);
          return;
        }
        busy = true;
        frame.classList.add('mushaf-settling');
        paint(advance ? direction * width : 0, direction, width);
        setTimeout(() => {
          if (!advance || currentPage !== startPage) {
            resetVisuals();
            busy = false;
            return;
          }
          goToPage(target);
          if (!preview || !pageImg.decode) {
            resetVisuals();
            busy = false;
            return;
          }
          // Hold the incoming scan over the page until the real image is decoded.
          let cleared = false;
          const done = () => {
            if (cleared) return;
            cleared = true;
            resetVisuals();
            busy = false;
          };
          pageImg.decode().then(done, done);
          setTimeout(done, 400);
        }, 225);
      }

      function startPinch(e) {
        cancelAyahLongPress();
        settle(false);
        pinch = { distance: distance(e.touches), applied: false };
        suppressClickUntil = performance.now() + 350;
        if (e.cancelable) e.preventDefault();
      }

      frame.addEventListener('touchstart', e => {
        if (busy || (desktop() && fitWidth) || e.target.closest('button,input,.dual-page-label')) return;
        if (e.touches.length === 2) { startPinch(e); return; }
        if (e.touches.length !== 1) return;
        const touch = e.touches[0];
        swipe = {x: touch.clientX, y: touch.clientY, page: currentPage, time: performance.now(), direction: 0, target: currentPage};
        dragged = false;
      }, {passive:false});

      frame.addEventListener('touchmove', e => {
        if (e.touches.length === 2) {
          if (!pinch) startPinch(e);
          const diff = distance(e.touches) - pinch.distance;
          if (!pinch.applied && Math.abs(diff) > 22 && !(desktop() && (fitWidth || dualPage))) {
            pinch.applied = true;
            if (currentPage > 2 && (currentMushafVariant === 'mushaf-borderd' || currentMushafVariant === 'mushaf-green')) setBorderZoom(diff > 0);
            suppressClickUntil = performance.now() + 350;
          }
          if (e.cancelable) e.preventDefault();
          return;
        }
        if (busy || pinch || !swipe || e.touches.length !== 1) return;
        const touch = e.touches[0];
        const dx = touch.clientX - swipe.x;
        const dy = touch.clientY - swipe.y;
        if (Math.abs(dx) < 10 && !dragged) return;
        if (!dragged && Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) { swipe = null; return; }
        if (!dragged && Math.abs(dx) <= Math.abs(dy) * 1.2) return;
        if (e.cancelable) e.preventDefault();
        dragged = true;
        const direction = dx < 0 ? -1 : 1;
        const target = atPage(dx);
        swipe.direction = direction;
        swipe.target = target;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const width = frame.clientWidth;
        if (target !== currentPage) preparePreview(target, direction);
        else { preview?.remove(); preview = null; previewPage = 0; }
        const shift = target === currentPage ? dx * 0.14 : Math.max(-width, Math.min(width, dx));
        paint(shift, direction, width);
      }, {passive:false});

      frame.addEventListener('touchend', e => {
        if (pinch) {
          suppressClickUntil = performance.now() + 350;
          if (e.touches.length === 0) pinch = null;
          swipe = null;
          return;
        }
        if (!swipe || !dragged) { swipe = null; return; }
        suppressClickUntil = performance.now() + 350;
        const dx = e.changedTouches[0].clientX - swipe.x;
        const threshold = Math.min(100, Math.max(55, frame.clientWidth * 0.19));
        const flick = Math.abs(dx) > 30 && Math.abs(dx) / Math.max(1, performance.now() - swipe.time) > 0.55;
        settle(atPage(dx) !== currentPage && Math.sign(dx) === swipe.direction && (Math.abs(dx) >= threshold || flick));
      }, {passive:true});

      frame.addEventListener('touchcancel', () => { pinch = null; settle(false); }, {passive:true});
      frame.addEventListener('click', e => {
        if (performance.now() < suppressClickUntil) { e.preventDefault(); e.stopImmediatePropagation(); }
      }, true);
    }

    // ========== KEYBOARD NAV (desktop) ==========
    document.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      const step = (dualPage && window.innerWidth >= 700) ? 2 : 1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); goToPage(currentPage - step); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); goToPage(currentPage + step); }
    });

    // ========== WINDOW INITIALIZATION ==========
    window.onload = function () {
      const imgCont = document.getElementById('mushafContainer');
      let pressTimerCont = null;
      imgCont.addEventListener('touchstart', (e) => {
        if(e.touches.length !== 1 || e.target.classList.contains('ayah-highlight')) {
          clearTimeout(pressTimerCont);
          return;
        }
        pressTimerCont = setTimeout(() => { showGeneralMenu(); e.preventDefault(); }, 600);
      });
      imgCont.addEventListener('touchend', () => clearTimeout(pressTimerCont));
      imgCont.addEventListener('touchmove', () => clearTimeout(pressTimerCont));
      imgCont.addEventListener('touchcancel', () => clearTimeout(pressTimerCont));

      setupPageGestures(document.getElementById('pageFrame'));
      imgCont.addEventListener('contextmenu', (e) => {
        if(e.target.classList.contains('ayah-highlight')) return;
        e.preventDefault(); showGeneralMenu();
      });

      if (typeof totalPages === 'undefined') window.totalPages = 604;
      if (typeof SURAH_MAP === 'undefined') window.SURAH_MAP = [];
      if (typeof JUZ_START_PAGES === 'undefined') window.JUZ_START_PAGES = [1,22,42,62,82,102,121,142,162,182,201,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,582];
      if (typeof getCurrentSurah === 'undefined') window.getCurrentSurah = function () { return null; };
      if (typeof getCurrentJuz === 'undefined') window.getCurrentJuz = function () { return null; };
      if (typeof updateMeta === 'undefined') window.updateMeta = function () { };

      const savedColorTheme = localStorage.getItem('quranColorTheme') || 'golden';
      document.body.setAttribute('data-color-theme', savedColorTheme);
      // The shared reader must not install a second, competing swipe handler.
      window.__quranCustomGestures = true;
      if (typeof commonInit === 'function') commonInit();

      updateVariantUI();
      checkDailyResetKhatma();

      // Load coordinate sources, then render
      Promise.all([
        initDatabase(),
        initMedinaCoords()
      ]).then(() => {
        updateContent();
      }).catch(() => {
        updateContent();
      });

      // Keep the audio player width in sync with the rendered Mushaf.
      const ro = new ResizeObserver(syncPlayerWidth);
      const imgEl = document.getElementById('pageImg');
      if (imgEl) ro.observe(imgEl);
      window.addEventListener('resize', syncPlayerWidth);
      document.addEventListener('orientationchange', () => setTimeout(syncPlayerWidth, 300));

      expandedReciterSelect.value = currentReciter;
      updateReciterUI();
      updateDesktopNavButtons();
      dlInit();

      // Backdrop click closes sheets
      document.getElementById('contextSheetBackdrop').addEventListener('click', closeContextMenu);
      document.getElementById('audioSheetBackdrop').addEventListener('click', closeAudioExpanded);
      document.getElementById('tafsirSheetBackdrop').addEventListener('click', closeTafsirModal);

      setupSheetDragClose(contextSheet);
      setupSheetDragClose(document.getElementById('tafsirModal'));
      setupSheetDragClose(expandedSheet);

      // Back-button interception for modals (Android / browser back)
      history.pushState({ quran: true }, '');
      window.addEventListener('popstate', () => {
        if (dismissQuranDialog()) {
          history.pushState({ quran: true }, '');
          return;
        }
        // If tasmee pro panel is open, close it
        const proPanel = document.getElementById('tasmeeProPanel');
        if (proPanel && proPanel.style.display !== 'none') {
          if (typeof closeTasmeePro === 'function') closeTasmeePro();
          history.pushState({ quran: true }, '');
          return;
        }
        // If tasmee setup sheet is open, close it
        const setupSheet = document.getElementById('tasmeeSetupSheet');
        if (setupSheet && setupSheet.classList.contains('visible')) {
          if (typeof closeTasmeeSetup === 'function') closeTasmeeSetup();
          history.pushState({ quran: true }, '');
          return;
        }
        // If any modal overlay is open, close it
        const openModal = document.querySelector('.modal-overlay.active');
        if (openModal) {
          openModal.classList.remove('active');
          history.pushState({ quran: true }, '');
          return;
        }
        // If any sheet is open, close it
        const openSheet = document.querySelector('.audio-expanded-sheet.visible, .bottom-sheet.active');
        if (openSheet) {
          openSheet.classList.remove('visible', 'active');
          history.pushState({ quran: true }, '');
          return;
        }
        // Keep one guard entry so cancel never leaves the reader.
        history.pushState({ quran: true }, '');
        requestQuranExit();
      });
    };

    let quranExitPending = false;
    function dismissQuranDialog() {
      const dialog = document.querySelector('.app-dlg-back:not(.out)');
      if (!dialog) return quranExitPending;
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
      return true;
    }

    function requestQuranExit() {
      if (dismissQuranDialog()) return;
      if (!window.AppDialog) return;
      const language = window.I18n?.getLang?.() || localStorage.getItem('zad_lang') || 'ar';
      const copy = {
        ar: ['تقبل الله منا ومنكم', 'هل أنهيت قراءتك؟', 'نعم', 'لا'],
        en: ['May Allah accept from us and you', 'Have you finished reading?', 'Yes', 'No'],
        tr: ['Allah bizden ve sizden kabul etsin', 'Okumanızı bitirdiniz mi?', 'Evet', 'Hayır'],
        ur: ['اللہ ہم سے اور آپ سے قبول فرمائے', 'کیا آپ نے تلاوت مکمل کر لی ہے؟', 'ہاں', 'نہیں'],
        ckb: ['خوا لە ئێمە و ئێوە قبوڵ بکات', 'خوێندنەوەت تەواو کرد؟', 'بەڵێ', 'نەخێر'],
        hi: ['अल्लाह हमसे और आपसे क़बूल फ़रमाए', 'क्या आपकी तिलावत पूरी हो गई?', 'हाँ', 'नहीं'],
        bn: ['আল্লাহ আমাদের ও আপনার আমল কবুল করুন', 'আপনার পড়া কি শেষ হয়েছে?', 'হ্যাঁ', 'না'],
        id: ['Semoga Allah menerima amal kita semua', 'Sudah selesai membaca?', 'Ya', 'Belum'],
        fr: ['Qu\'Allah accepte de nous et de vous', 'Avez-vous terminé votre lecture ?', 'Oui', 'Non'],
        es: ['Que Allah acepte nuestras obras y las tuyas', '¿Has terminado de leer?', 'Sí', 'No'],
        ml: ['അല്ലാഹു നമ്മിൽനിന്നും നിങ്ങളിൽനിന്നും സ്വീകരിക്കട്ടെ', 'പാരായണം പൂർത്തിയാക്കിയോ?', 'അതെ', 'ഇല്ല'],
        fa: ['خداوند از ما و شما بپذیرد', 'خواندنتان تمام شد؟', 'بله', 'نه'],
      }[language] || ['تقبل الله منا ومنكم', 'هل أنهيت قراءتك؟', 'نعم', 'لا'];
      quranExitPending = true;
      window.AppDialog.confirm(copy[1], { title: copy[0], ok: copy[2], cancel: copy[3] }).then(confirmed => {
        quranExitPending = false;
        if (!confirmed) return;
        // Keep an existing continuous-player host alive rather than closing it.
        if (window.top !== window && window.top.ZadShell?.current?.()) {
          window.top.ZadShell.replacePage(new URL('../index.html', location.href).href);
          return;
        }
        if (window.ZadShell?.leave?.()) return;
        window.location.replace('../index.html');
      }, () => { quranExitPending = false; });
    }

    function goHome() { requestQuranExit(); }
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(console.warn);
