(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const root = document.documentElement;
  root.classList.remove('no-js');

  const theme = $('#theme');
  function paint(mode) {
    root.dataset.theme = mode;
    const dark = mode === 'dark';
    theme.firstElementChild.src = 'assets/icons/' + (dark ? 'sun' : 'moon') + '.svg';
    theme.setAttribute('aria-label', 'Use ' + (dark ? 'light' : 'dark') + ' theme');
    $('meta[name="theme-color"]').content = dark ? '#0b1424' : '#f8fafd';
  }
  let previous;
  try { previous = localStorage.getItem('portfolio-theme'); } catch {}
  paint(previous === 'dark' ? 'dark' : 'light');
  theme.onclick = () => {
    paint(root.dataset.theme === 'dark' ? 'light' : 'dark');
    try { localStorage.setItem('portfolio-theme', root.dataset.theme); } catch {}
  };

  const menu = $('#menu'), nav = $('#navigation');
  function toggle(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.firstElementChild.src = 'assets/icons/' + (open ? 'x' : 'menu') + '.svg';
    nav.classList.toggle('open', open);
  }
  menu.onclick = event => {
    const open = !nav.classList.contains('open');
    toggle(open);
    if (open && event.detail === 0) nav.querySelector('a').focus();
  };
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) toggle(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      toggle(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.mast')) toggle(false);
  });
  matchMedia('(min-width: 851px)').addEventListener('change', () => toggle(false));
  const links = all('#navigation a[href^="#"]');
  if ('IntersectionObserver' in window) {
    const watcher = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) links.forEach(link => {
          if (link.hash === '#' + entry.target.id) link.setAttribute('aria-current','location');
          else link.removeAttribute('aria-current');
        });
        else links.find(link => link.hash === '#' + entry.target.id)?.removeAttribute('aria-current');
      }
    }, {rootMargin:'-15% 0px -65% 0px'});
    links.forEach(link => watcher.observe($(link.hash)));
  }

  const search = $('#research-search');
  const publications = all('.publication');
  function filterPapers(key) {
    const term = search.value.toLowerCase().trim();
    let count = 0;
    for (const item of publications) {
      const matches = (key === 'all' || item.dataset.kind === key)
        && item.textContent.toLowerCase().includes(term);
      item.hidden = !matches;
      if (matches) count++;
    }
    all('[data-status]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.status === key)));
    $('#count').textContent = count + ' matching works';
    $('#empty').hidden = count !== 0;
  }
  if (search) {
    all('[data-status]').forEach(b => b.onclick = () => filterPapers(b.dataset.status));
    search.oninput = () => filterPapers(search.value ? 'all' : 'published');
    $('#reset').onclick = () => {
      search.value = '';
      filterPapers('all');
      search.focus();
    };
    filterPapers(search.value ? 'all' : 'published');
  }
  const projects = all('.project');
  const filters = all('[data-category]');
  filters.forEach(b => b.onclick = () => {
    filters.forEach(f => f.setAttribute('aria-pressed',String(b === f)));
    projects.forEach(p => p.hidden = b.dataset.category !== 'all' && p.dataset.group !== b.dataset.category);
    $('#project-count').textContent = projects.filter(p => !p.hidden).length + ' matching projects';
  });

  // Resolve legacy links and expose papers outside the initial tab.
  const routes = new Map([['all-projects','projects'],['research-papers','research'],
    ['experience','about'],['impact','work'],['service','recognition']]);
  function route() {
    const hash = location.hash.slice(1);
    const section = document.getElementById(routes.get(hash) || hash);
    if (!section) return;
    if (section.matches('.publication')) {
      if (search) { search.value = ''; filterPapers(section.dataset.kind); }
      section.querySelector('details').open = true;
    } else if (!routes.has(hash)) return;
    section.scrollIntoView();
  }
  route();
  window.addEventListener('hashchange', route);

  let closed, hidden;
  window.addEventListener('beforeprint', () => {
    closed = all('details:not([open])');
    hidden = all('article[hidden]');
    closed.forEach(x => x.open = true);
    hidden.forEach(x => x.hidden = false);
  });
  window.addEventListener('afterprint', () => {
    closed?.forEach(x => x.open = false);
    hidden?.forEach(x => x.hidden = true);
  });

  const form = $('#contact-form');
  if (!form) return;
  const dialog = $('#walkthrough');
  const watch = $('.watch');
  if (dialog?.showModal && watch) {
    const video = dialog.querySelector('video');
    watch.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialog.showModal();
      if (!video.src) video.src = watch.href;
      video.play().catch(() => { /* Native playback controls remain available. */ });
    };
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.onclick = event => { if (event.target === dialog) dialog.close(); };
    dialog.onclose = () => {
      video.pause();
      video.currentTime = 0;
    };
  }
  form.onsubmit = async event => {
    event.preventDefault();
    const note = $('#form-status');
    const submit = form.querySelector('button');
    if (submit.disabled || !form.reportValidity()) return;
    if ([...new FormData(form).values()].some(v => !v.trim())) {
      note.textContent = 'Please complete all three fields.';
      return;
    }
    submit.disabled = true;
    note.textContent = 'Sending…';
    const request = new AbortController();
    const timer = setTimeout(() => request.abort(), 15000);
    try {
      const response = await fetch(form.action, {method:'POST', body:new FormData(form),
        signal:request.signal, headers:{Accept:'application/json'}});
      if (!response.ok) throw new Error();
      form.reset();
      note.textContent = 'Thank you. Your message was sent.';
    } catch {
      note.textContent = 'Delivery could not be confirmed. Please email aravindaraman14@gmail.com directly.';
    } finally {
      clearTimeout(timer);
      submit.disabled = false;
    }
  };
})();
