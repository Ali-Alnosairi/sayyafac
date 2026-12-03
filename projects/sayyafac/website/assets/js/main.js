/**
 * صياف للتكييف - التفاعل البرمجي الموحد للجوال وسطح المكتب
 * يعمل بتوافق تام على الصفحة الرئيسية وجميع المسارات الفرعية (Mobile-First Parity)
 */

document.addEventListener('DOMContentLoaded', () => {
  let savedScrollY = 0;
  let lastFocusedEl = null;
  let detectedLocation = '';

  const getDrawer = () => document.querySelector('.sayyaf-drawer');
  const getBackdrop = () => document.querySelector('.sayyaf-drawer-backdrop');
  const getToggleBtn = () => document.querySelector('.sayyaf-mobile-toggle');

  function getDrawerFocusable(drawer) {
    if (!drawer) return [];
    return Array.from(
      drawer.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    );
  }

  function openDrawer() {
    const drawer = getDrawer();
    const drawerBackdrop = getBackdrop();
    const mobileToggleBtn = getToggleBtn();
    const drawerCloseBtn = document.querySelector('.sayyaf-drawer-close');
    if (!drawer || !drawerBackdrop) return;

    lastFocusedEl = document.activeElement;
    savedScrollY = window.scrollY || window.pageYOffset;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    drawer.inert = false;
    drawerBackdrop.classList.add('is-open');
    document.body.classList.add('drawer-open');

    // قفل التمرير الخلفي بدقة لمنع تسريب التمرير في متصفح Safari على iOS
    document.body.style.position = 'fixed';
    document.body.style.top = `-${savedScrollY}px`;
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';

    if (mobileToggleBtn) {
      mobileToggleBtn.setAttribute('aria-expanded', 'true');
    }

    window.requestAnimationFrame(() => {
      if (drawerCloseBtn) {
        drawerCloseBtn.focus();
      } else {
        const focusables = getDrawerFocusable(drawer);
        if (focusables.length) focusables[0].focus();
      }
    });
  }

  function closeDrawer() {
    const drawer = getDrawer();
    const drawerBackdrop = getBackdrop();
    const mobileToggleBtn = getToggleBtn();
    if (!drawer || !drawerBackdrop) return;

    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.inert = true;
    drawerBackdrop.classList.remove('is-open');
    document.body.classList.remove('drawer-open');
    drawer.style.transform = '';

    // استعادة وضع التمرير الطبيعي وإعادة الصفحة لموضعها
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
    document.body.style.overflow = '';
    window.scrollTo(0, savedScrollY);

    if (mobileToggleBtn) {
      mobileToggleBtn.setAttribute('aria-expanded', 'false');
    }

    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    } else if (mobileToggleBtn) {
      mobileToggleBtn.focus();
    }
    lastFocusedEl = null;
  }

  const currentPath = window.location.pathname.replace(/\/$/, '') || '/';
  const pathServiceMap = {
    '/split-ac-installation-technician': 'تركيب مكيفات سبليت',
    '/maintenance': 'صيانة مكيفات وتعبئة فريون',
    '/cleaning': 'تنظيف وغسيل مكيفات بالموقع',
    '/copper-piping': 'تأسيس وتمديد مواسير النحاس'
  };
  const pageServiceName = pathServiceMap[currentPath] || 'خدمات التكييف';

  function openWhatsAppUrl(whatsappUrl) {
    const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    if (isMobile) {
      window.location.href = whatsappUrl;
    } else {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    }
  }

  function trackEvent(eventName, params) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    }
  }

  // 1. تفويض موحد للنقرات بدون استعلامات DOM ثقيلة وقت التحميل
  document.addEventListener('click', (e) => {
    const target = e.target;

    if (target.closest('.sayyaf-mobile-toggle')) {
      e.preventDefault();
      openDrawer();
      return;
    }

    if (target.closest('.sayyaf-drawer-close') || target.closest('.sayyaf-drawer-backdrop')) {
      e.preventDefault();
      closeDrawer();
      return;
    }

    if (target.closest('.sayyaf-drawer-link')) {
      closeDrawer();
    }

    const gpsBtn = target.closest('.sayyaf-gps-btn');
    if (gpsBtn) {
      e.preventDefault();
      const quoteForm = gpsBtn.closest('.sayyaf-quote-form');
      const locationInput = quoteForm ? quoteForm.querySelector('.sayyaf-location-input') : null;
      const gpsLabel = gpsBtn.querySelector('span') || gpsBtn;
      if (!gpsBtn.dataset.defaultLabel) {
        gpsBtn.dataset.defaultLabel = gpsLabel.textContent.trim() || 'موقعي';
      }
      const defaultGpsText = gpsBtn.dataset.defaultLabel;

      if (!navigator.geolocation) {
        gpsLabel.textContent = 'غير مدعوم';
        setTimeout(() => { gpsLabel.textContent = defaultGpsText; }, 3000);
        return;
      }

      gpsLabel.textContent = 'جاري التحديد...';
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude.toFixed(6);
          const lng = position.coords.longitude.toFixed(6);
          detectedLocation = `https://maps.google.com/?q=${lat},${lng}`;
          gpsLabel.textContent = 'تم تحديد موقعك';
          gpsBtn.classList.add('is-active');
          if (locationInput && !locationInput.value.trim()) {
            locationInput.value = 'موقعي على الخريطة (GPS)';
          }
        },
        () => {
          gpsLabel.textContent = 'اكتب الحي يدوياً';
          setTimeout(() => { gpsLabel.textContent = defaultGpsText; }, 3500);
        },
        { timeout: 10000 }
      );
      return;
    }

    const chip = target.closest('.taif-district-chip');
    if (chip) {
      const rawText = chip.textContent.trim();
      const locationInput = document.querySelector('.sayyaf-location-input');
      if (locationInput) {
        locationInput.value = rawText;
        const quoteSection = document.getElementById('quick-quote');
        if (quoteSection) {
          quoteSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        locationInput.focus();
      } else {
        const msg = `السلام عليكم ورحمة الله، أحتاج خدمة ${pageServiceName} في ${rawText} (الطائف).`;
        const whatsappUrl = `https://wa.me/966538972324?text=${encodeURIComponent(msg)}`;
        trackEvent('generate_lead', {
          event_category: 'conversion',
          event_label: 'district_chip_whatsapp',
          service_type: pageServiceName,
          district: rawText
        });
        openWhatsAppUrl(whatsappUrl);
      }
      return;
    }

    const link = target.closest('a');
    if (!link) return;
    const href = link.getAttribute('href') || '';

    if (href.startsWith('#') && href.length > 1) {
      const targetElement = document.querySelector(href);
      if (targetElement) {
        e.preventDefault();
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else if (href.startsWith('tel:')) {
      trackEvent('contact', { event_category: 'conversion', event_label: 'phone_call' });
    } else if (href.includes('wa.me')) {
      trackEvent('contact', { event_category: 'conversion', event_label: 'whatsapp_direct_click' });
    }
  });

  // 2. تفويض إرسال نماذج الواتساب
  document.addEventListener('submit', (e) => {
    const quoteForm = e.target.closest('.sayyaf-quote-form');
    if (!quoteForm) return;
    e.preventDefault();

    const serviceType = quoteForm.querySelector('[name="service_type"]')?.value || 'غير محدد';
    const acTypeEl = quoteForm.querySelector('[name="ac_type"]');
    const acCount = quoteForm.querySelector('[name="ac_count"]')?.value || '1';
    const district = quoteForm.querySelector('.sayyaf-location-input')?.value.trim() || 'الطائف';
    const notes = quoteForm.querySelector('[name="notes"]')?.value.trim() || '';

    let message = 'السلام عليكم ورحمة الله، أحتاج تسعير / حجز موعد مع صياف للتكييف:\n';
    message += `• نوع الخدمة: ${serviceType}\n`;
    if (acTypeEl && acTypeEl.value) {
      message += `• نوع المكيف: ${acTypeEl.value}\n`;
    }
    message += `• العدد: ${acCount}\n`;
    message += `• الحي / الموقع في الطائف: ${district}\n`;
    if (detectedLocation) {
      message += `• رابط الموقع الجغرافي: ${detectedLocation}\n`;
    }
    if (notes) {
      message += `• تفاصيل إضافية: ${notes}\n`;
    }

    const whatsappUrl = `https://wa.me/966538972324?text=${encodeURIComponent(message)}`;
    trackEvent('generate_lead', {
      event_category: 'conversion',
      event_label: 'whatsapp_quote_builder',
      service_type: serviceType,
      district: district
    });
    openWhatsAppUrl(whatsappUrl);
  });

  // 3. اختصارات لوحة المفاتيح للدرج الجانبي ورقاقات الأحياء
  document.addEventListener('keydown', (e) => {
    const drawer = getDrawer();
    if (drawer && drawer.classList.contains('is-open')) {
      if (e.key === 'Escape') {
        closeDrawer();
        return;
      }
      if (e.key === 'Tab') {
        const focusables = getDrawerFocusable(drawer);
        if (!focusables.length) return;
        const firstEl = focusables[0];
        const lastEl = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      const chip = e.target.closest('.taif-district-chip');
      if (chip) {
        e.preventDefault();
        chip.click();
      }
    }
  });

  // 4. مهام الخلفية غير الحرجة بعد اكتمال الرسم الأولي (Zero initial TBT)
  function initIdleFeatures() {
    const drawer = getDrawer();
    const drawerBackdrop = getBackdrop();

    if (drawer && !drawer.hasAttribute('inert')) {
      drawer.setAttribute('aria-hidden', 'true');
      drawer.inert = true;
    }

    if (drawerBackdrop) {
      drawerBackdrop.addEventListener('touchmove', (e) => {
        e.preventDefault();
      }, { passive: false });
    }

    if (drawer) {
      let touchStartX = 0;
      let touchCurrentX = 0;
      drawer.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0].clientX;
        touchCurrentX = touchStartX;
      }, { passive: true });
      drawer.addEventListener('touchmove', (e) => {
        touchCurrentX = e.touches[0].clientX;
        const diffX = touchCurrentX - touchStartX;
        if (diffX > 0) {
          drawer.style.transform = `translateX(${diffX}px)`;
        }
      }, { passive: true });
      drawer.addEventListener('touchend', () => {
        const diffX = touchCurrentX - touchStartX;
        drawer.style.transform = '';
        if (diffX > 65) {
          closeDrawer();
        }
        touchStartX = 0;
        touchCurrentX = 0;
      }, { passive: true });
    }

    // زر الرجوع إلى أعلى الصفحة (يُنشأ فقط عند التمرير الفعلي)
    let backToTopBtn = document.getElementById('sayyafBackToTop');
    function ensureBackToTopBtn() {
      if (backToTopBtn) return backToTopBtn;
      backToTopBtn = document.createElement('button');
      backToTopBtn.type = 'button';
      backToTopBtn.id = 'sayyafBackToTop';
      backToTopBtn.className = 'sayyaf-back-to-top';
      backToTopBtn.setAttribute('aria-label', 'الرجوع إلى أعلى الصفحة');
      backToTopBtn.setAttribute('title', 'الرجوع لأعلى الصفحة');
      backToTopBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 15l-6-6-6 6"/></svg>';
      backToTopBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      document.body.appendChild(backToTopBtn);
      return backToTopBtn;
    }

    let scrollTicking = false;
    window.addEventListener('scroll', () => {
      if (!scrollTicking) {
        window.requestAnimationFrame(() => {
          if (window.scrollY > 350) {
            ensureBackToTopBtn().classList.add('is-visible');
          } else if (backToTopBtn) {
            backToTopBtn.classList.remove('is-visible');
          }
          scrollTicking = false;
        });
        scrollTicking = true;
      }
    }, { passive: true });

    // تحميل خريطة جوجل عند الاقتراب الفعلي من مجال الرؤية
    const lazyMaps = document.querySelectorAll('iframe.sayyaf-lazy-map[data-src]');
    if (lazyMaps.length && 'IntersectionObserver' in window) {
      const mapObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const frame = entry.target;
            frame.src = frame.dataset.src;
            frame.removeAttribute('data-src');
            mapObserver.unobserve(frame);
          }
        });
      }, { rootMargin: '50px 0px' });
      lazyMaps.forEach((frame) => mapObserver.observe(frame));
    } else {
      lazyMaps.forEach((frame) => { frame.src = frame.dataset.src; });
    }

    // إيقاف شريط الأخبار المتحرك عند اللمس
    const tickerBar = document.querySelector('.sayyaf-ticker-bar');
    const tickerTrack = document.querySelector('.sayyaf-ticker-track');
    if (tickerBar && tickerTrack) {
      tickerBar.addEventListener('touchstart', () => {
        tickerTrack.style.animationPlayState = 'paused';
      }, { passive: true });
      tickerBar.addEventListener('touchend', () => {
        tickerTrack.style.animationPlayState = 'running';
      }, { passive: true });
    }
  }

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(initIdleFeatures, { timeout: 1500 });
  } else {
    setTimeout(initIdleFeatures, 300);
  }
});
