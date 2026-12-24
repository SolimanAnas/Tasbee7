    // ========== PAGE TRANSITION ==========
    window.goToPage = function (page) {
        page = Math.max(1, Math.min(604, page));
        if (page !== currentPage && document.body.matches(':is([data-variant="mushaf-colored"],[data-variant="mushaf-madina1441"],[data-variant="mushaf-tajweed"]):not(.fit-width,.dual-page)')) {
          document.getElementById('swipeArea').scrollTop = 0;
        }
        currentPage = page;
        updateContent();
        updateDesktopNavButtons();
    };

    function updateContent() {
      // Dual-page (desktop): the RIGHT page is always odd and the LEFT even, so the
      // spread reads like a real mushaf. Snap an even currentPage back to its odd
      // partner so navigating/searching to an even page still keeps odd on the right.
      if (dualPage && window.innerWidth >= 700 && currentPage % 2 === 0 && currentPage > 1) currentPage--;
      if (currentPage <= 2 && borderZoomState) setBorderZoom(false);
      const formattedPage = currentPage.toString().padStart(3, '0');
      const img = document.getElementById('pageImg');
      const v = getVariantInfo(currentMushafVariant);
      const cal = getVariantHighlightCal();
      const container = document.getElementById('mushafContainer');
      img.style.opacity = '0';
      const _ov = document.getElementById('highlightOverlay');
      _ov.innerHTML = '';
      img.src = getImagePath(currentMushafVariant, formattedPage, v.ext);
      const sx = cal.imgScaleX;
      // Preserve the non-zoomed calibration for the two framed scans.
      const sy = (currentMushafVariant === 'mushaf-borderd' || currentMushafVariant === 'mushaf-green') ? 1.4 : cal.imgScaleY;
      const container2 = document.getElementById('mushafContainer2');
      const img2 = document.getElementById('pageImg2');
      const sep = document.getElementById('dualPageSep');
      const label1 = document.getElementById('dualPageLabel1');
      const label2 = document.getElementById('dualPageLabel2');
      const isDual = dualPage && window.innerWidth >= 700;
      const isFitW = fitWidth && window.innerWidth >= 700;
      if (isDual) {
        container.style.transform = 'none';
        img.style.width = '';
        const nextPage = Math.min(currentPage + 1, 604);
        const showSecond = nextPage !== currentPage;
        if (container2) container2.classList.toggle('dual-active', showSecond);
        if (sep) sep.style.display = showSecond ? '' : 'none';
        if (label1) { label1.style.display = ''; label1.textContent = currentPage; }
        if (label2) { if (showSecond) { label2.style.display = ''; label2.textContent = nextPage; } else { label2.style.display = 'none'; } }
        const formattedNext = nextPage.toString().padStart(3, '0');
        img2.style.opacity = '0';
        img2.src = getImagePath(currentMushafVariant, formattedNext, v.ext);
        img2.onload = () => { img2.style.opacity = '1'; };
        img2.onerror = () => { img2.style.opacity = '1'; };
        img2.style.maxHeight = '';
        img2.style.width = '';
        if (container2) container2.style.transform = 'none';
      } else {
        if (container2) container2.classList.remove('dual-active');
        if (sep) sep.style.display = 'none';
        if (label1) label1.style.display = 'none';
        if (label2) label2.style.display = 'none';
      }
      img.style.setProperty('--mushaf-scale-x', isDual || isFitW ? '1' : String(sx));
      img.style.setProperty('--mushaf-scale-y', isDual || isFitW ? '1' : String(sy));
      if (!isDual) {
        container.style.transform = isFitW ? 'none' : `scale(${sx}, ${sy})`;
        img.style.width = '';
      }
      img.onload = () => {
        img.style.opacity = '1';
        loadAyahHighlights(currentPage);
        if (pendingSearchJump) {
          const { surah, ayah } = pendingSearchJump;
          pendingSearchJump = null;
          const targetHighlights = document.querySelectorAll(`.ayah-highlight[data-surah="${surah}"][data-ayah="${ayah}"]`);
          if (targetHighlights.length > 0) {
            targetHighlights.forEach(el => el.classList.add('active'));
            windowCurrentAyahGlobal = { surah, ayah };
            setTimeout(() => {
              targetHighlights[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 100);
          }
        } else if (windowCurrentAyahGlobal && isPlaying) {
          highlightAyah(windowCurrentAyahGlobal.surah, windowCurrentAyahGlobal.ayah);
        }
      };
      img.onerror = () => { img.style.opacity = '1'; };
      if(typeof updateMeta === 'function') updateMeta();
      localStorage.setItem('lastPage', currentPage);
      localStorage.setItem('lastPageTime', Date.now());
      if (typeof publishQuranWidgetReading === 'function')
        publishQuranWidgetReading(currentPage, 'image', getCurrentSurah(), getCurrentJuz());
      updateBookmarkStar();
      updatePageLabels();
      trackQuranReading();
      if (typeof dlNotePageTurn === 'function') dlNotePageTurn();
    }
