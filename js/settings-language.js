/* Home language recovery: predictable entry, native names, explicit commit. */
(function () {
  'use strict';
  let mounted = false;

  function mount(container, languages, badgeUrl, ensureLanguage) {
    if (mounted) return;
    const dialog = document.getElementById('settingsLanguageDialog');
    const trigger = document.getElementById('settingsLanguage');
    if (!container || !dialog || !trigger) return;
    mounted = true;

    const current = trigger.querySelector('.active-lang');
    const apply = dialog.querySelector('.language-apply');
    const status = dialog.querySelector('.language-status');
    const cancel = () => dialog.close();
    let pending = I18n.getLang();
    let loading = false;
    let generation = 0;
    const option = (code) =>
      languages.find((language) => language.code === code) || languages[0];
    const makeBadge = (language) => {
      const img = document.createElement('img');
      img.src = badgeUrl(language.code, 'badge');
      img.alt = '';
      img.width = 45;
      img.height = 45;
      img.decoding = 'async';
      return img;
    };
    const makeName = (language) => {
      const name = document.createElement('span');
      name.className = 'lang-name';
      name.lang = language.code;
      name.dir = 'auto';
      name.textContent = language.label;
      return name;
    };
    for (const language of languages) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'lang-btn';
      button.dataset.lang = language.code;
      button.setAttribute('aria-label', `${language.label} (${language.en})`);
      const label = document.createElement('span');
      label.className = 'native-label';
      label.append(makeName(language));
      if (language.code !== 'en') {
        const english = document.createElement('small');
        english.lang = 'en';
        english.textContent = language.en;
        label.append(english);
      }
      const badge = makeBadge(language);
      badge.className = 'lang-glyph';
      button.append(badge, label);
      container.append(button);
    }
    function refreshCurrent() {
      const language = option(I18n.getLang());
      current.replaceChildren(makeBadge(language), makeName(language));
      for (const button of container.querySelectorAll('.lang-btn')) {
        button.classList.toggle(
          'active',
          button.dataset.lang === language.code,
        );
        if (button.dataset.lang === language.code)
          button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      }
    }
    function renderPending() {
      for (const button of container.querySelectorAll('.lang-btn')) {
        const selected = button.dataset.lang === pending;
        button.dataset.pending = String(selected);
        button.setAttribute('aria-pressed', String(selected));
      }
      apply.replaceChildren(
        document.createTextNode('✓ '),
        makeName(option(pending)),
      );
      apply.disabled = loading || pending === I18n.getLang();
    }
    function reset() {
      generation++;
      loading = false;
      pending = I18n.getLang();
      status.textContent = '';
      status.removeAttribute('data-i18n');
      refreshCurrent();
      renderPending();
    }
    trigger.addEventListener('click', () => {
      if (dialog.open) return;
      reset();
      dialog.showModal();
      trigger.setAttribute('aria-expanded', 'true');
      container
        .querySelector('[data-pending="true"]')
        ?.focus({ preventScroll: true });
    });
    container.addEventListener('click', (event) => {
      const button = event.target.closest('.lang-btn[data-lang]');
      if (!button || loading) return;
      pending = button.dataset.lang;
      status.textContent = '';
      status.removeAttribute('data-i18n');
      renderPending();
    });
    apply.addEventListener('click', async () => {
      if (loading || pending === I18n.getLang()) return;
      const selected = pending;
      const token = ++generation;
      loading = true;
      renderPending();
      status.textContent = I18n.t('loading');
      try {
        // Do not switch to an unavailable dictionary (especially offline).
        const available = await ensureLanguage(selected);
        if (token !== generation || !dialog.open) return;
        if (!available) throw new Error('Language unavailable');
        await I18n.setLang(selected);
        if (dialog.open) dialog.close();
      } catch {
        if (token === generation && dialog.open) {
          status.textContent = I18n.t('audio_load_error');
          status.dataset.i18n = 'audio_load_error';
        }
      } finally {
        if (token === generation) {
          loading = false;
          renderPending();
        }
      }
    });
    dialog.querySelector('.language-close').addEventListener('click', cancel);
    dialog.querySelector('.language-cancel').addEventListener('click', cancel);
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        cancel();
    });
    dialog.addEventListener('close', () => {
      reset();
      trigger.setAttribute('aria-expanded', 'false');
      if (
        document.getElementById('settingsSheet')?.classList.contains('active')
      )
        trigger.focus({ preventScroll: true });
    });
    window.addEventListener('langchange', () => {
      refreshCurrent();
      if (!dialog.open) pending = I18n.getLang();
      renderPending();
    });
    reset();
  }

  window.ZadSettingsLanguage = { mount };
})();
