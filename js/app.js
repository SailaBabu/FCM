/*
 * Faculty Curriculum Management System - application logic
 * ---------------------------------------------------------------
 * Plain JavaScript, no libraries. Every page loads this one file and
 * renders itself according to <body data-page="...">.
 *
 * Data comes from:
 *   js/config.js                       -> faculty / college / theme settings
 *   materials/academic-index.json      -> registry of every subject
 *   <subject path>/subject.json        -> subject details + module list
 *   <subject path>/materials.json      -> list of learning materials
 *
 * Nothing in here is specific to one faculty member, subject or year.
 *
 * Security notes:
 *   - All dynamic text is inserted with textContent / text nodes (never innerHTML).
 *   - Every path read from JSON is validated; ".." and absolute/URL paths are rejected.
 *   - Source files are shown as text only and are never executed.
 */
(function () {
  'use strict';

  var CFG = window.FCM_CONFIG;
  if (!CFG) {
    document.body.textContent = 'Configuration (js/config.js) could not be loaded.';
    return;
  }

  /* ------------------------------------------------------------------
   * Small helpers
   * ------------------------------------------------------------------ */

  /** Create an element. props: class, text, on<event>, or any attribute. */
  function h(tag, props, kids) {
    var node = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? '' : String(v));
      });
    }
    (kids || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  }

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function nonEmpty(s) { return typeof s === 'string' && s.trim() !== ''; }
  function list(a) { return Array.isArray(a) ? a.filter(nonEmpty) : []; }
  function unique(a) { return a.filter(function (v, i) { return a.indexOf(v) === i; }); }
  function titleCase(s) {
    return String(s).replace(/[-_]+/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }
  function safeHttpUrl(u) { return nonEmpty(u) && /^https?:\/\//i.test(u.trim()) ? u.trim() : ''; }
  function semLabel(s) {
    var m = /^S(\d+)$/i.exec(String(s));
    return m ? 'Semester ' + m[1] : String(s);
  }
  function semNum(s) { var m = /(\d+)/.exec(String(s)); return m ? parseInt(m[1], 10) : 0; }
  function initials(name) {
    return String(name).split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0].toUpperCase(); }).join('');
  }
  function params() { return new URLSearchParams(window.location.search); }

  /** A relative path is safe if it cannot leave the content folder. */
  function safeRelPath(p) {
    if (typeof p !== 'string' || p === '' || p.length > 300) return null;
    if (p.indexOf('\\') !== -1 || p.indexOf('\0') !== -1) return null;
    if (p.charAt(0) === '/' || /^[a-z][a-z0-9+.-]*:/i.test(p)) return null;
    var parts = p.split('/');
    for (var i = 0; i < parts.length; i++) {
      if (parts[i] === '..' || parts[i] === '.') return null;
      if (parts[i] === '' && i !== parts.length - 1) return null;
    }
    return p;
  }
  /** Encode each segment so spaces and special characters in filenames work. */
  function encodePath(p) { return p.split('/').map(encodeURIComponent).join('/'); }
  var ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,100}$/;

  function fetchJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(url + ' (HTTP ' + r.status + ')');
      return r.json();
    });
  }

  /* ------------------------------------------------------------------
   * Icons (small static line icons)
   * ------------------------------------------------------------------ */
  var FILE = 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z M14 3v5h5';
  var ICON_PATHS = {
    file: FILE,
    pdf: FILE + ' M9 13h6 M9 17h6',
    doc: FILE + ' M9 13h6 M9 17h4',
    sheet: FILE + ' M9 12h6 M9 16h6 M12 12v6',
    slides: 'M4 5h16v11H4z M12 16v4 M8 20h8',
    image: 'M5 5h14v14H5z M8 15l3-3 3 3 2-2 3 3 M9 9h.01',
    code: FILE + ' M10 13l-2 2 2 2 M14 13l2 2-2 2',
    text: FILE + ' M9 12h6 M9 15h6 M9 18h3',
    zip: FILE + ' M12 3v4 M12 9v2 M12 13v2',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    download: 'M12 4v11 M7 11l5 5 5-5 M5 20h14',
    search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M21 21l-5-5',
    sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z M12 1v3 M12 20v3 M4.2 4.2l2.1 2.1 M17.7 17.7l2.1 2.1 M1 12h3 M20 12h3 M4.2 19.8l2.1-2.1 M17.7 6.3l2.1-2.1',
    moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
    menu: 'M3 6h18 M3 12h18 M3 18h18',
    close: 'M6 6l12 12 M18 6L6 18',
    mail: 'M3 6h18v12H3z M3 7l9 6 9-6',
    phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
    external: 'M14 4h6v6 M20 4l-9 9 M18 14v5H5V6h5',
    chevron: 'M6 9l6 6 6-6',
    book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z M4 5v16'
  };
  function icon(name) {
    var span = h('span', { class: 'icon', 'aria-hidden': 'true' });
    // Static, trusted markup only (no dynamic data is ever placed here).
    span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
      'stroke-linecap="round" stroke-linejoin="round"><path d="' + (ICON_PATHS[name] || ICON_PATHS.file) + '"/></svg>';
    return span;
  }

  /* ------------------------------------------------------------------
   * File types: icon + whether (and how) it can be previewed
   * ------------------------------------------------------------------ */
  var TYPES = {
    pdf: { icon: 'pdf', preview: 'pdf' },
    doc: { icon: 'doc' }, docx: { icon: 'doc' },
    ppt: { icon: 'slides' }, pptx: { icon: 'slides' },
    xls: { icon: 'sheet' }, xlsx: { icon: 'sheet' },
    csv: { icon: 'sheet', preview: 'text' },
    txt: { icon: 'text', preview: 'text' },
    md: { icon: 'text', preview: 'markdown' }, markdown: { icon: 'text', preview: 'markdown' },
    jpg: { icon: 'image', preview: 'image' }, jpeg: { icon: 'image', preview: 'image' },
    png: { icon: 'image', preview: 'image' }, webp: { icon: 'image', preview: 'image' },
    py: { icon: 'code', preview: 'text' }, c: { icon: 'code', preview: 'text' },
    cpp: { icon: 'code', preview: 'text' }, h: { icon: 'code', preview: 'text' },
    java: { icon: 'code', preview: 'text' }, js: { icon: 'code', preview: 'text' },
    sql: { icon: 'code', preview: 'text' },
    zip: { icon: 'zip' }
  };
  function extOf(path) {
    var name = path.split('/').pop();
    var i = name.lastIndexOf('.');
    return i > 0 ? name.slice(i + 1).toLowerCase() : '';
  }
  function typeOf(path) { return TYPES[extOf(path)] || { icon: 'file' }; }

  /* ------------------------------------------------------------------
   * Theme (colours from config, light / dark mode)
   * ------------------------------------------------------------------ */
  function currentTheme() {
    try {
      var saved = localStorage.getItem('fcm-theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (e) { /* storage unavailable */ }
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function applyTheme(mode) {
    var t = (CFG.site && CFG.site.theme) || {};
    var root = document.documentElement;
    root.setAttribute('data-theme', mode);
    root.style.setProperty('--primary', (mode === 'dark' ? t.primaryOnDark : t.primary) || t.primary || '#1d4ed8');
    root.style.setProperty('--accent', (mode === 'dark' ? t.accentOnDark : t.accent) || t.accent || '#e11d48');
  }
  function toggleTheme() {
    var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('fcm-theme', next); } catch (e) { /* ignore */ }
    var btn = document.getElementById('theme-toggle');
    if (btn) { clear(btn); btn.appendChild(icon(next === 'dark' ? 'sun' : 'moon')); btn.setAttribute('aria-label', next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); }
  }

  /* ------------------------------------------------------------------
   * Site-wide header and footer
   * ------------------------------------------------------------------ */
  var F = CFG.faculty || {};
  var C = CFG.college || {};
  var SITE = CFG.site || {};
  var CURRENT_YEAR = SITE.currentAcademicYear || '';

  function siteTitle() {
    return nonEmpty(SITE.title) ? SITE.title : (F.name || 'Faculty') + ' | Faculty Resource Portal';
  }
  function hasContact() {
    var c = F.contact || {};
    return nonEmpty(c.email) || nonEmpty(c.phone);
  }

  function avatar(cls) {
    // Profile photo with a graceful fallback to initials if the file is missing.
    var img = h('img', { class: cls, src: F.photo || '', alt: 'Photograph of ' + (F.name || 'faculty member'), width: '320', height: '384' });
    img.addEventListener('error', function () {
      var fb = h('div', { class: cls + ' avatar-fallback', role: 'img', 'aria-label': 'Photograph placeholder', text: initials(F.name || '?') });
      if (img.parentNode) img.parentNode.replaceChild(fb, img);
    });
    return img;
  }
  function logo(cls) {
    var img = h('img', { class: cls, src: C.logo || '', alt: (C.shortName || C.name || 'College') + ' logo', width: '44', height: '44' });
    img.addEventListener('error', function () { img.style.display = 'none'; });
    return img;
  }

  function renderHeader(page) {
    var header = document.getElementById('site-header');
    var nav = [
      { key: 'home', label: 'Home', href: 'index.html' },
      { key: 'subjects', label: 'Subjects', href: 'subjects.html' },
      { key: 'archive', label: 'Academic Archive', href: 'archive.html' },
      { key: 'profile', label: 'Faculty Profile', href: 'profile.html' }
    ];
    if (hasContact()) nav.push({ key: 'contact', label: 'Contact', href: 'profile.html#contact' });
    var activeKey = page === 'subject' ? 'subjects' : page;

    var links = h('ul', { class: 'nav-list' }, nav.map(function (n) {
      var a = h('a', { href: n.href, text: n.label });
      if (n.key === activeKey) a.setAttribute('aria-current', 'page');
      return h('li', null, [a]);
    }));
    var navEl = h('nav', { id: 'primary-nav', class: 'nav', 'aria-label': 'Primary' }, [links]);

    var toggle = h('button', { class: 'icon-btn nav-toggle', type: 'button', 'aria-label': 'Open menu', 'aria-expanded': 'false', 'aria-controls': 'primary-nav' }, [icon('menu')]);
    toggle.addEventListener('click', function () {
      var open = header.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      clear(toggle); toggle.appendChild(icon(open ? 'close' : 'menu'));
    });

    var mode = document.documentElement.getAttribute('data-theme');
    var theme = h('button', { id: 'theme-toggle', class: 'icon-btn', type: 'button', 'aria-label': mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode', onclick: toggleTheme }, [icon(mode === 'dark' ? 'sun' : 'moon')]);

    header.appendChild(h('div', { class: 'container header-inner' }, [
      h('a', { class: 'brand', href: 'index.html' }, [
        logo('brand-logo'),
        h('span', { class: 'brand-text' }, [
          h('strong', { text: C.shortName || C.name || 'College' }),
          h('small', { text: 'Faculty Resource Portal' })
        ])
      ]),
      navEl,
      h('div', { class: 'header-actions' }, [theme, toggle])
    ]));
  }

  function renderFooter() {
    var footer = document.getElementById('site-footer');
    var site = safeHttpUrl(C.website);
    footer.appendChild(h('div', { class: 'container footer-inner' }, [
      h('div', null, [
        h('strong', { text: F.name || '' }),
        h('p', { text: [F.designation, F.department].filter(nonEmpty).join(', ') })
      ]),
      h('div', null, [
        site ? h('a', { href: site, target: '_blank', rel: 'noopener noreferrer' }, [C.name || site, ' ', icon('external')]) : h('span', { text: C.name || '' }),
        h('p', { class: 'muted', text: 'An individual faculty resource portal. This is not the official college website.' })
      ])
    ]));
  }

  /* ------------------------------------------------------------------
   * Data access
   * ------------------------------------------------------------------ */
  var indexPromise = null;
  /** Load and validate academic-index.json. Invalid entries are skipped. */
  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetchJSON('materials/academic-index.json').then(function (data) {
        var seen = {};
        var out = [];
        ((data && data.subjects) || []).forEach(function (s) {
          var path = s && typeof s.path === 'string' ? (s.path.slice(-1) === '/' ? s.path : s.path + '/') : '';
          var ok = s && ID_RE.test(String(s.id)) && !seen[s.id] &&
            nonEmpty(s.academicYear) && nonEmpty(s.branch) && nonEmpty(s.semester) && nonEmpty(s.subjectName) &&
            safeRelPath(path) && path.indexOf('materials/') === 0;
          if (!ok) { console.warn('academic-index.json: skipped invalid or duplicate entry', s); return; }
          seen[s.id] = true;
          out.push({
            id: String(s.id), academicYear: s.academicYear, branch: s.branch, semester: s.semester,
            subjectName: s.subjectName, subjectCode: nonEmpty(s.subjectCode) ? s.subjectCode : '', path: path
          });
        });
        return out;
      });
    }
    return indexPromise;
  }

  var dataCache = {};
  /** Load subject.json and materials.json for one subject (cached). */
  function getSubjectData(entry) {
    if (!dataCache[entry.id]) {
      dataCache[entry.id] = Promise.all([
        fetchJSON(entry.path + 'subject.json'),
        fetchJSON(entry.path + 'materials.json')
      ]).then(function (r) {
        var meta = r[0] || {};
        var modules = (Array.isArray(meta.modules) ? meta.modules : []).filter(function (m) {
          return m && ID_RE.test(String(m.id));
        }).map(function (m, i) {
          return { id: String(m.id), name: nonEmpty(m.name) ? m.name : 'Module ' + (i + 1) };
        });
        meta.modules = modules;
        var materials = [];
        ((r[1] && r[1].materials) || []).forEach(function (m) {
          if (!m || !nonEmpty(m.title) || !safeRelPath(m.file) || m.file.slice(-1) === '/') {
            console.warn('materials.json: skipped invalid entry', m); return;
          }
          materials.push({
            title: m.title, category: nonEmpty(m.category) ? m.category : 'additional-resources',
            module: nonEmpty(m.module) ? m.module : '', type: nonEmpty(m.type) ? m.type : '',
            file: m.file, description: nonEmpty(m.description) ? m.description : ''
          });
        });
        return { meta: meta, materials: materials };
      });
    }
    return dataCache[entry.id];
  }

  function isArchived(year) { return nonEmpty(CURRENT_YEAR) && String(year) < String(CURRENT_YEAR); }
  function subjectUrl(entry) { return 'subject.html?id=' + encodeURIComponent(entry.id); }

  /* ------------------------------------------------------------------
   * UI states
   * ------------------------------------------------------------------ */
  function loadingState(text) {
    return h('div', { class: 'state', role: 'status' }, [h('span', { class: 'spinner', 'aria-hidden': 'true' }), text || 'Loading…']);
  }
  function emptyState(title, text) {
    return h('div', { class: 'state state-empty' }, [h('strong', { text: title }), text ? h('p', { text: text }) : null]);
  }
  function errorState(title, err) {
    var extra = location.protocol === 'file:'
      ? 'This site must be opened through a web server (for example VS Code Live Server), not directly from the file system. See README.md.'
      : 'Check that the files exist and the JSON is valid. See the Troubleshooting section of README.md.';
    return h('div', { class: 'state state-error', role: 'alert' }, [
      h('strong', { text: title }), h('p', { text: extra }),
      err ? h('p', { class: 'muted small', text: String(err.message || err) }) : null
    ]);
  }
  function chip(text, cls) { return h('span', { class: 'chip' + (cls ? ' ' + cls : ''), text: text }); }

  /* ------------------------------------------------------------------
   * Subject card (used by Home, Subjects and Archive)
   * ------------------------------------------------------------------ */
  function subjectCard(entry) {
    var modules = h('span', { class: 'chip chip-soft', text: 'Modules: …' });
    var res = h('span', { class: 'chip chip-soft', text: 'Resources: …' });
    getSubjectData(entry).then(function (d) {
      modules.textContent = 'Modules: ' + d.meta.modules.length;
      res.textContent = 'Resources: ' + d.materials.length;
    }).catch(function () {
      modules.textContent = 'Modules: —';
      res.textContent = 'Resources: —';
    });
    return h('article', { class: 'card subject-card' }, [
      h('div', { class: 'card-body' }, [
        h('h3', { text: entry.subjectName }),
        entry.subjectCode ? h('p', { class: 'code', text: entry.subjectCode }) : null,
        h('div', { class: 'chips' }, [
          chip(entry.academicYear), chip(entry.branch), chip(semLabel(entry.semester)), modules, res
        ])
      ]),
      h('a', { class: 'btn btn-primary', href: subjectUrl(entry) }, ['View Subject ', icon('external')])
    ]);
  }

  /* ------------------------------------------------------------------
   * Catalog: cascading filters + search (Subjects and Archive pages)
   * ------------------------------------------------------------------ */
  function mountCatalog(root, entries, opts) {
    var q = params();
    var state = { year: q.get('year') || '', branch: q.get('branch') || '', semester: q.get('semester') || '', query: '' };
    if (!q.has('year') && opts.defaultYear) state.year = opts.defaultYear;

    var selYear = h('select', { id: 'f-year' });
    var selBranch = h('select', { id: 'f-branch' });
    var selSem = h('select', { id: 'f-sem' });
    var search = h('input', { id: 'f-search', type: 'search', placeholder: 'Search by subject name or code', 'aria-label': 'Search subjects' });
    var reset = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Reset' });
    var count = h('p', { class: 'muted result-count', 'aria-live': 'polite' });
    var grid = h('div', { class: 'grid' });

    function field(label, ctrl, id) { return h('div', { class: 'field' }, [h('label', { for: id, text: label }), ctrl]); }
    root.appendChild(h('div', { class: 'filters card' }, [
      field('Academic year', selYear, 'f-year'),
      field('Branch', selBranch, 'f-branch'),
      field('Semester', selSem, 'f-sem'),
      h('div', { class: 'field field-wide' }, [h('label', { for: 'f-search', text: 'Search' }), h('div', { class: 'search-box' }, [icon('search'), search])]),
      reset
    ]));
    root.appendChild(count);
    root.appendChild(grid);

    function fill(sel, values, allLabel, current, labelFn) {
      clear(sel);
      sel.appendChild(h('option', { value: '', text: allLabel }));
      values.forEach(function (v) {
        var o = h('option', { value: v, text: labelFn ? labelFn(v) : v });
        if (v === current) o.selected = true;
        sel.appendChild(o);
      });
    }

    function refresh() {
      // Options depend on the selections to their left (year -> branch -> semester).
      var years = unique(entries.map(function (e) { return e.academicYear; })).sort().reverse();
      if (years.indexOf(state.year) === -1) state.year = '';
      var inYear = entries.filter(function (e) { return !state.year || e.academicYear === state.year; });
      var branches = unique(inYear.map(function (e) { return e.branch; })).sort();
      if (branches.indexOf(state.branch) === -1) state.branch = '';
      var inBranch = inYear.filter(function (e) { return !state.branch || e.branch === state.branch; });
      var sems = unique(inBranch.map(function (e) { return e.semester; })).sort(function (a, b) { return semNum(a) - semNum(b); });
      if (sems.indexOf(state.semester) === -1) state.semester = '';

      fill(selYear, years, 'All academic years', state.year);
      fill(selBranch, branches, 'All branches', state.branch);
      fill(selSem, sems, 'All semesters', state.semester, semLabel);

      var term = state.query.trim().toLowerCase();
      var shown = inBranch.filter(function (e) {
        if (state.semester && e.semester !== state.semester) return false;
        if (!term) return true;
        return (e.subjectName + ' ' + e.subjectCode).toLowerCase().indexOf(term) !== -1;
      }).sort(function (a, b) {
        return String(b.academicYear).localeCompare(String(a.academicYear)) || a.branch.localeCompare(b.branch) ||
          semNum(a.semester) - semNum(b.semester) || a.subjectName.localeCompare(b.subjectName);
      });

      clear(grid);
      if (shown.length === 0) {
        grid.appendChild(emptyState('No subjects found', 'Try changing the filters or the search text.'));
      } else {
        shown.forEach(function (e) { grid.appendChild(subjectCard(e)); });
      }
      count.textContent = 'Showing ' + shown.length + ' of ' + entries.length + ' subject' + (entries.length === 1 ? '' : 's');

      // Keep the URL shareable.
      var sp = new URLSearchParams();
      if (state.year) sp.set('year', state.year);
      if (state.branch) sp.set('branch', state.branch);
      if (state.semester) sp.set('semester', state.semester);
      try { history.replaceState(null, '', location.pathname + (sp.toString() ? '?' + sp : '')); } catch (e) { /* ignore */ }
    }

    selYear.addEventListener('change', function () { state.year = selYear.value; refresh(); });
    selBranch.addEventListener('change', function () { state.branch = selBranch.value; refresh(); });
    selSem.addEventListener('change', function () { state.semester = selSem.value; refresh(); });
    search.addEventListener('input', function () { state.query = search.value; refresh(); });
    reset.addEventListener('click', function () { state.year = state.branch = state.semester = state.query = ''; search.value = ''; refresh(); });
    refresh();
  }

  /* ------------------------------------------------------------------
   * Pages
   * ------------------------------------------------------------------ */
  function pageHeading(title, text) {
    return h('div', { class: 'page-head' }, [h('h1', { text: title }), text ? h('p', { class: 'lead', text: text }) : null]);
  }

  function renderHome(app) {
    var intro = [F.designation, F.department ? 'Department of ' + F.department : '', C.name].filter(nonEmpty).join(' · ');
    var expertise = list(F.expertise);
    var primaryLinks = h('div', { class: 'btn-row' }, [
      h('a', { class: 'btn btn-primary', href: 'subjects.html' }, ['Browse learning materials ', icon('book')]),
      h('a', { class: 'btn btn-outline', href: 'archive.html', text: 'Academic archive' }),
      h('a', { class: 'btn btn-outline', href: 'profile.html', text: 'Faculty profile' })
    ]);

    var hero = h('section', { class: 'hero' }, [
      h('div', { class: 'hero-text' }, [
        h('p', { class: 'eyebrow', text: [C.name, CURRENT_YEAR ? 'Academic year ' + CURRENT_YEAR : ''].filter(nonEmpty).join(' · ') }),
        h('h1', null, [nonEmpty(SITE.welcomeMessage) ? SITE.welcomeMessage : 'Welcome']),
        h('p', { class: 'hero-name' }, [h('strong', { text: F.name || '' })]),
        h('p', { class: 'lead', text: intro }),
        nonEmpty(F.bio) ? h('p', { text: F.bio }) : null,
        expertise.length ? h('div', { class: 'chips' }, expertise.map(function (e) { return chip(e, 'chip-tag'); })) : null,
        primaryLinks,
        safeHttpUrl(C.website) ? h('p', { class: 'small' }, [h('a', { href: safeHttpUrl(C.website), target: '_blank', rel: 'noopener noreferrer' }, ['Visit the official ' + (C.shortName || 'college') + ' website ', icon('external')])]) : null
      ]),
      h('div', { class: 'hero-media' }, [
        avatar('hero-photo'),
        h('div', { class: 'hero-badge' }, [logo('badge-logo'), h('span', { text: C.shortName || '' })])
      ])
    ]);
    app.appendChild(hero);

    var section = h('section', { class: 'section', 'aria-labelledby': 'cur-h' }, [
      h('div', { class: 'section-head' }, [
        h('h2', { id: 'cur-h', text: 'Currently handled subjects' }),
        h('a', { href: 'subjects.html', text: 'All subjects' })
      ])
    ]);
    var grid = h('div', { class: 'grid' }, [loadingState('Loading subjects…')]);
    section.appendChild(grid);
    app.appendChild(section);

    return loadIndex().then(function (entries) {
      var current = entries.filter(function (e) { return e.academicYear === CURRENT_YEAR; });
      clear(grid);
      if (!current.length) {
        grid.appendChild(emptyState('No subjects for the current academic year yet', 'Add subjects to materials/academic-index.json.'));
      } else {
        current.forEach(function (e) { grid.appendChild(subjectCard(e)); });
      }
    }).catch(function (err) { clear(grid); grid.appendChild(errorState('Could not load the subject list.', err)); });
  }

  function renderSubjects(app) {
    app.appendChild(pageHeading('Subjects', 'Find learning materials by academic year, branch and semester.'));
    var mount = h('div');
    app.appendChild(mount);
    mount.appendChild(loadingState('Loading subjects…'));
    return loadIndex().then(function (entries) {
      clear(mount);
      if (!entries.length) { mount.appendChild(emptyState('No subjects registered', 'Add subjects to materials/academic-index.json.')); return; }
      var hasCurrent = entries.some(function (e) { return e.academicYear === CURRENT_YEAR; });
      mountCatalog(mount, entries, { defaultYear: hasCurrent ? CURRENT_YEAR : '' });
    }).catch(function (err) { clear(mount); mount.appendChild(errorState('Could not load subjects.', err)); });
  }

  function renderArchive(app) {
    app.appendChild(pageHeading('Academic Archive', 'Learning materials from previous academic years' + (CURRENT_YEAR ? ' (before ' + CURRENT_YEAR + ').' : '.')));
    var mount = h('div');
    app.appendChild(mount);
    mount.appendChild(loadingState('Loading archive…'));
    return loadIndex().then(function (entries) {
      clear(mount);
      var archived = entries.filter(function (e) { return isArchived(e.academicYear); });
      if (!archived.length) {
        mount.appendChild(emptyState('No archived subjects yet',
          'Subjects from academic years earlier than ' + (CURRENT_YEAR || 'the current year') + ' will appear here. Current subjects are on the Subjects page.'));
        return;
      }
      mountCatalog(mount, archived, { defaultYear: '' });
    }).catch(function (err) { clear(mount); mount.appendChild(errorState('Could not load the archive.', err)); });
  }

  function renderProfile(app) {
    var contact = F.contact || {}, links = F.links || {};
    var expertise = list(F.expertise), interests = list(F.researchInterests);
    var pubs = list(F.publications), achievements = list(F.achievements);
    var pubCount = Number(F.publicationCount) || pubs.length;
    var lin = safeHttpUrl(links.linkedin), sch = safeHttpUrl(links.scholar);

    function panel(id, title, body) { return h('section', { class: 'card panel', id: id, 'aria-labelledby': id + '-h' }, [h('h2', { id: id + '-h', text: title })].concat(body)); }
    function tags(a) { return h('div', { class: 'chips' }, a.map(function (x) { return chip(x, 'chip-tag'); })); }
    function facts() {
      var rows = [['Department', F.department], ['Qualifications', F.qualifications], ['Teaching experience', F.experience]].filter(function (r) { return nonEmpty(r[1]); });
      return h('dl', { class: 'facts' }, rows.reduce(function (acc, r) { acc.push(h('dt', { text: r[0] }), h('dd', { text: r[1] })); return acc; }, []));
    }

    var side = h('aside', { class: 'profile-side card' }, [
      avatar('profile-photo'),
      h('h1', { text: F.name || '' }),
      h('p', { class: 'lead', text: F.designation || '' }),
      h('p', { class: 'muted', text: [F.department, C.name].filter(nonEmpty).join(' · ') })
    ]);

    var main = h('div', { class: 'profile-main' });
    main.appendChild(panel('overview', 'Overview', [facts()]));
    if (nonEmpty(F.bio)) main.appendChild(panel('about', 'About', [h('p', { text: F.bio })]));
    if (expertise.length) main.appendChild(panel('expertise', 'Areas of expertise', [tags(expertise)]));
    if (interests.length) main.appendChild(panel('research', 'Research interests', [tags(interests)]));
    if (pubCount > 0 || pubs.length) {
      var body = [h('p', { text: pubCount + ' research publication' + (pubCount === 1 ? '' : 's') })];
      if (pubs.length) body.push(h('ul', null, pubs.map(function (p) { return h('li', { text: p }); })));
      main.appendChild(panel('publications', 'Research publications', body));
    }
    if (achievements.length) main.appendChild(panel('achievements', 'Professional achievements', [h('ul', null, achievements.map(function (a) { return h('li', { text: a }); }))]));
    if (lin || sch) {
      var pl = [];
      if (lin) pl.push(h('a', { class: 'btn btn-outline', href: lin, target: '_blank', rel: 'noopener noreferrer' }, ['LinkedIn ', icon('external')]));
      if (sch) pl.push(h('a', { class: 'btn btn-outline', href: sch, target: '_blank', rel: 'noopener noreferrer' }, ['Google Scholar ', icon('external')]));
      main.appendChild(panel('links', 'Professional profiles', [h('div', { class: 'btn-row' }, pl)]));
    }
    if (hasContact()) {
      var rows = [];
      if (nonEmpty(contact.email)) rows.push(h('li', null, [icon('mail'), h('a', { href: 'mailto:' + encodeURI(contact.email.trim()), text: contact.email.trim() })]));
      if (nonEmpty(contact.phone)) rows.push(h('li', null, [icon('phone'), h('a', { href: 'tel:' + contact.phone.replace(/[^+\d]/g, ''), text: contact.phone.trim() })]));
      main.appendChild(panel('contact', 'Contact', [h('ul', { class: 'contact-list' }, rows)]));
    }
    app.appendChild(h('div', { class: 'profile' }, [side, main]));
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
    return Promise.resolve();
  }

  /* ------------------------------------------------------------------
   * Subject details page
   * ------------------------------------------------------------------ */
  function listUrl(entry, upTo) {
    var page = isArchived(entry.academicYear) ? 'archive.html' : 'subjects.html';
    var sp = new URLSearchParams();
    sp.set('year', entry.academicYear);
    if (upTo >= 2) sp.set('branch', entry.branch);
    if (upTo >= 3) sp.set('semester', entry.semester);
    return page + '?' + sp;
  }

  function renderSubject(app) {
    var id = params().get('id') || '';
    if (!ID_RE.test(id)) {
      app.appendChild(errorState('This subject link is not valid.'));
      app.appendChild(h('p', null, [h('a', { href: 'subjects.html', text: 'Browse all subjects' })]));
      return Promise.resolve();
    }
    app.appendChild(loadingState('Loading subject…'));
    return loadIndex().then(function (entries) {
      var entry = entries.filter(function (e) { return e.id === id; })[0];
      if (!entry) throw new Error('No subject with id "' + id + '" in academic-index.json');
      return getSubjectData(entry).then(function (d) { return { entry: entry, d: d }; });
    }).then(function (r) {
      clear(app);
      buildSubjectView(app, r.entry, r.d);
    }).catch(function (err) {
      clear(app);
      app.appendChild(errorState('Could not load this subject.', err));
      app.appendChild(h('p', null, [h('a', { href: 'subjects.html', text: 'Browse all subjects' })]));
    });
  }

  function buildSubjectView(app, entry, d) {
    var meta = d.meta;
    document.title = entry.subjectName + (entry.subjectCode ? ' (' + entry.subjectCode + ')' : '') + ' | ' + siteTitle();

    function crumb(text, href) { return h('li', null, [href ? h('a', { href: href, text: text }) : h('span', { 'aria-current': 'page', text: text })]); }
    app.appendChild(h('nav', { class: 'breadcrumb', 'aria-label': 'Breadcrumb' }, [h('ol', null, [
      crumb(entry.academicYear, listUrl(entry, 1)),
      crumb(entry.branch, listUrl(entry, 2)),
      crumb(semLabel(entry.semester), listUrl(entry, 3)),
      crumb(entry.subjectName)
    ])]));

    var headBits = [chip(entry.academicYear), chip(entry.branch), chip(semLabel(entry.semester))];
    if (nonEmpty(meta.scheme)) headBits.push(chip('Scheme ' + meta.scheme));
    headBits.push(chip(meta.modules.length + ' module' + (meta.modules.length === 1 ? '' : 's'), 'chip-soft'));
    headBits.push(chip(d.materials.length + ' resource' + (d.materials.length === 1 ? '' : 's'), 'chip-soft'));
    app.appendChild(h('section', { class: 'subject-head card' }, [
      h('h1', { text: entry.subjectName }),
      entry.subjectCode ? h('p', { class: 'code', text: entry.subjectCode }) : null,
      h('div', { class: 'chips' }, headBits),
      nonEmpty(meta.description) ? h('p', { text: meta.description }) : null
    ]));

    /* toolbar */
    var search = h('input', { type: 'search', id: 's-search', placeholder: 'Search materials in this subject', 'aria-label': 'Search materials in this subject' });
    var expand = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Expand all' });
    var collapse = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Collapse all' });
    app.appendChild(h('div', { class: 'toolbar' }, [
      h('div', { class: 'search-box grow' }, [icon('search'), search]),
      expand, collapse
    ]));
    var status = h('p', { class: 'muted', 'aria-live': 'polite' });
    app.appendChild(status);

    /* group the materials */
    var base = entry.path;
    var moduleIds = meta.modules.map(function (m) { return m.id; });
    var byModule = {}, byCategory = {}, categoryOrder = [];
    d.materials.forEach(function (m) {
      if (m.module && moduleIds.indexOf(m.module) !== -1) {
        (byModule[m.module] = byModule[m.module] || []).push(m);
      } else {
        // Materials without a (known) module are grouped by category.
        if (!byCategory[m.category]) { byCategory[m.category] = []; categoryOrder.push(m.category); }
        byCategory[m.category].push(m);
      }
    });

    var sections = []; // { node, items:[{node,text}], details }
    function addSection(title, materials, opts) {
      opts = opts || {};
      var ul = h('ul', { class: 'materials' });
      var items = materials.map(function (m) {
        var node = materialItem(m, base);
        ul.appendChild(node);
        return { node: node, text: [m.title, m.description, m.type, m.category, m.file].join(' ').toLowerCase() };
      });
      var emptyMsg = h('p', { class: 'muted small', text: 'No materials added yet.' });
      var body = items.length ? ul : emptyMsg;
      var node, details = null;
      if (opts.collapsible) {
        details = h('details', { class: 'module' + (items.length ? '' : ' module-empty') }, [
          h('summary', null, [h('span', { class: 'module-title', text: title }), h('span', { class: 'chip chip-soft', text: items.length + (items.length === 1 ? ' item' : ' items') }), icon('chevron')]),
          h('div', { class: 'module-body' }, [body])
        ]);
        if (items.length && opts.open) details.open = true;
        node = details;
      } else {
        node = h('section', { class: 'card category' }, [h('h2', { text: title }), body]);
      }
      app.appendChild(node);
      sections.push({ node: node, items: items, details: details, keepWhenEmpty: !!opts.keepWhenEmpty });
    }

    function catLabel(key) { return (CFG.categories && CFG.categories[key]) || titleCase(key); }
    var order = Object.keys(CFG.categories || {});
    categoryOrder.sort(function (a, b) {
      var ia = order.indexOf(a), ib = order.indexOf(b);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });

    // Syllabus first, then modules, then every other category.
    if (byCategory.syllabus) addSection(catLabel('syllabus'), byCategory.syllabus);
    if (meta.modules.length) {
      app.appendChild(h('h2', { class: 'section-title', text: 'Modules' }));
      meta.modules.forEach(function (m, i) {
        addSection('Module ' + (i + 1) + ': ' + m.name, byModule[m.id] || [], { collapsible: true, open: i === 0, keepWhenEmpty: true });
      });
    }
    var others = categoryOrder.filter(function (c) { return c !== 'syllabus'; });
    if (others.length) app.appendChild(h('h2', { class: 'section-title', text: 'More resources' }));
    others.forEach(function (c) { addSection(catLabel(c), byCategory[c]); });

    if (!d.materials.length) app.appendChild(emptyState('No learning materials yet', 'Materials will appear here once they are added to materials.json.'));

    /* behaviour: search + expand/collapse */
    function applySearch() {
      var term = search.value.trim().toLowerCase();
      var total = 0;
      sections.forEach(function (s) {
        var visible = 0;
        s.items.forEach(function (it) {
          var show = !term || it.text.indexOf(term) !== -1;
          it.node.hidden = !show;
          if (show) visible++;
        });
        total += visible;
        s.node.hidden = term ? visible === 0 : false;
        if (s.details && term) s.details.open = visible > 0;
      });
      status.textContent = term ? (total + ' matching material' + (total === 1 ? '' : 's')) : '';
    }
    search.addEventListener('input', applySearch);
    expand.addEventListener('click', function () { sections.forEach(function (s) { if (s.details) s.details.open = true; }); });
    collapse.addEventListener('click', function () { sections.forEach(function (s) { if (s.details) s.details.open = false; }); });
  }

  function materialItem(m, base) {
    var file = encodePath(base + m.file);
    var type = typeOf(m.file);
    var ext = extOf(m.file);
    var fileName = m.file.split('/').pop();
    var actions = [];
    if (type.preview) {
      actions.push(h('button', { class: 'btn btn-outline btn-sm', type: 'button', onclick: function () { openPreview(m, file, type.preview); } }, [icon('eye'), ' Preview']));
    }
    actions.push(h('a', { class: 'btn btn-primary btn-sm', href: file, download: fileName }, [icon('download'), ' Download']));
    var catKey = m.category;
    return h('li', { class: 'material' }, [
      h('div', { class: 'file-icon ft-' + type.icon }, [icon(type.icon)]),
      h('div', { class: 'material-info' }, [
        h('h3', { text: m.title }),
        h('div', { class: 'chips' }, [
          ext ? chip('.' + ext, 'chip-ext') : null,
          chip((CFG.categories && CFG.categories[catKey]) || titleCase(catKey), 'chip-soft'),
          (m.type && m.type !== ((CFG.categories && CFG.categories[catKey]) || titleCase(catKey))) ? chip(m.type, 'chip-soft') : null
        ]),
        m.description ? h('p', { class: 'muted small', text: m.description }) : null
      ]),
      h('div', { class: 'material-actions' }, actions)
    ]);
  }

  /* ------------------------------------------------------------------
   * File preview dialog (PDF, images, text, Markdown, source code)
   * Content is only ever displayed, never executed.
   * ------------------------------------------------------------------ */
  var dialog = null, dialogBody = null, dialogTitle = null, dialogDownload = null;
  function ensureDialog() {
    if (dialog) return;
    dialogTitle = h('h2', { id: 'preview-title' });
    dialogBody = h('div', { class: 'dialog-body' });
    dialogDownload = h('a', { class: 'btn btn-primary btn-sm' }, [icon('download'), ' Download']);
    var closeBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close preview', onclick: function () { dialog.close(); } }, [icon('close')]);
    dialog = h('dialog', { class: 'preview-dialog', 'aria-labelledby': 'preview-title' }, [
      h('div', { class: 'dialog-head' }, [dialogTitle, dialogDownload, closeBtn]),
      dialogBody
    ]);
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); }); // click on backdrop
    dialog.addEventListener('close', function () { clear(dialogBody); }); // stops PDFs etc.
    document.body.appendChild(dialog);
  }

  var MAX_TEXT = 300000; // characters shown in a text preview
  function openPreview(m, url, kind) {
    ensureDialog();
    dialogTitle.textContent = m.title;
    dialogDownload.setAttribute('href', url);
    dialogDownload.setAttribute('download', m.file.split('/').pop());
    clear(dialogBody);
    if (typeof dialog.showModal !== 'function') { window.open(url, '_blank', 'noopener'); return; }
    dialog.showModal();

    if (kind === 'pdf') {
      dialogBody.appendChild(h('iframe', { class: 'pdf-frame', src: url, title: m.title }));
    } else if (kind === 'image') {
      var img = h('img', { class: 'preview-img', src: url, alt: m.title });
      img.addEventListener('error', function () { clear(dialogBody); dialogBody.appendChild(errorState('The image could not be loaded.')); });
      dialogBody.appendChild(img);
    } else {
      dialogBody.appendChild(loadingState('Loading preview…'));
      fetch(url, { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      }).then(function (text) {
        clear(dialogBody);
        var truncated = text.length > MAX_TEXT;
        if (truncated) text = text.slice(0, MAX_TEXT);
        dialogBody.appendChild(kind === 'markdown' ? renderMarkdown(text) : h('pre', { class: 'code' }, [h('code', { text: text })]));
        if (truncated) dialogBody.appendChild(h('p', { class: 'muted small', text: 'Preview truncated. Download the file to see everything.' }));
      }).catch(function (err) {
        clear(dialogBody);
        dialogBody.appendChild(errorState('The preview could not be loaded.', err));
      });
    }
  }

  /* ------------------------------------------------------------------
   * Minimal, safe Markdown renderer (builds DOM nodes, no HTML parsing)
   * Supports: headings, paragraphs, lists, code blocks, quotes, rules,
   * **bold**, *italic* and `code`. Links and raw HTML are shown as text.
   * ------------------------------------------------------------------ */
  function inlineNodes(text) {
    var out = [];
    text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/).forEach(function (part) {
      if (!part) return;
      if (part.length > 2 && part.charAt(0) === '`') out.push(h('code', { text: part.slice(1, -1) }));
      else if (part.length > 4 && part.slice(0, 2) === '**') out.push(h('strong', { text: part.slice(2, -2) }));
      else if (part.length > 2 && part.charAt(0) === '*' && part.slice(-1) === '*') out.push(h('em', { text: part.slice(1, -1) }));
      else out.push(document.createTextNode(part));
    });
    return out;
  }
  function renderMarkdown(src) {
    var root = h('div', { class: 'md' });
    var lines = src.replace(/\r\n?/g, '\n').split('\n');
    var i = 0, para = [], m;
    function flush() { if (para.length) { root.appendChild(h('p', null, inlineNodes(para.join(' ')))); para = []; } }
    while (i < lines.length) {
      var line = lines[i];
      if (/^```/.test(line)) {
        flush();
        var code = []; i++;
        while (i < lines.length && !/^```/.test(lines[i])) code.push(lines[i++]);
        i++;
        root.appendChild(h('pre', { class: 'code' }, [h('code', { text: code.join('\n') })]));
      } else if ((m = /^(#{1,4})\s+(.*)$/.exec(line))) {
        flush(); root.appendChild(h('h' + (m[1].length + 2), null, inlineNodes(m[2]))); i++;
      } else if (/^\s*([-*_])\1\1+\s*$/.test(line)) {
        flush(); root.appendChild(h('hr')); i++;
      } else if (/^>\s?/.test(line)) {
        flush();
        var q = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''));
        root.appendChild(h('blockquote', null, inlineNodes(q.join(' '))));
      } else if (/^\s*[-*]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) {
        flush();
        var ordered = /^\s*\d+[.)]\s+/.test(line), lis = [];
        while (i < lines.length && (ordered ? /^\s*\d+[.)]\s+/.test(lines[i]) : /^\s*[-*]\s+/.test(lines[i]))) {
          lis.push(h('li', null, inlineNodes(lines[i].replace(/^\s*(?:[-*]|\d+[.)])\s+/, '')))); i++;
        }
        root.appendChild(h(ordered ? 'ol' : 'ul', null, lis));
      } else if (/^\s*$/.test(line)) {
        flush(); i++;
      } else {
        para.push(line.trim()); i++;
      }
    }
    flush();
    return root;
  }

  /* ------------------------------------------------------------------
   * Start
   * ------------------------------------------------------------------ */
  function init() {
    applyTheme(currentTheme());
    var page = document.body.getAttribute('data-page');
    var pageNames = { home: 'Home', subjects: 'Subjects', archive: 'Academic Archive', profile: 'Faculty Profile', subject: 'Subject' };
    document.title = (pageNames[page] ? pageNames[page] + ' | ' : '') + siteTitle();
    renderHeader(page);
    renderFooter();

    var app = document.getElementById('app');
    clear(app);
    var renderers = { home: renderHome, subjects: renderSubjects, archive: renderArchive, profile: renderProfile, subject: renderSubject };
    var render = renderers[page];
    if (render) {
      Promise.resolve(render(app)).catch(function (err) { clear(app); app.appendChild(errorState('Something went wrong.', err)); });
    }
  }

  init();
})();
