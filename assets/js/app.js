(function (global, doc) {
  'use strict';

  var NS = global.DSAPortal || {};
  var MODULES = NS.MODULES || [];
  var CATEGORIES = NS.CATEGORY_FILTERS || ['All'];
  var STORAGE_KEY = 'dsa-portal-theme';

  var reducedMotionQuery = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var finePointerQuery = global.matchMedia ? global.matchMedia('(hover: hover) and (pointer: fine)') : null;

  var state = {
    theme: 'light',
    activeCategory: 'All',
    searchQuery: '',
    presOpen: false,
    presIndex: 0,
    lastFocusedEl: null
  };

  function isReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function isFinePointer() {
    return Boolean(finePointerQuery && finePointerQuery.matches);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ========================================================================
     Theme Management (Light Default, Projector-Friendly)
     ======================================================================== */
  function readSavedTheme() {
    try {
      var saved = global.localStorage ? global.localStorage.getItem(STORAGE_KEY) : null;
      return saved === 'dark' || saved === 'light' ? saved : 'light';
    } catch (e) {
      return 'light';
    }
  }

  function saveTheme(theme) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, theme);
      }
    } catch (e) {
      // Ignore storage errors in restricted contexts
    }
  }

  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    doc.documentElement.setAttribute('data-theme', state.theme);
    var isDark = state.theme === 'dark';
    var buttons = doc.querySelectorAll('[data-theme-toggle]');
    buttons.forEach(function (btn) {
      var icon = btn.querySelector('[data-theme-icon]');
      var label = btn.querySelector('[data-theme-label]');
      if (icon) icon.textContent = isDark ? '☀' : '🌙';
      if (label) label.textContent = isDark ? 'Light' : 'Dark';
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('title', isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme');
    });
  }

  function initTheme() {
    applyTheme(readSavedTheme());
    doc.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = state.theme === 'light' ? 'dark' : 'light';
        applyTheme(next);
        saveTheme(next);
      });
    });
  }

  /* ========================================================================
     Mobile Navigation
     ======================================================================== */
  function initMobileNav() {
    var menuBtn = doc.getElementById('mobile-menu-btn');
    var mobileNav = doc.getElementById('mobile-nav');
    if (!menuBtn || !mobileNav) return;

    function closeMenu() {
      mobileNav.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }

    menuBtn.addEventListener('click', function () {
      var open = mobileNav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });

    mobileNav.querySelectorAll('a, button[data-close-mobile]').forEach(function (el) {
      el.addEventListener('click', closeMenu);
    });

    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileNav.classList.contains('is-open')) {
        closeMenu();
        menuBtn.focus();
      }
    });

    global.addEventListener('resize', function () {
      if (global.innerWidth > 860 && mobileNav.classList.contains('is-open')) {
        closeMenu();
      }
    });
  }

  /* ========================================================================
     Hero Interactive 3D Stage Tilt
     ======================================================================== */
  function initHero3D() {
    var stage = doc.getElementById('hero-3d-stage');
    if (!stage) return;

    stage.addEventListener('mousemove', function (e) {
      if (isReducedMotion() || !isFinePointer()) return;
      var rect = stage.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width - 0.5;
      var y = (e.clientY - rect.top) / rect.height - 0.5;
      var rotY = x * 8;
      var rotX = -y * 7;
      stage.style.transform = 'rotateX(' + rotX.toFixed(2) + 'deg) rotateY(' + rotY.toFixed(2) + 'deg)';
    });

    stage.addEventListener('mouseleave', function () {
      stage.style.transform = '';
    });
  }

  /* ========================================================================
     Dynamic Project Statistics
     ======================================================================== */
  function renderStats() {
    var stats = NS.getStats ? NS.getStats() : {
      totalModules: MODULES.length,
      totalCategories: 5,
      deployedModules: 9,
      frontendOnlyPercent: 100
    };

    var config = [
      { id: 'stat-modules', target: stats.totalModules, suffix: '' },
      { id: 'stat-categories', target: stats.totalCategories, suffix: '' },
      { id: 'stat-deployed', target: stats.deployedModules, suffix: '' },
      { id: 'stat-frontend', target: stats.frontendOnlyPercent, suffix: '%' }
    ];

    function setInstant() {
      config.forEach(function (item) {
        var el = doc.getElementById(item.id);
        if (el) el.textContent = String(item.target) + item.suffix;
      });
    }

    if (isReducedMotion() || !('IntersectionObserver' in global)) {
      setInstant();
      return;
    }

    var section = doc.getElementById('stats-section');
    if (!section) {
      setInstant();
      return;
    }

    var animated = false;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting || animated) return;
        animated = true;
        observer.disconnect();

        var duration = 850;
        var start = performance.now();

        function frame(now) {
          var progress = Math.min(1, (now - start) / duration);
          var eased = 1 - Math.pow(1 - progress, 3);
          config.forEach(function (item) {
            var el = doc.getElementById(item.id);
            if (el) {
              el.textContent = String(Math.round(item.target * eased)) + item.suffix;
            }
          });
          if (progress < 1) {
            global.requestAnimationFrame(frame);
          } else {
            setInstant();
          }
        }

        global.requestAnimationFrame(frame);
      });
    }, { threshold: 0.2 });

    observer.observe(section);
  }

  /* ========================================================================
     Search, Category Filters & Visualization Cards
     ======================================================================== */
  function getFilteredModules() {
    var q = state.searchQuery.trim().toLowerCase();
    return MODULES.filter(function (mod) {
      var catMatch = state.activeCategory === 'All' || mod.category === state.activeCategory;
      if (!catMatch) return false;
      if (!q) return true;

      var haystack = [
        mod.title,
        mod.category,
        mod.description,
        mod.complexityNote
      ]
        .concat(mod.operations || [])
        .concat(mod.keywords || [])
        .join(' ')
        .toLowerCase();

      return haystack.indexOf(q) !== -1;
    });
  }

  function renderCategoryFilters() {
    var host = doc.getElementById('category-filters');
    if (!host) return;
    host.innerHTML = CATEGORIES.map(function (cat) {
      var active = cat === state.activeCategory;
      return (
        '<button type="button" class="filter-pill' + (active ? ' is-active' : '') + '"' +
        ' data-category="' + escapeHtml(cat) + '"' +
        ' aria-pressed="' + String(active) + '">' +
        escapeHtml(cat) +
        '</button>'
      );
    }).join('');
  }

  function attachCardTilt(card) {
    card.addEventListener('mousemove', function (e) {
      if (isReducedMotion() || !isFinePointer()) return;
      var rect = card.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width - 0.5;
      var y = (e.clientY - rect.top) / rect.height - 0.5;
      var rotX = (-y * 5).toFixed(2);
      var rotY = (x * 5).toFixed(2);
      card.style.transform = 'translateY(-4px) rotateX(' + rotX + 'deg) rotateY(' + rotY + 'deg)';
    });

    card.addEventListener('mouseleave', function () {
      card.style.transform = '';
    });
  }

  function renderCards() {
    var grid = doc.getElementById('cards-grid');
    var summary = doc.getElementById('results-summary');
    var emptyState = doc.getElementById('empty-state');
    if (!grid) return;

    var filtered = getFilteredModules();

    if (summary) {
      summary.textContent = 'Showing ' + filtered.length + ' of ' + MODULES.length + ' visualizations';
    }

    if (filtered.length === 0) {
      grid.innerHTML = '';
      grid.hidden = true;
      if (emptyState) emptyState.hidden = false;
      return;
    }

    grid.hidden = false;
    if (emptyState) emptyState.hidden = true;

    grid.innerHTML = filtered.map(function (mod) {
      var previewHtml = NS.renderPreview ? NS.renderPreview(mod.id) : '';
      var opsHtml = (mod.operations || []).map(function (op) {
        return '<span class="op-chip">' + escapeHtml(op) + '</span>';
      }).join('');
      var isLive = mod.deploymentType === 'netlify';

      return (
        '<article class="glass-card viz-card" data-module-id="' + escapeHtml(mod.id) + '">' +
          '<div class="viz-card-top">' +
            '<span class="category-badge" data-cat="' + escapeHtml(mod.category) + '">' + escapeHtml(mod.category) + '</span>' +
            '<span class="deploy-pill' + (isLive ? ' is-live' : '') + '">' + escapeHtml(mod.deploymentLabel) + '</span>' +
          '</div>' +
          '<div>' +
            '<h3 class="viz-card-title">' + escapeHtml(mod.title) + '</h3>' +
            '<p class="viz-card-desc">' + escapeHtml(mod.description) + '</p>' +
          '</div>' +
          '<div class="viz-preview-box">' + previewHtml + '</div>' +
          '<div class="viz-ops" aria-label="Supported operations">' + opsHtml + '</div>' +
          '<div class="viz-card-footer">' +
            '<a href="' + escapeHtml(mod.url) + '"' +
              (mod.fallbackUrl ? ' data-fallback-url="' + escapeHtml(mod.fallbackUrl) + '"' : '') +
              ' target="_blank" rel="noopener noreferrer" class="btn btn-primary viz-launch-btn">' +
              'Launch Visualizer <span aria-hidden="true">↗</span>' +
            '</a>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    grid.querySelectorAll('.viz-card').forEach(attachCardTilt);
  }

  function initFiltersAndSearch() {
    var searchInput = doc.getElementById('viz-search');
    var clearBtn = doc.getElementById('search-clear-btn');
    var filterHost = doc.getElementById('category-filters');
    var resetBtn = doc.getElementById('empty-reset-btn');

    renderCategoryFilters();
    renderCards();

    function syncClearBtn() {
      if (!clearBtn) return;
      clearBtn.classList.toggle('is-visible', state.searchQuery.length > 0);
    }

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        state.searchQuery = searchInput.value;
        syncClearBtn();
        renderCards();
      });

      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && searchInput.value) {
          searchInput.value = '';
          state.searchQuery = '';
          syncClearBtn();
          renderCards();
        }
      });
    }

    if (clearBtn && searchInput) {
      clearBtn.addEventListener('click', function () {
        searchInput.value = '';
        state.searchQuery = '';
        syncClearBtn();
        renderCards();
        searchInput.focus();
      });
    }

    if (filterHost) {
      filterHost.addEventListener('click', function (e) {
        var btn = e.target.closest('.filter-pill');
        if (!btn) return;
        state.activeCategory = btn.getAttribute('data-category') || 'All';
        renderCategoryFilters();
        renderCards();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        state.activeCategory = 'All';
        state.searchQuery = '';
        if (searchInput) searchInput.value = '';
        syncClearBtn();
        renderCategoryFilters();
        renderCards();
        if (searchInput) searchInput.focus();
      });
    }

    // Shortcut '/' focuses search when not inside an input or presentation mode
    doc.addEventListener('keydown', function (e) {
      if (state.presOpen) return;
      if (e.key === '/' && doc.activeElement && !/INPUT|TEXTAREA|SELECT/.test(doc.activeElement.tagName)) {
        if (searchInput) {
          e.preventDefault();
          searchInput.focus();
        }
      }
    });
  }

  /* ========================================================================
     College Presentation Mode
     ======================================================================== */
  function buildPresentationSlides() {
    var stats = NS.getStats ? NS.getStats() : {
      totalModules: MODULES.length,
      totalCategories: 5,
      deployedModules: 9,
      frontendOnlyPercent: 100
    };

    var slides = [
      {
        kicker: 'Project Introduction',
        title: 'DSA Visualizations',
        desc: 'Learn Data Structures Through Interactive Visualizations. Built for engineering coursework, classroom demonstrations, and technical interview preparation.',
        singleCol: true,
        grid: [
          { title: stats.totalModules + ' Interactive Modules', text: 'Linear structures, matrices, trees, traversals, and recursion.' },
          { title: stats.deployedModules + ' Live Netlify Deployments', text: 'All studios independently deployed and accessible online.' },
          { title: '100% Frontend Architecture', text: 'Pure Vanilla HTML, CSS, and JavaScript — zero backend required.' }
        ]
      },
      {
        kicker: 'Feature Overview',
        title: 'Designed for Deep Understanding',
        desc: 'Every module pairs visual state transitions with algorithmic clarity so learners connect abstract theory to concrete execution.',
        singleCol: true,
        grid: [
          { title: 'Step-by-Step Execution', text: 'Play, pause, step forward/back, and control animation speed across structures.' },
          { title: 'C Code & Memory Simulation', text: 'Line-synchronized C code and heap pointer traces in tree, list, and sparse matrix labs.' },
          { title: 'Complexity & Challenge Modes', text: 'Time/space complexity insights plus interactive drills where supported.' }
        ]
      }
    ];

    MODULES.forEach(function (mod) {
      var capabilities = [];
      if (mod.supports.liveCCodeSync) {
        capabilities.push('Synchronized live C code highlighting');
      } else if (mod.supports.cCodeDisplay) {
        capabilities.push('Operation-matched C implementation snippets');
      }
      if (mod.supports.memorySim) {
        capabilities.push('Memory / pointer simulation');
      }
      if (mod.supports.challengeMode) {
        capabilities.push('Interactive educational Challenge Arena');
      }
      if (mod.supports.presentationMode) {
        capabilities.push('Built-in module presentation mode');
      }

      slides.push({
        kicker: mod.category + ' • ' + mod.deploymentLabel,
        title: mod.title,
        desc: mod.description,
        moduleId: mod.id,
        url: mod.url,
        fallbackUrl: mod.fallbackUrl || '',
        points: [
          'Operations: ' + (mod.operations || []).join(', '),
          'Complexity: ' + mod.complexityNote
        ].concat(capabilities.length ? ['Highlights: ' + capabilities.join(' • ')] : [])
      });
    });

    return slides;
  }

  function initPresentationMode() {
    var overlay = doc.getElementById('pres-overlay');
    var stage = doc.getElementById('pres-stage');
    var counter = doc.getElementById('pres-counter');
    var dock = doc.getElementById('pres-dock');
    var prevBtn = doc.getElementById('pres-prev-btn');
    var nextBtn = doc.getElementById('pres-next-btn');
    var exitBtn = doc.getElementById('pres-exit-btn');
    var fsBtn = doc.getElementById('pres-fullscreen-btn');
    if (!overlay || !stage) return;

    var slides = buildPresentationSlides();

    function renderSlide() {
      var slide = slides[state.presIndex];
      if (!slide) return;

      if (counter) {
        counter.textContent = 'Slide ' + (state.presIndex + 1) + ' / ' + slides.length;
      }

      if (prevBtn) prevBtn.disabled = state.presIndex === 0;
      if (nextBtn) nextBtn.disabled = state.presIndex === slides.length - 1;

      var bodyHtml = '';
      if (slide.singleCol) {
        var gridHtml = (slide.grid || []).map(function (card) {
          return (
            '<div class="pres-mini-card">' +
              '<strong>' + escapeHtml(card.title) + '</strong>' +
              '<span>' + escapeHtml(card.text) + '</span>' +
            '</div>'
          );
        }).join('');

        bodyHtml =
          '<article class="glass-card pres-slide is-single-col">' +
            '<div>' +
              '<div class="pres-slide-kicker">' + escapeHtml(slide.kicker) + '</div>' +
              '<h2 class="pres-slide-title">' + escapeHtml(slide.title) + '</h2>' +
              '<p class="pres-slide-desc">' + escapeHtml(slide.desc) + '</p>' +
              '<div class="pres-slide-grid">' + gridHtml + '</div>' +
            '</div>' +
          '</article>';
      } else {
        var ptsHtml = (slide.points || []).map(function (p) {
          return '<li>' + escapeHtml(p) + '</li>';
        }).join('');
        var preview = NS.renderPreview ? NS.renderPreview(slide.moduleId) : '';

        bodyHtml =
          '<article class="glass-card pres-slide">' +
            '<div>' +
              '<div class="pres-slide-kicker">' + escapeHtml(slide.kicker) + '</div>' +
              '<h2 class="pres-slide-title">' + escapeHtml(slide.title) + '</h2>' +
              '<p class="pres-slide-desc">' + escapeHtml(slide.desc) + '</p>' +
              '<ul class="pres-points">' + ptsHtml + '</ul>' +
              '<a href="' + escapeHtml(slide.url) + '"' +
                (slide.fallbackUrl ? ' data-fallback-url="' + escapeHtml(slide.fallbackUrl) + '"' : '') +
                ' target="_blank" rel="noopener noreferrer" class="btn btn-primary">' +
                'Launch ' + escapeHtml(slide.title) + ' Visualizer <span aria-hidden="true">↗</span>' +
              '</a>' +
            '</div>' +
            '<div class="pres-visual-box">' + preview + '</div>' +
          '</article>';
      }

      stage.innerHTML = bodyHtml;

      if (dock) {
        dock.innerHTML = slides.map(function (s, idx) {
          var active = idx === state.presIndex;
          return (
            '<button type="button" class="pres-dock-btn' + (active ? ' is-active' : '') + '"' +
            ' data-slide-idx="' + idx + '">' +
            escapeHtml((idx + 1) + '. ' + s.title) +
            '</button>'
          );
        }).join('');
      }
    }

    function openPresentation(startIdx) {
      state.lastFocusedEl = doc.activeElement;
      state.presIndex = typeof startIdx === 'number' ? startIdx : 0;
      state.presOpen = true;
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');
      doc.body.style.overflow = 'hidden';
      renderSlide();

      if (overlay.requestFullscreen) {
        overlay.requestFullscreen().catch(function () {
          // Graceful fallback: overlay already fills viewport
        });
      }
      if (exitBtn) exitBtn.focus();
    }

    function closePresentation() {
      if (!state.presOpen) return;
      state.presOpen = false;
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
      doc.body.style.overflow = '';

      if (doc.fullscreenElement && doc.exitFullscreen) {
        doc.exitFullscreen().catch(function () {});
      }
      if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
        state.lastFocusedEl.focus();
      }
    }

    doc.querySelectorAll('[data-open-presentation]').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        openPresentation(0);
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        if (state.presIndex > 0) {
          state.presIndex -= 1;
          renderSlide();
        }
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        if (state.presIndex < slides.length - 1) {
          state.presIndex += 1;
          renderSlide();
        }
      });
    }

    if (exitBtn) {
      exitBtn.addEventListener('click', closePresentation);
    }

    if (fsBtn) {
      fsBtn.addEventListener('click', function () {
        if (!doc.fullscreenElement && overlay.requestFullscreen) {
          overlay.requestFullscreen().catch(function () {});
        } else if (doc.fullscreenElement && doc.exitFullscreen) {
          doc.exitFullscreen().catch(function () {});
        }
      });
    }

    if (dock) {
      dock.addEventListener('click', function (e) {
        var btn = e.target.closest('.pres-dock-btn');
        if (!btn) return;
        var idx = parseInt(btn.getAttribute('data-slide-idx'), 10);
        if (!isNaN(idx)) {
          state.presIndex = idx;
          renderSlide();
        }
      });
    }

    doc.addEventListener('keydown', function (e) {
      if (!state.presOpen) return;
      if (e.key === 'Escape') {
        closePresentation();
      } else if (e.key === 'ArrowRight' || (e.key === ' ' && doc.activeElement && doc.activeElement.tagName !== 'A' && doc.activeElement.tagName !== 'BUTTON')) {
        if (state.presIndex < slides.length - 1) {
          e.preventDefault();
          state.presIndex += 1;
          renderSlide();
        }
      } else if (e.key === 'ArrowLeft') {
        if (state.presIndex > 0) {
          e.preventDefault();
          state.presIndex -= 1;
          renderSlide();
        }
      }
    });
  }

  /* ========================================================================
     Boot
     ======================================================================== */
  doc.addEventListener('DOMContentLoaded', function () {
    initTheme();
    initMobileNav();
    initHero3D();
    renderStats();
    initFiltersAndSearch();
    initPresentationMode();
  });
})(window, document);
