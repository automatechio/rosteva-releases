(function () {
  'use strict';

  var OFFICIAL_SITE_URL = 'https://automatechio.github.io/rosteva-releases/';
  var FALLBACK_RELEASE_URL = 'https://github.com/automatechio/rosteva-releases/releases/latest';
  var REMOTE_MANIFEST_URL = 'https://raw.githubusercontent.com/automatechio/rosteva-releases/main/update.json';

  // Follow only the static migration links on the homepage, never guide sections.
  if (document.querySelector('a.legacy-destination')) {
    function followLegacyLink() {
      var link = document.getElementById(window.location.hash.slice(1));
      if (link && link.matches('a.legacy-destination')) {
        window.location.replace(link.href);
      }
    }
    window.addEventListener('hashchange', followLegacyLink);
    followLegacyLink();
  }

  // 1. Sticky navbar scroll elevation (avoid synchronous scrollY read on initial top load)
  var nav = document.getElementById('site-nav');
  if (nav) {
    var syncNavShadow = function () {
      nav.classList.toggle('is-scrolled', window.scrollY > 16);
    };
    window.addEventListener('scroll', syncNavShadow, { passive: true });
  }

  // 2. Apple-inspired FAQ accordion: single expanded item at a time
  var faqItems = Array.prototype.slice.call(document.querySelectorAll('.faq-item'));
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item && other.open) {
          other.open = false;
        }
      });
    });
  });

  // 3. Accessible mobile navigation drawer with focus trap
  var drawer = document.getElementById('mobile-drawer');
  var drawerToggle = document.getElementById('mobile-menu-toggle');
  var drawerClose = document.getElementById('mobile-drawer-close');
  var lastFocusedBeforeDrawer = null;

  function getFocusable(container) {
    return Array.prototype.slice.call(
      container.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  function openDrawer() {
    if (!drawer || !drawerToggle) return;
    lastFocusedBeforeDrawer = document.activeElement;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    drawerToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    if (drawerClose) drawerClose.focus();
  }

  function closeDrawer() {
    if (!drawer || !drawerToggle) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawerToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (lastFocusedBeforeDrawer && typeof lastFocusedBeforeDrawer.focus === 'function') {
      lastFocusedBeforeDrawer.focus();
    }
  }

  if (drawerToggle && drawer) {
    drawerToggle.addEventListener('click', openDrawer);
    if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
    drawer.addEventListener('click', function (e) {
      if (e.target === drawer) closeDrawer();
    });
    drawer.querySelectorAll('a[href]').forEach(function (link) {
      link.addEventListener('click', closeDrawer);
    });
    drawer.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeDrawer();
        return;
      }
      if (e.key === 'Tab') {
        var focusables = getFocusable(drawer);
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  // 4. Mobile link copy & native share actions (prevents useless mobile .exe triggers)
  var copyBtn = document.getElementById('copy-download-link');
  var shareBtn = document.getElementById('share-download-link');
  var feedbackEl = document.getElementById('mobile-copy-feedback');

  function setCopyFeedback(text) {
    if (feedbackEl) {
      feedbackEl.textContent = text;
    }
  }

  function copyLinkToClipboard() {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(OFFICIAL_SITE_URL).then(
        function () { return true; },
        function () { return fallbackCopy(OFFICIAL_SITE_URL); }
      );
    }
    return Promise.resolve(fallbackCopy(OFFICIAL_SITE_URL));
  }

  function fallbackCopy(text) {
    var input = document.createElement('textarea');
    input.value = text;
    input.setAttribute('readonly', '');
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(input);
    return ok;
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      copyLinkToClipboard().then(function (ok) {
        setCopyFeedback(
          ok
            ? 'تم نسخ رابط التحميل الرسمي — افتحه على الكمبيوتر لتنزيل البرنامج.'
            : 'يمكنك نسخ الرابط من شريط المتصفح: ' + OFFICIAL_SITE_URL
        );
      });
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener('click', function () {
      if (navigator.share) {
        navigator.share({
          title: 'Rosteva — برنامج إدارة جداول التمريض لويندوز',
          text: 'جرّب Rosteva على جهاز Windows 10/11 (تجربة مجانية 30 يومًا بدون إنترنت):',
          url: OFFICIAL_SITE_URL
        }).catch(function () {});
      } else {
        copyLinkToClipboard().then(function () {
          setCopyFeedback('المشاركة المباشرة غير مدعومة هنا — تم نسخ الرابط لإرساله للكمبيوتر.');
        });
      }
    });
  }

  // 5. On-Demand Video Facade (defers MP4 players & YouTube embeds until user interaction)
  document.querySelectorAll('.video-facade').forEach(function (facade) {
    var trigger = facade.querySelector('.video-facade-btn');
    if (!trigger) return;
    trigger.addEventListener('click', function () {
      var ytId = facade.getAttribute('data-yt-id');
      if (ytId) {
        var iframe = document.createElement('iframe');
        iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(ytId) + '?autoplay=1&rel=0';
        iframe.title = facade.getAttribute('data-video-label') || 'شرح عملي لبرنامج Rosteva';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
        iframe.allowFullscreen = true;
        iframe.setAttribute('loading', 'eager');
        iframe.className = 'video-embed-iframe';
        facade.parentNode.replaceChild(iframe, facade);
        return;
      }

      var videoSrc = facade.getAttribute('data-video-src');
      var posterSrc = facade.getAttribute('data-poster-src');
      var width = facade.getAttribute('data-video-width') || '1582';
      var height = facade.getAttribute('data-video-height') || '854';
      var label = facade.getAttribute('data-video-label') || 'فيديو توضيحي لبرنامج Rosteva';
      if (!videoSrc) return;

      var video = document.createElement('video');
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('preload', 'metadata');
      video.width = parseInt(width, 10) || 1582;
      video.height = parseInt(height, 10) || 854;
      if (posterSrc) video.poster = posterSrc;
      video.setAttribute('aria-label', label);

      var source = document.createElement('source');
      source.src = videoSrc;
      source.type = 'video/mp4';
      video.appendChild(source);

      facade.parentNode.replaceChild(video, facade);
    });
  });

  // 5b. Accessible Interactive Feature Tabs (index.html)
  document.querySelectorAll('[data-feature-tabs]').forEach(function (root) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
    var panels = Array.prototype.slice.call(root.querySelectorAll('[role="tabpanel"]'));
    if (!tabs.length || !panels.length) return;

    function hydratePanelImages(panel) {
      panel.querySelectorAll('img[data-defer-src]').forEach(function (img) {
        var nextSrc = img.getAttribute('data-defer-src');
        var nextSrcset = img.getAttribute('data-defer-srcset');
        if (nextSrc) {
          img.src = nextSrc;
          img.removeAttribute('data-defer-src');
        }
        if (nextSrcset) {
          img.srcset = nextSrcset;
          img.removeAttribute('data-defer-srcset');
        }
      });
    }

    function activateTab(nextTab, moveFocus) {
      var targetId = nextTab.getAttribute('aria-controls');
      tabs.forEach(function (t) {
        var selected = t === nextTab;
        t.setAttribute('aria-selected', selected ? 'true' : 'false');
        t.tabIndex = selected ? 0 : -1;
      });
      panels.forEach(function (p) {
        var match = p.id === targetId;
        p.hidden = !match;
        if (match) hydratePanelImages(p);
      });
      if (moveFocus) nextTab.focus();
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activateTab(tab, false);
      });
      tab.addEventListener('keydown', function (e) {
        var nextIndex = null;
        // RTL reading order: ArrowLeft advances forward, ArrowRight goes back
        if (e.key === 'ArrowLeft') {
          nextIndex = (index + 1) % tabs.length;
        } else if (e.key === 'ArrowRight') {
          nextIndex = (index - 1 + tabs.length) % tabs.length;
        } else if (e.key === 'Home') {
          nextIndex = 0;
        } else if (e.key === 'End') {
          nextIndex = tabs.length - 1;
        }
        if (nextIndex !== null) {
          e.preventDefault();
          activateTab(tabs[nextIndex], true);
        }
      });
    });
  });

  // 5c. Store-Ready Dual Download Switcher (+ optional mirrors)
  function resolveStoreConfig(cfg) {
    var enabled = Boolean(cfg && cfg.getAttribute('data-store-enabled') === 'true');
    var storeId = ((cfg && cfg.getAttribute('data-store-id')) || '9MVFV2GXL980').trim();
    var customUrl = ((cfg && cfg.getAttribute('data-store-url')) || '').trim();
    var publisher = ((cfg && cfg.getAttribute('data-store-publisher')) || 'AutomaTech.io').trim();
    var storeHref = /^https?:\/\//i.test(customUrl)
      ? customUrl
      : 'https://apps.microsoft.com/detail/' + encodeURIComponent(storeId);
    return { enabled: enabled, publisher: publisher, storeHref: storeHref };
  }

  function syncDownloadSwitcher(switcher, sourceConfig) {
    var cfg = sourceConfig || switcher;
    var state = resolveStoreConfig(cfg);
    var enabled = state.enabled;
    var storeHref = state.storeHref;
    var publisher = state.publisher;

    var nextAttr = enabled ? 'true' : 'false';
    if (switcher !== cfg && switcher.getAttribute('data-store-enabled') !== nextAttr) {
      switcher.setAttribute('data-store-enabled', nextAttr);
    }
    switcher.classList.toggle('is-store-enabled', enabled);

    var storeBtn = switcher.querySelector('.switcher-store-btn');
    var directBtn = switcher.querySelector('.switcher-direct-btn');
    var fallbackRow = switcher.querySelector('.switcher-fallback-row');
    var pubLabels = switcher.querySelectorAll('[data-store-publisher-label]');

    pubLabels.forEach(function (el) {
      el.textContent = publisher;
    });
    if (storeBtn) {
      storeBtn.setAttribute('href', storeHref);
      storeBtn.hidden = !enabled;
    }
    if (directBtn) {
      directBtn.hidden = enabled;
    }
    if (fallbackRow) {
      fallbackRow.hidden = !enabled;
    }
  }

  function syncMobileStoreTrust(primary) {
    var mobileTrust = document.getElementById('mobile-store-trust');
    if (!mobileTrust) return;
    var state = resolveStoreConfig(primary);
    mobileTrust.hidden = !state.enabled;
    var link = mobileTrust.querySelector('[data-store-trust-link]') || mobileTrust.querySelector('a');
    if (link) {
      link.setAttribute('href', state.storeHref);
    }
  }

  function syncAllDownloadSwitchers() {
    var primary = document.querySelector('[data-studio-slot="download-switcher"]');
    var mirrors = Array.prototype.slice.call(
      document.querySelectorAll('[data-switcher-mirror="download-switcher"]')
    );
    if (primary) {
      syncDownloadSwitcher(primary, primary);
      mirrors.forEach(function (m) {
        syncDownloadSwitcher(m, primary);
      });
      syncMobileStoreTrust(primary);
    } else {
      mirrors.forEach(function (m) {
        syncDownloadSwitcher(m, m);
      });
    }
  }

  syncAllDownloadSwitchers();
  var primarySwitcher = document.querySelector('[data-studio-slot="download-switcher"]');
  if (primarySwitcher && typeof MutationObserver === 'function') {
    var switcherObserver = new MutationObserver(syncAllDownloadSwitchers);
    switcherObserver.observe(primarySwitcher, {
      attributes: true,
      attributeFilter: ['data-store-enabled', 'data-store-id', 'data-store-url', 'data-store-publisher']
    });
  }

  // 5d. On-Demand YouTube Demo Modal (0 upfront network requests, stops playback on close)
  var ytModal = document.getElementById('youtube-demo-modal');
  var ytModalFrame = document.getElementById('youtube-modal-frame');
  var ytModalClose = document.getElementById('youtube-modal-close');
  var ytTriggers = Array.prototype.slice.call(document.querySelectorAll('[data-yt-modal-open]'));
  var lastYtTrigger = null;

  function openYtModal(trigger) {
    if (!ytModal || !ytModalFrame) return;
    lastYtTrigger = trigger || document.activeElement;
    var ytId = (trigger && trigger.getAttribute('data-yt-id')) || 'eULrs4QbSMM';
    ytModalFrame.innerHTML = '';
    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(ytId) + '?autoplay=1&rel=0';
    iframe.title = 'شرح عملي لبرنامج Rosteva بالصوت العربي';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.className = 'video-embed-iframe';
    ytModalFrame.appendChild(iframe);

    ytModal.classList.add('is-open');
    ytModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (ytModalClose) ytModalClose.focus();
  }

  function closeYtModal() {
    if (!ytModal || !ytModalFrame) return;
    var existingIframe = ytModalFrame.querySelector('iframe');
    if (existingIframe) {
      existingIframe.src = '';
    }
    ytModalFrame.innerHTML = '';
    ytModal.classList.remove('is-open');
    ytModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastYtTrigger && typeof lastYtTrigger.focus === 'function') {
      lastYtTrigger.focus();
    }
  }

  if (ytModal) {
    ytTriggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        openYtModal(btn);
      });
    });
    if (ytModalClose) ytModalClose.addEventListener('click', closeYtModal);
    ytModal.addEventListener('click', function (e) {
      if (e.target === ytModal || e.target.hasAttribute('data-modal-backdrop')) {
        closeYtModal();
      }
    });
    ytModal.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeYtModal();
        return;
      }
      if (e.key === 'Tab') {
        var focusables = getFocusable(ytModal);
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  // 6. Progressive Gallery Disclosure (true on-demand loading) + Filter + Lightbox
  var galleryGrid = document.getElementById('gallery-grid');
  var moreTemplate = document.getElementById('gallery-more-template');
  var toggleGalleryBtn = document.getElementById('gallery-toggle-btn');
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('.gallery-tab'));
  var galleryCards = Array.prototype.slice.call(document.querySelectorAll('#gallery-grid .gallery-card'));
  var extraCardsLoaded = false;
  var galleryExpanded = false;
  var currentCategory = 'all';

  function bindCardClick(card) {
    if (card.dataset.lbBound === '1') return;
    card.dataset.lbBound = '1';
    card.addEventListener('click', function () {
      openLightboxFromCard(card);
    });
  }

  galleryCards.forEach(bindCardClick);

  function syncToggleButtonState() {
    if (!toggleGalleryBtn) return;
    toggleGalleryBtn.setAttribute('aria-expanded', galleryExpanded ? 'true' : 'false');
    var labelEl = toggleGalleryBtn.querySelector('[data-gallery-toggle-label]');
    if (labelEl) {
      labelEl.textContent = galleryExpanded ? 'عرض صور أقل' : 'شوف باقي صور البرنامج';
    }
  }

  function expandGallery() {
    if (moreTemplate && !extraCardsLoaded && galleryGrid) {
      var fragment = document.importNode(moreTemplate.content, true);
      var importedCards = Array.prototype.slice.call(fragment.querySelectorAll('.gallery-card'));
      importedCards.forEach(function (card) {
        card.classList.add('gallery-extra-card');
        bindCardClick(card);
      });
      galleryGrid.appendChild(fragment);
      galleryCards = Array.prototype.slice.call(document.querySelectorAll('#gallery-grid .gallery-card'));
      extraCardsLoaded = true;
    } else if (extraCardsLoaded) {
      galleryCards.forEach(function (card) {
        if (card.classList.contains('gallery-extra-card')) {
          card.classList.remove('is-collapsed');
        }
      });
    }
    galleryExpanded = true;
    syncToggleButtonState();
  }

  function collapseGallery() {
    currentCategory = 'all';
    filterButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-filter') === 'all' ? 'true' : 'false');
    });
    galleryCards.forEach(function (card) {
      card.classList.remove('is-hidden');
      if (card.classList.contains('gallery-extra-card')) {
        card.classList.add('is-collapsed');
      }
    });
    galleryExpanded = false;
    syncToggleButtonState();
  }

  if (toggleGalleryBtn) {
    toggleGalleryBtn.addEventListener('click', function () {
      if (galleryExpanded) {
        collapseGallery();
      } else {
        expandGallery();
      }
    });
  }

  function visibleCards() {
    return galleryCards.filter(function (card) {
      return !card.classList.contains('is-hidden') && !card.classList.contains('is-collapsed');
    });
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      currentCategory = btn.getAttribute('data-filter') || 'all';
      if (currentCategory !== 'all' && !galleryExpanded) {
        expandGallery();
      }
      filterButtons.forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      galleryCards.forEach(function (card) {
        var cat = card.getAttribute('data-category');
        var show = currentCategory === 'all' || cat === currentCategory;
        card.classList.toggle('is-hidden', !show);
      });
    });
  });

  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lightbox-img');
  var lbBadge = document.getElementById('lightbox-badge');
  var lbTitle = document.getElementById('lightbox-title');
  var lbDesc = document.getElementById('lightbox-desc');
  var lbCounter = document.getElementById('lightbox-counter');
  var lbClose = document.getElementById('lightbox-close');
  var lbPrev = document.getElementById('lightbox-prev');
  var lbNext = document.getElementById('lightbox-next');
  var activeLightboxList = [];
  var activeLightboxIdx = 0;
  var lastLightboxTrigger = null;

  function updateLightboxView() {
    var card = activeLightboxList[activeLightboxIdx];
    if (!card || !lbImg) return;
    lbImg.src = card.getAttribute('data-full-src') || '';
    lbImg.alt = card.getAttribute('data-title') || '';
    if (lbBadge) lbBadge.textContent = card.getAttribute('data-badge') || '';
    if (lbTitle) lbTitle.textContent = card.getAttribute('data-title') || '';
    if (lbDesc) lbDesc.textContent = card.getAttribute('data-desc') || '';
    if (lbCounter) {
      lbCounter.textContent = (activeLightboxIdx + 1) + ' / ' + activeLightboxList.length;
    }
  }

  function openLightboxFromCard(card) {
    if (!lightbox) return;
    lastLightboxTrigger = card;
    activeLightboxList = visibleCards();
    var idx = activeLightboxList.indexOf(card);
    activeLightboxIdx = idx >= 0 ? idx : 0;
    updateLightboxView();
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastLightboxTrigger && typeof lastLightboxTrigger.focus === 'function') {
      lastLightboxTrigger.focus();
    }
  }

  function stepLightbox(delta) {
    if (!activeLightboxList.length) return;
    activeLightboxIdx = (activeLightboxIdx + delta + activeLightboxList.length) % activeLightboxList.length;
    updateLightboxView();
  }

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', function () { stepLightbox(-1); });
  if (lbNext) lbNext.addEventListener('click', function () { stepLightbox(1); });

  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
    lightbox.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeLightbox();
        return;
      }
      if (e.key === 'ArrowLeft') {
        stepLightbox(1);
        return;
      }
      if (e.key === 'ArrowRight') {
        stepLightbox(-1);
        return;
      }
      if (e.key === 'Tab') {
        var focusables = getFocusable(lightbox);
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  // 7. Dynamic release manifest binding with resilient validation & fallback
  (function syncRostevaRelease() {
    function applyFallbackLinks() {
      document.querySelectorAll('[data-rosteva-download]').forEach(function (el) {
        if (!el.getAttribute('href')) {
          el.setAttribute('href', FALLBACK_RELEASE_URL);
        }
      });
    }

    function fetchManifest() {
      var bust = Date.now();
      var inBlog = /\/blog(\/|$)/.test(window.location.pathname);
      var localManifest = (inBlog ? '../update.json' : './update.json') + '?t=' + bust;
      var candidates = [
        localManifest,
        REMOTE_MANIFEST_URL + '?t=' + bust
      ];
      var i = 0;
      function tryNext() {
        if (i >= candidates.length) {
          return Promise.reject(new Error('Manifest unavailable'));
        }
        var url = candidates[i++];
        return fetch(url, { cache: 'no-store' })
          .then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
          })
          .catch(tryNext);
      }
      return tryNext();
    }

    fetchManifest()
      .then(function (data) {
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          applyFallbackLinks();
          return;
        }
        if (typeof data.version === 'string' && data.version.trim()) {
          var rawVersion = data.version.trim().replace(/^v/i, '');
          var versionText = 'v' + rawVersion;
          document.querySelectorAll('[data-rosteva-version]').forEach(function (el) {
            el.textContent = versionText;
          });
          document.querySelectorAll('[data-rosteva-version-raw]').forEach(function (el) {
            el.textContent = rawVersion;
          });
        }
        var downloadUrl =
          typeof data.downloadUrl === 'string' && /^https?:\/\//i.test(data.downloadUrl.trim())
            ? data.downloadUrl.trim()
            : FALLBACK_RELEASE_URL;
        document.querySelectorAll('[data-rosteva-download]').forEach(function (el) {
          el.setAttribute('href', downloadUrl);
        });
        if (typeof data.fileSizeBytes === 'number' && isFinite(data.fileSizeBytes) && data.fileSizeBytes > 0) {
          var sizeMB = (data.fileSizeBytes / (1024 * 1024)).toFixed(1);
          document.querySelectorAll('[data-rosteva-size]').forEach(function (el) {
            el.textContent = sizeMB + ' ميجابايت';
          });
        }
        if (typeof data.releaseDate === 'string' && data.releaseDate.trim()) {
          var dateStr = data.releaseDate.trim();
          document.querySelectorAll('[data-rosteva-date]').forEach(function (el) {
            el.textContent = dateStr;
          });
        }
      })
      .catch(function () {
        applyFallbackLinks();
      });
  })();

  // 8. Pure SVG "Magnetic Snap" Logo Choreography (Navbar + Trial Accent)
  (function initLogoSting() {
    var reducedQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    function prefersReduced() {
      return Boolean(reducedQuery && reducedQuery.matches);
    }

    function playSting(svg, durationMs) {
      if (!svg || prefersReduced() || svg.dataset.stingLock === '1') return;
      svg.dataset.stingLock = '1';
      svg.classList.remove('is-playing');
      void svg.getBoundingClientRect();
      svg.classList.add('is-playing');
      window.setTimeout(function () {
        svg.classList.remove('is-playing');
        svg.dataset.stingLock = '0';
      }, durationMs + 120);
    }

    var navBrand = document.querySelector('#site-nav .brand-link');
    var navLogo = navBrand && navBrand.querySelector('.rosteva-logo-sting');
    if (navLogo) {
      playSting(navLogo, 1600);
      navBrand.addEventListener('mouseenter', function () {
        playSting(navLogo, 1600);
      });
      navBrand.addEventListener('focus', function () {
        playSting(navLogo, 1600);
      });
    }

    var trialSection = document.getElementById('trial');
    var trialLogo = trialSection && trialSection.querySelector('.rosteva-logo-sting--trial');
    if (trialSection && trialLogo && !prefersReduced() && typeof IntersectionObserver === 'function') {
      var trialObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            playSting(trialLogo, 2000);
            trialObserver.unobserve(trialSection);
          }
        });
      }, { threshold: 0.35 });
      trialObserver.observe(trialSection);
    }
  })();

  // 9. Lazy Scroll-Triggered Comparison Motion Video (#comparison)
  (function initComparisonMotion() {
    var videos = Array.prototype.slice.call(document.querySelectorAll('.comparison-motion-video[data-src]'));
    if (!videos.length || typeof IntersectionObserver !== 'function') return;

    var reducedQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    function prefersReduced() {
      return Boolean(reducedQuery && reducedQuery.matches);
    }

    videos.forEach(function (video) {
      var container = video.closest('.comparison-motion-wrap') || video;
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (prefersReduced()) {
            if (!video.paused) video.pause();
            return;
          }
          if (entry.isIntersecting) {
            if (!video.getAttribute('src')) {
              var src = video.getAttribute('data-src');
              if (src) video.setAttribute('src', src);
            }
            var playPromise = video.play();
            if (playPromise && typeof playPromise.catch === 'function') {
              playPromise.catch(function () {});
            }
          } else if (video.getAttribute('src') && !video.paused) {
            video.pause();
          }
        });
      }, { threshold: 0.3 });
      observer.observe(container);
    });
  })();
})();
