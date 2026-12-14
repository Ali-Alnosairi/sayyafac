/**
 * صياف للتكييف — الحاسبات الهندسية التفاعلية لمدينة الطائف والمملكة
 * 1. حاسبة اختيار حجم المكيف المناسب بالطن والـ BTU ومقاس النحاس والقاطع
 * 2. حاسبة استهلاك المكيف للكهرباء بالريال السعودي (تعرفة 2026 و 2027)
 */
(function () {
  'use strict';

  const WA_BASE = 'https://wa.me/966538972324?text=';

  function formatNumber(val, decimals) {
    const fixed = decimals ? Number(val).toFixed(decimals) : Math.round(val).toString();
    return Number(fixed).toLocaleString('en-US', {
      minimumFractionDigits: decimals || 0,
      maximumFractionDigits: decimals || 0
    });
  }

  function openWhatsApp(url) {
    const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    if (isMobile) {
      window.location.href = url;
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  function normalizeArabicDigits(str) {
    return String(str || '')
      .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[٫,]/g, '.')
      .trim();
  }

  function validateNumericInput(input, minVal, maxVal, errorEl, labelName) {
    if (!input) return { valid: true, value: 0 };
    const raw = normalizeArabicDigits(input.value);
    const num = parseFloat(raw);
    if (!raw || Number.isNaN(num) || num < minVal || num > maxVal) {
      input.setAttribute('aria-invalid', 'true');
      if (errorEl) {
        errorEl.textContent = `أدخل قيمة صحيحة لـ (${labelName}) بين ${minVal} و ${maxVal}.`;
      }
      return { valid: false, value: NaN };
    }
    input.removeAttribute('aria-invalid');
    if (errorEl) {
      errorEl.textContent = '';
    }
    return { valid: true, value: num };
  }

  /* ========================================================================
     1. حاسبة حجم المكيف المناسب لغرفتك في الطائف (BTU / طن + النحاس + القاطع)
     ======================================================================== */
  function initBtuCalculator() {
    const form = document.getElementById('btu-calculator-form');
    if (!form) return;

    const modeRadios = form.querySelectorAll('input[name="input_mode"]');
    const dimsFields = document.getElementById('btu-dims-fields');
    const areaField = document.getElementById('btu-area-field');
    const lengthInput = document.getElementById('btu-length');
    const widthInput = document.getElementById('btu-width');
    const directAreaInput = document.getElementById('btu-direct-area');
    const lengthErr = document.getElementById('btu-length-error');
    const widthErr = document.getElementById('btu-width-error');
    const areaErr = document.getElementById('btu-area-error');

    const heightSelect = document.getElementById('btu-height');
    const districtSelect = document.getElementById('btu-district');
    const floorSelect = document.getElementById('btu-floor');
    const sunSelect = document.getElementById('btu-sun');
    const usageSelect = document.getElementById('btu-usage');
    const occupantsSelect = document.getElementById('btu-occupants');
    const openStairsCheck = document.getElementById('btu-open-stairs');
    const heatDevicesCheck = document.getElementById('btu-heat-devices');
    const unitPrefSelect = document.getElementById('btu-unit-pref');
    const resetBtn = document.getElementById('btu-reset-btn');

    const resBox = document.getElementById('btu-results');
    const resLiveStatus = document.getElementById('btu-live-status');
    const outRecommended = document.getElementById('btu-out-recommended');
    const outLoad = document.getElementById('btu-out-load');
    const outLiquidPipe = document.getElementById('btu-out-liquid');
    const outSuctionPipe = document.getElementById('btu-out-suction');
    const outWallThick = document.getElementById('btu-out-thickness');
    const outBreaker = document.getElementById('btu-out-breaker');
    const outAdvisory = document.getElementById('btu-out-advisory');
    const outTaifTip = document.getElementById('btu-out-taif-tip');
    const elecBridgeLink = document.getElementById('btu-to-electricity-link');
    const waCtaLink = document.getElementById('btu-whatsapp-cta');

    const DISTRICT_BASES = {
      mountains: {
        base: 680,
        label: 'الهدا / الشفا / المرتفعات الباردة',
        winterNote: 'في مرتفعات الهدا والشفا، احرص على اختيار مكيف سبليت إنفرتر (حار / بارد) بمضخة حرارية لأن درجات الليل شتاءً تهبط لما دون 6 درجات مئوية.'
      },
      central: {
        base: 750,
        label: 'أحياء الطائف (شهار، الوسام، السداد، أم العراد، قروى...)',
        winterNote: 'مناخ الطائف المعتدل يتيح للمكيف الإنفرتر العمل بنصف طاقته ليلاً، مع التوصية بخيار حار/بارد لشتاء الطائف البارد.'
      },
      hotter: {
        base: 830,
        label: 'الحوية، الحلقة، القيم، السيل الصغير والكبير',
        winterNote: 'في الحوية والسيل والأحياء الشرقية ترتفع الحرارة صيفاً؛ التزم بمكيف تصنيف مناخي (T3) ولا تقلل السعة إذا كانت الواجهة غربية.'
      }
    };

    const UNIT_SPECS = [
      {
        btu: 12000,
        maxLoad: 12600,
        tonText: '1 طن',
        title: '12,000 وحدة (1 طن)',
        liquid: '1/4 بوصة (6.35 ملم)',
        suction: '3/8 بوصة (9.52 ملم)',
        thickness: '0.70 ملم (مولر أمريكي)',
        breaker: '16 – 20 أمبير (سلك 4 ملم)'
      },
      {
        btu: 18000,
        maxLoad: 18900,
        tonText: '1.5 طن',
        title: '18,000 وحدة (1.5 طن)',
        liquid: '1/4 بوصة (6.35 ملم)',
        suction: '1/2 بوصة (12.70 ملم)',
        thickness: '0.75 ملم (مولر أمريكي)',
        breaker: '20 أمبير (سلك 4 ملم)'
      },
      {
        btu: 24000,
        maxLoad: 25200,
        tonText: '2 طن',
        title: '24,000 وحدة (2 طن)',
        liquid: '1/4 أو 3/8 بوصة (حسب الموديل)',
        suction: '5/8 بوصة (15.88 ملم)',
        thickness: '0.80 ملم (مولر أمريكي)',
        breaker: '25 – 30 أمبير (سلك 6 ملم)'
      },
      {
        btu: 30000,
        maxLoad: 31500,
        tonText: '2.5 طن',
        title: '30,000 وحدة (2.5 طن)',
        liquid: '3/8 بوصة (9.52 ملم)',
        suction: '5/8 بوصة (15.88 ملم)',
        thickness: '0.85 ملم (مولر أمريكي)',
        breaker: '32 أمبير (سلك 6 ملم)'
      },
      {
        btu: 36000,
        maxLoad: 38200,
        tonText: '3 طن',
        title: '36,000 وحدة (3 طن)',
        liquid: '3/8 بوصة (9.52 ملم)',
        suction: '5/8 أو 3/4 بوصة (حسب الموديل)',
        thickness: '0.85 ملم (مولر أمريكي)',
        breaker: '40 أمبير (سلك 6 – 10 ملم)'
      }
    ];

    function getInputMode() {
      const checked = form.querySelector('input[name="input_mode"]:checked');
      return checked ? checked.value : 'dims';
    }

    function syncInputModeUI() {
      const mode = getInputMode();
      if (mode === 'area') {
        dimsFields.hidden = true;
        areaField.hidden = false;
      } else {
        dimsFields.hidden = false;
        areaField.hidden = true;
      }
    }

    let liveTimer = null;

    function calculateBtu(focusOnError) {
      const mode = getInputMode();
      let area = 0;

      if (mode === 'area') {
        const resA = validateNumericInput(directAreaInput, 4, 400, areaErr, 'المساحة بالمتر المربع');
        if (!resA.valid) {
          if (focusOnError) directAreaInput.focus();
          return;
        }
        area = resA.value;
      } else {
        const resL = validateNumericInput(lengthInput, 1.5, 35, lengthErr, 'طول الغرفة');
        const resW = validateNumericInput(widthInput, 1.5, 35, widthErr, 'عرض الغرفة');
        if (!resL.valid || !resW.valid) {
          if (focusOnError) (!resL.valid ? lengthInput : widthInput).focus();
          return;
        }
        area = resL.value * resW.value;
      }

      const heightMult = parseFloat(heightSelect.value) || 1;
      const districtKey = districtSelect.value || 'central';
      const districtInfo = DISTRICT_BASES[districtKey] || DISTRICT_BASES.central;
      const floorMult = parseFloat(floorSelect.value) || 1;
      const sunMult = parseFloat(sunSelect.value) || 1;
      const usageParts = (usageSelect.value || '1|0').split('|');
      const usageMult = parseFloat(usageParts[0]) || 1;
      const usageExtra = parseFloat(usageParts[1]) || 0;
      const occupantsExtra = parseFloat(occupantsSelect.value) || 0;
      const openMult = openStairsCheck && openStairsCheck.checked ? 1.18 : 1.0;
      const devicesExtra = heatDevicesCheck && heatDevicesCheck.checked ? 1800 : 0;
      const unitPref = unitPrefSelect ? unitPrefSelect.value : 'split';

      const rawLoad =
        area * districtInfo.base * heightMult * floorMult * sunMult * usageMult * openMult +
        usageExtra +
        occupantsExtra +
        devicesExtra;

      const requiredBTU = Math.round(rawLoad / 100) * 100;
      const requiredTons = requiredBTU / 12000;

      let chosen = null;
      let multiUnitMode = false;
      let multiCount = 1;
      let perUnitBtu = 24000;

      for (let i = 0; i < UNIT_SPECS.length; i++) {
        if (requiredBTU <= UNIT_SPECS[i].maxLoad) {
          chosen = UNIT_SPECS[i];
          break;
        }
      }

      if (!chosen) {
        multiUnitMode = true;
        if (requiredBTU <= 50000) {
          multiCount = 2;
          perUnitBtu = 24000;
          chosen = UNIT_SPECS[2];
        } else if (requiredBTU <= 62000) {
          multiCount = 2;
          perUnitBtu = 30000;
          chosen = UNIT_SPECS[3];
        } else {
          multiCount = Math.max(2, Math.ceil(requiredBTU / 30000));
          perUnitBtu = 30000;
          chosen = UNIT_SPECS[3];
        }
      }

      if (multiUnitMode) {
        if (unitPref === 'floor' && requiredBTU <= 62000) {
          const floorBtu = requiredBTU <= 49000 ? '48,000 وحدة (4 طن دولابي)' : '60,000 وحدة (5 طن دولابي)';
          outRecommended.textContent = `${floorBtu} — أو تقسيم على ${multiCount} × ${formatNumber(perUnitBtu)} وحدة سبليت`;
          outLiquidPipe.textContent = '3/8 بوصة (9.52 ملم)';
          outSuctionPipe.textContent = '3/4 أو 7/8 بوصة (حسب الموديل)';
          outWallThick.textContent = '0.90 ملم فأعلى';
          outBreaker.textContent = '45 – 63 أمبير (أحادي أو 3 فاز حسب الموديل)';
        } else {
          outRecommended.textContent = `${multiCount} أجهزة سبليت × ${formatNumber(perUnitBtu)} وحدة (إجمالي ${formatNumber(multiCount * perUnitBtu)} BTU)`;
          outLiquidPipe.textContent = `${chosen.liquid} (لكل وحدة)`;
          outSuctionPipe.textContent = `${chosen.suction} (لكل وحدة)`;
          outWallThick.textContent = chosen.thickness;
          outBreaker.textContent = `${chosen.breaker} (لكل وحدة خط مستقل)`;
        }
      } else {
        outRecommended.textContent = chosen.title;
        outLiquidPipe.textContent = chosen.liquid;
        outSuctionPipe.textContent = chosen.suction;
        outWallThick.textContent = chosen.thickness;
        outBreaker.textContent = chosen.breaker;
      }

      outLoad.textContent = `المساحة: ${formatNumber(area, 1)} م² | الحمل الحراري المقدر: ${formatNumber(requiredBTU)} BTU/ساعة (${formatNumber(requiredTons, 2)} طن تبريد)`;

      const advisories = [];
      if (!multiUnitMode) {
        const utilization = requiredBTU / chosen.btu;
        if (utilization > 0.96) {
          advisories.push(`تنبيه الحد الفاصل: الحمل المحسوب (${formatNumber(requiredBTU)} BTU) قريب جداً من سقف مقاس ${formatNumber(chosen.btu)}؛ إذا كانت الغرفة تُستخدم في عز الظهر أو غير معزولة فالأفضل اختيار ضاغط إنفرتر T3 أو الترقية للمقاس الأعلى.`);
          outAdvisory.className = 'sayyaf-advisory-box sayyaf-advisory-box--warn';
        } else {
          advisories.push(`مقاس مريح ومتوازن: سعة ${chosen.title} تغطي حمل غرفتك بأريحية دون إجهاد مستمر للضاغط، مع الحفاظ على طول نحاس لا يقل عن 3 أمتار لمنع الرنين.`);
          outAdvisory.className = 'sayyaf-advisory-box sayyaf-advisory-box--success';
        }
      } else {
        advisories.push(`المساحات الكبيرة المفتوحة: جهاز سبليت واحد 36,000 وحدة لن يكفي لتوزيع الهواء البارد في كافة الزوايا؛ توزيع التبريد على وحدتين (${multiCount} × ${formatNumber(perUnitBtu)}) أو استخدام مكيف دولابي يعطي راحة أعلى وتوفيراً أكبر في الكهرباء.`);
        outAdvisory.className = 'sayyaf-advisory-box sayyaf-advisory-box--warn';
      }

      if (unitPref === 'window' && requiredBTU > 25000) {
        advisories.push('ملاحظة مكيف الشباك: مقاسات الشباك المتوفرة في السوق لا تتجاوز 24,000 وحدة (2 طن) وكفاءتها الكهربائية أقل؛ لهذه المساحة يلزم مكيف سبليت أو وحدتان.');
      } else if (unitPref === 'concealed') {
        advisories.push('مكيف الكونسيلد المخفي: يتطلب تأسيس مجاري الدكت، عزل الصوف الصخري، وفتحات الصيانة بالجبس (Access Door) قبل الإغلاق النهائي للأسقف.');
      }

      if (chosen.btu === 24000) {
        advisories.push('ملاحظة تأسيس النحاس لمقاس 24,000 وحدة: بعض الموديلات الحديثة تأتي بخط سائل 1/4" وأخرى 3/8"؛ تأكد من كتالوج الجهاز قبل أعمال اللياسة.');
      }

      outAdvisory.textContent = advisories.join(' ');
      outTaifTip.textContent = `${districtInfo.winterNote} التزم عند التأسيس بنحاس مولر أمريكي مع عزل أرمفلكس 9 ملم وتفريغ الفاكيوم الإلزامي عند التركيب.`;

      if (elecBridgeLink) {
        const targetBtu = multiUnitMode ? perUnitBtu : chosen.btu;
        const unitCountParam = multiUnitMode ? multiCount : 1;
        const climateParam = districtKey === 'hotter' ? 'hot' : 'taif';
        elecBridgeLink.href = `/articles/ac-electricity-consumption-guide/?btu=${targetBtu}&units=${unitCountParam}&climate=${climateParam}#electricity-estimator`;
      }

      if (waCtaLink) {
        const msg =
          `السلام عليكم، حسبت سعة مكيف غرفتي في موقع صياف:\n` +
          `• المساحة: ${formatNumber(area, 1)} م² (${districtInfo.label})\n` +
          `• الحمل الحراري: ${formatNumber(requiredBTU)} BTU\n` +
          `• التوصية: ${outRecommended.textContent}\n` +
          `• مقاس النحاس المطلوب: سائل ${outLiquidPipe.textContent} / سحب ${outSuctionPipe.textContent}\n` +
          `• القاطع الكهربائي: ${outBreaker.textContent}\n` +
          `أرغب في استشارة أو حجز فني للتركيب / التأسيس.`;
        waCtaLink.href = WA_BASE + encodeURIComponent(msg);
      }

      resBox.hidden = false;
      if (resLiveStatus) {
        clearTimeout(liveTimer);
        liveTimer = setTimeout(() => {
          resLiveStatus.textContent = `النتيجة المحدثة: المقاس الموصى به ${outRecommended.textContent}، القاطع ${outBreaker.textContent}.`;
        }, 350);
      }
    }

    modeRadios.forEach((radio) => {
      radio.addEventListener('change', () => {
        syncInputModeUI();
        calculateBtu(false);
      });
    });

    [lengthInput, widthInput, directAreaInput].forEach((inp) => {
      if (!inp) return;
      inp.addEventListener('input', () => {
        inp.removeAttribute('aria-invalid');
        const errEl = document.getElementById(inp.id + '-error');
        if (errEl) errEl.textContent = '';
        calculateBtu(false);
      });
      inp.addEventListener('blur', () => {
        if (inp === lengthInput) validateNumericInput(inp, 1.5, 35, lengthErr, 'طول الغرفة');
        if (inp === widthInput) validateNumericInput(inp, 1.5, 35, widthErr, 'عرض الغرفة');
        if (inp === directAreaInput) validateNumericInput(inp, 4, 400, areaErr, 'المساحة بالمتر المربع');
      });
    });

    [heightSelect, districtSelect, floorSelect, sunSelect, usageSelect, occupantsSelect, openStairsCheck, heatDevicesCheck, unitPrefSelect].forEach((ctrl) => {
      if (!ctrl) return;
      ctrl.addEventListener('change', () => calculateBtu(false));
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      calculateBtu(true);
      resBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        form.reset();
        syncInputModeUI();
        [lengthInput, widthInput, directAreaInput].forEach((el) => {
          if (el) el.removeAttribute('aria-invalid');
        });
        [lengthErr, widthErr, areaErr].forEach((el) => {
          if (el) el.textContent = '';
        });
        calculateBtu(false);
      });
    }

    if (waCtaLink) {
      waCtaLink.addEventListener('click', (e) => {
        e.preventDefault();
        openWhatsApp(waCtaLink.href);
      });
    }

    syncInputModeUI();
    calculateBtu(false);
  }

  /* ========================================================================
     2. حاسبة استهلاك المكيف بالريال السعودي (تعرفة 2026 / يناير 2027)
     ======================================================================== */
  function initElectricityEstimator() {
    const form = document.getElementById('electricity-calculator-form');
    if (!form) return;

    const btuSelect = document.getElementById('elec-btu');
    const unitsInput = document.getElementById('elec-units');
    const unitsErr = document.getElementById('elec-units-error');
    const hoursRange = document.getElementById('elec-hours-range');
    const hoursInput = document.getElementById('elec-hours');
    const hoursErr = document.getElementById('elec-hours-error');
    const daysInput = document.getElementById('elec-days');
    const daysErr = document.getElementById('elec-days-error');
    const hoursPills = form.querySelectorAll('.sayyaf-quick-pill[data-hours]');

    const tariffRadios = form.querySelectorAll('input[name="tariff_regime"]');
    const slabRadios = form.querySelectorAll('input[name="slab_mode"]');
    const climateSelect = document.getElementById('elec-climate');
    const tempSelect = document.getElementById('elec-temp');
    const conditionSelect = document.getElementById('elec-condition');
    const vatCheckbox = document.getElementById('elec-vat');
    const customToggle = document.getElementById('elec-custom-toggle');
    const customWrap = document.getElementById('elec-custom-wrap');
    const customWattsInput = document.getElementById('elec-custom-watts');
    const customWattsErr = document.getElementById('elec-custom-watts-error');
    const resetBtn = document.getElementById('elec-reset-btn');

    const resBox = document.getElementById('elec-results');
    const resLiveStatus = document.getElementById('elec-live-status');
    const outSummaryBadge = document.getElementById('elec-summary-badge');

    const invPriceEl = document.getElementById('elec-inv-sar');
    const invDayEl = document.getElementById('elec-inv-day');
    const invKwhEl = document.getElementById('elec-inv-kwh');
    const invYearEl = document.getElementById('elec-inv-year');
    const invBarEl = document.getElementById('elec-inv-bar');
    const invSaveEl = document.getElementById('elec-inv-savings');

    const stdPriceEl = document.getElementById('elec-std-sar');
    const stdDayEl = document.getElementById('elec-std-day');
    const stdKwhEl = document.getElementById('elec-std-kwh');
    const stdYearEl = document.getElementById('elec-std-year');
    const stdBarEl = document.getElementById('elec-std-bar');

    const winCard = document.getElementById('elec-win-card');
    const winTitleEl = document.getElementById('elec-win-title');
    const winTagEl = document.getElementById('elec-win-tag');
    const winPriceEl = document.getElementById('elec-win-sar');
    const winDayEl = document.getElementById('elec-win-day');
    const winKwhEl = document.getElementById('elec-win-kwh');
    const winYearEl = document.getElementById('elec-win-year');
    const winBarEl = document.getElementById('elec-win-bar');
    const winNoteEl = document.getElementById('elec-win-note');

    const tariffDiffBox = document.getElementById('elec-tariff-diff-box');
    const slabAlertBox = document.getElementById('elec-slab-alert');
    const maintenanceTipBox = document.getElementById('elec-maint-tip');
    const elecWaBtn = document.getElementById('elec-whatsapp-cta');

    const POWER_PROFILE = {
      '12000': { invKw: 0.52, stdKw: 0.84, winKw: 1.08, hasWindow: true },
      '18000': { invKw: 0.78, stdKw: 1.24, winKw: 1.58, hasWindow: true },
      '24000': { invKw: 1.08, stdKw: 1.72, winKw: 2.22, hasWindow: true },
      '30000': { invKw: 1.42, stdKw: 2.18, winKw: null, hasWindow: false },
      '36000': { invKw: 1.72, stdKw: 2.65, winKw: null, hasWindow: false }
    };

    const TARIFFS = {
      '2027-res': {
        label: 'السكني الجديد (من يناير 2027)',
        r1: 0.21,
        r2: 0.33,
        fixedNote: 'تنبيه 2027: تُضاف تعريفة ثابتة للعداد السكني على الفاتورة الكلية حسب القاطع (70–100 ريال قبل الضريبة) وليس لكل مكيف.'
      },
      '2026-res': {
        label: 'السكني الحالي (حتى ديسمبر 2026)',
        r1: 0.18,
        r2: 0.30,
        fixedNote: 'التعرفة السكنية لعام 2026: 18 هللة للشريحة الأولى و30 هللة للثانية، مع رسوم خدمة العداد (10 ريال غالباً قبل الضريبة).'
      },
      '2027-com': {
        label: 'القطاع التجاري 2027 (محلات ومكاتب)',
        r1: 0.25,
        r2: 0.35,
        fixedNote: 'القطاع التجاري 2027: 25 هللة حتى 6,000 ك.و.س و35 هللة لما زاد، إضافةً إلى تعريفة ثابتة للعداد تبدأ من 350 ريالاً حسب القاطع.'
      }
    };

    function calcSlabCost(acKwh, baselineKwh, r1, r2, includeVat) {
      let cost = 0;
      let slab2Kwh = 0;
      if (baselineKwh >= 6000) {
        slab2Kwh = acKwh;
        cost = acKwh * r2;
      } else if (baselineKwh + acKwh <= 6000) {
        cost = acKwh * r1;
      } else {
        const s1 = 6000 - baselineKwh;
        slab2Kwh = acKwh - s1;
        cost = s1 * r1 + slab2Kwh * r2;
      }
      if (includeVat) cost *= 1.15;
      return { cost, slab2Kwh };
    }

    function applyUrlParams() {
      const params = new URLSearchParams(window.location.search);
      const btu = params.get('btu');
      const units = params.get('units');
      const climate = params.get('climate');
      if (btu && POWER_PROFILE[btu] && btuSelect) btuSelect.value = btu;
      if (units && unitsInput) {
        const u = Math.min(12, Math.max(1, parseInt(units, 10) || 1));
        unitsInput.value = String(u);
      }
      if (climate && climateSelect) {
        if (climate === 'hot') climateSelect.value = 'hot';
        else if (climate === 'taif') climateSelect.value = 'taif';
      }
    }

    function syncHoursPills(val) {
      hoursPills.forEach((pill) => {
        const pVal = parseFloat(pill.dataset.hours);
        pill.setAttribute('aria-pressed', Math.abs(pVal - val) < 0.01 ? 'true' : 'false');
      });
    }

    let liveTimer = null;

    function calculateElectricity(focusOnError) {
      const uRes = validateNumericInput(unitsInput, 1, 12, unitsErr, 'عدد المكيفات');
      const hRes = validateNumericInput(hoursInput, 1, 24, hoursErr, 'ساعات التشغيل اليومية');
      const dRes = validateNumericInput(daysInput, 1, 31, daysErr, 'أيام التشغيل بالشهر');

      if (!uRes.valid || !hRes.valid || !dRes.valid) {
        if (focusOnError) (!uRes.valid ? unitsInput : !hRes.valid ? hoursInput : daysInput).focus();
        return;
      }

      let customKw = null;
      if (customToggle && customToggle.checked && customWattsInput) {
        const wRes = validateNumericInput(customWattsInput, 300, 7500, customWattsErr, 'الواط الفعلي للمكيف');
        if (!wRes.valid) {
          if (focusOnError) customWattsInput.focus();
          return;
        }
        customKw = wRes.value / 1000;
      }

      const btuKey = btuSelect.value || '18000';
      const profile = POWER_PROFILE[btuKey] || POWER_PROFILE['18000'];
      const units = uRes.value;
      const hours = hRes.value;
      const days = dRes.value;

      const tariffKey = (form.querySelector('input[name="tariff_regime"]:checked') || {}).value || '2027-res';
      const tariff = TARIFFS[tariffKey] || TARIFFS['2027-res'];

      const slabMode = (form.querySelector('input[name="slab_mode"]:checked') || {}).value || 'realistic';
      const baselineKwh = slabMode === 'slab1' ? 0 : slabMode === 'slab2' ? 6000 : 1800;

      const climateMode = climateSelect.value || 'taif';
      const climateMult = climateMode === 'hot' ? 1.15 : climateMode === 'winter' ? 0.92 : 0.96;
      const tempMult = parseFloat(tempSelect.value) || 1.0;
      const condMult = parseFloat(conditionSelect.value) || 1.0;
      const includeVat = !!(vatCheckbox && vatCheckbox.checked);

      const combinedMult = climateMult * tempMult * condMult;

      const invKw = (customKw !== null ? customKw * 0.48 : profile.invKw) * combinedMult;
      const stdKw = (customKw !== null ? customKw * 0.76 : profile.stdKw) * combinedMult;

      const invKwh = invKw * units * hours * days;
      const stdKwh = stdKw * units * hours * days;

      const invCalc = calcSlabCost(invKwh, baselineKwh, tariff.r1, tariff.r2, includeVat);
      const stdCalc = calcSlabCost(stdKwh, baselineKwh, tariff.r1, tariff.r2, includeVat);

      let card3Kwh = 0;
      let card3Calc = { cost: 0, slab2Kwh: 0 };
      const isWinterMode = climateMode === 'winter';

      if (isWinterMode) {
        const heaterKw = 1.85;
        card3Kwh = heaterKw * units * hours * days;
        card3Calc = calcSlabCost(card3Kwh, baselineKwh, tariff.r1, tariff.r2, includeVat);
        winTitleEl.textContent = 'دفاية كهربائية (2000 واط)';
        winTagEl.textContent = 'أعلى استهلاكاً شتاءً';
        winNoteEl.textContent = 'الدفاية تستهلك 1 واط كهرباء لكل 1 واط حرارة؛ بينما السبليت مضخة حرارية تعطي 2.5–3 أضعاف الدفء بنفس الكهرباء.';
        winCard.classList.add('sayyaf-unit-card--high');
      } else if (profile.hasWindow && profile.winKw) {
        const winKw = profile.winKw * combinedMult;
        card3Kwh = winKw * units * hours * days;
        card3Calc = calcSlabCost(card3Kwh, baselineKwh, tariff.r1, tariff.r2, includeVat);
        winTitleEl.textContent = 'مكيف شباك تقليدي';
        winTagEl.textContent = 'كفاءة أقل (EER منخفض)';
        winNoteEl.textContent = 'مكيف الشباك يفقد جزءاً من البرودة عبر فتحة الجدار ويعمل بكمبروسر ثابت مما يرفع الفاتورة صيفاً.';
        winCard.classList.add('sayyaf-unit-card--high');
      } else {
        winTitleEl.textContent = 'مكيف شباك (غير متوفر)';
        winTagEl.textContent = 'سعات كبرى';
        winNoteEl.textContent = `مقاس ${formatNumber(parseInt(btuKey, 10))} وحدة يتوفر حصراً كسبليت أو دولابي أو مخفي ولا يُصنع بمقاس شباك.`;
        winCard.classList.remove('sayyaf-unit-card--high');
      }

      const maxCost = Math.max(invCalc.cost, stdCalc.cost, card3Calc.cost, 1);

      invPriceEl.textContent = formatNumber(invCalc.cost, 1);
      invDayEl.textContent = `${formatNumber(invCalc.cost / days, 2)} ريال / يوم`;
      invKwhEl.textContent = `${formatNumber(invKwh)} ك.و.س / شهر`;
      const seasonMonths = isWinterMode ? 4 : 8;
      invYearEl.textContent = `الموسم (${seasonMonths} أشهر): ~${formatNumber(invCalc.cost * seasonMonths)} ريال`;
      invBarEl.style.width = `${Math.max(12, Math.round((invCalc.cost / maxCost) * 100))}%`;

      const saveVsStd = Math.max(0, stdCalc.cost - invCalc.cost);
      const saveVsCard3 = card3Kwh > 0 ? Math.max(0, card3Calc.cost - invCalc.cost) : 0;
      invSaveEl.textContent = card3Kwh > 0
        ? `يوفر شهرياً ~${formatNumber(saveVsStd)} ريال مقارنة بالعادي، و ~${formatNumber(saveVsCard3)} ريال مقارنة بـ${isWinterMode ? 'الدفاية' : 'الشباك'} (${formatNumber(saveVsCard3 * seasonMonths)} ريال بالموسم).`
        : `يوفر شهرياً ~${formatNumber(saveVsStd)} ريال مقارنة بالسبليت العادي (~${formatNumber(saveVsStd * seasonMonths)} ريال بالموسم).`;

      stdPriceEl.textContent = formatNumber(stdCalc.cost, 1);
      stdDayEl.textContent = `${formatNumber(stdCalc.cost / days, 2)} ريال / يوم`;
      stdKwhEl.textContent = `${formatNumber(stdKwh)} ك.و.س / شهر`;
      stdYearEl.textContent = `الموسم (${seasonMonths} أشهر): ~${formatNumber(stdCalc.cost * seasonMonths)} ريال`;
      stdBarEl.style.width = `${Math.max(15, Math.round((stdCalc.cost / maxCost) * 100))}%`;

      if (card3Kwh > 0) {
        winPriceEl.textContent = formatNumber(card3Calc.cost, 1);
        winDayEl.textContent = `${formatNumber(card3Calc.cost / days, 2)} ريال / يوم`;
        winKwhEl.textContent = `${formatNumber(card3Kwh)} ك.و.س / شهر`;
        winYearEl.textContent = `الموسم (${seasonMonths} أشهر): ~${formatNumber(card3Calc.cost * seasonMonths)} ريال`;
        winBarEl.style.width = `${Math.max(15, Math.round((card3Calc.cost / maxCost) * 100))}%`;
      } else {
        winPriceEl.textContent = '—';
        winDayEl.textContent = 'غير متاح للشباك';
        winKwhEl.textContent = 'ينصح بسبليت إنفرتر';
        winYearEl.textContent = 'أو دولابي للمساحات الكبرى';
        winBarEl.style.width = '0%';
      }

      if (outSummaryBadge) {
        const vatText = includeVat ? 'شامل 15% ضريبة' : 'قبل الضريبة';
        outSummaryBadge.textContent = `${units} مكيف × ${hours} ساعة/يوم • ${tariff.label} (${vatText})`;
      }

      const res2026 = calcSlabCost(invKwh, baselineKwh, 0.18, 0.30, includeVat);
      const res2027 = calcSlabCost(invKwh, baselineKwh, 0.21, 0.33, includeVat);
      const std2026 = calcSlabCost(stdKwh, baselineKwh, 0.18, 0.30, includeVat);
      const std2027 = calcSlabCost(stdKwh, baselineKwh, 0.21, 0.33, includeVat);
      const invDelta = res2027.cost - res2026.cost;
      const stdDelta = std2027.cost - std2026.cost;
      tariffDiffBox.textContent =
        `فرق تعرفة يناير 2027 الجديدة (21 / 33 هللة مقابل 18 / 30 هللة في 2026): يضيف نحو +${formatNumber(invDelta, 1)} ريال/شهر لمكيف الإنفرتر، مقابل +${formatNumber(stdDelta, 1)} ريال/شهر للسبليت العادي. ${tariff.fixedNote}`;

      if (stdCalc.slab2Kwh > 0 || invCalc.slab2Kwh > 0) {
        slabAlertBox.hidden = false;
        slabAlertBox.textContent = `تنبيه تجاوز الشريحة الأولى (6,000 ك.و.س): بهذا العدد وساعات التشغيل يدخل جزء من استهلاك المكيف (${formatNumber(stdCalc.slab2Kwh)} ك.و.س في العادي) إلى تسعيرة الشريحة الثانية المرتفعة (${Math.round(tariff.r2 * 100)} هللة قبل الضريبة). ضبط الريموت على 24°م واستخدام الإنفرتر يبقيانك غالباً داخل الشريحة الأرخص.`;
      } else {
        slabAlertBox.hidden = true;
      }

      if (condMult > 1.0) {
        const cleanInv = calcSlabCost(invKwh / condMult, baselineKwh, tariff.r1, tariff.r2, includeVat);
        const cleanStd = calcSlabCost(stdKwh / condMult, baselineKwh, tariff.r1, tariff.r2, includeVat);
        const wastedStd = stdCalc.cost - cleanStd.cost;
        const wastedInv = invCalc.cost - cleanInv.cost;
        maintenanceTipBox.hidden = false;
        maintenanceTipBox.textContent =
          `هدر كهربائي قابل للتوفير فوراً: اختيارك لحالة (${conditionSelect.options[conditionSelect.selectedIndex].text}) يرفع فاتورتك بنحو ${formatNumber(wastedInv, 1)} إلى ${formatNumber(wastedStd, 1)} ريال كل شهر دون أي تبريد إضافي! غسيل المكيف العميق بالموقع أو فحص الفريون يعيد كفاءته ويوفر هذه القيمة شهرياً.`;
      } else {
        maintenanceTipBox.hidden = true;
      }

      if (elecWaBtn) {
        const msg =
          `السلام عليكم، حسبت استهلاك التكييف في موقع صياف:\n` +
          `• السعة: ${formatNumber(parseInt(btuKey, 10))} وحدة × ${units} جهاز (${hours} ساعة/يوم)\n` +
          `• تقدير فاتورة الإنفرتر: ${formatNumber(invCalc.cost, 1)} ريال/شهر\n` +
          `• تقدير فاتورة العادي: ${formatNumber(stdCalc.cost, 1)} ريال/شهر\n` +
          `أرغب في استشارة لرفع كفاءة التبريد وتقليل الفاتورة (غسيل / فحص فريون / تركيب).`;
        elecWaBtn.href = WA_BASE + encodeURIComponent(msg);
      }

      resBox.hidden = false;
      if (resLiveStatus) {
        clearTimeout(liveTimer);
        liveTimer = setTimeout(() => {
          resLiveStatus.textContent = `تم التحديث: التكلفة الشهرية للإنفرتر ${formatNumber(invCalc.cost, 1)} ريال، وللسبليت العادي ${formatNumber(stdCalc.cost, 1)} ريال.`;
        }, 350);
      }
    }

    if (hoursRange && hoursInput) {
      hoursRange.addEventListener('input', () => {
        hoursInput.value = hoursRange.value;
        hoursInput.removeAttribute('aria-invalid');
        if (hoursErr) hoursErr.textContent = '';
        syncHoursPills(parseFloat(hoursRange.value));
        calculateElectricity(false);
      });
      hoursInput.addEventListener('input', () => {
        const v = parseFloat(normalizeArabicDigits(hoursInput.value));
        if (!Number.isNaN(v) && v >= 1 && v <= 24) {
          hoursRange.value = String(v);
          syncHoursPills(v);
        }
        hoursInput.removeAttribute('aria-invalid');
        if (hoursErr) hoursErr.textContent = '';
        calculateElectricity(false);
      });
      hoursInput.addEventListener('blur', () => {
        validateNumericInput(hoursInput, 1, 24, hoursErr, 'ساعات التشغيل اليومية');
      });
    }

    hoursPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const h = parseFloat(pill.dataset.hours);
        if (hoursInput) hoursInput.value = String(h);
        if (hoursRange) hoursRange.value = String(h);
        syncHoursPills(h);
        calculateElectricity(false);
      });
    });

    [unitsInput, daysInput, customWattsInput].forEach((inp) => {
      if (!inp) return;
      inp.addEventListener('input', () => {
        inp.removeAttribute('aria-invalid');
        const err = document.getElementById(inp.id + '-error');
        if (err) err.textContent = '';
        calculateElectricity(false);
      });
      inp.addEventListener('blur', () => {
        if (inp === unitsInput) validateNumericInput(inp, 1, 12, unitsErr, 'عدد المكيفات');
        if (inp === daysInput) validateNumericInput(inp, 1, 31, daysErr, 'أيام التشغيل');
        if (inp === customWattsInput && customToggle && customToggle.checked) {
          validateNumericInput(inp, 300, 7500, customWattsErr, 'الواط الفعلي للمكيف');
        }
      });
    });

    if (customToggle && customWrap) {
      customToggle.addEventListener('change', () => {
        customWrap.hidden = !customToggle.checked;
        calculateElectricity(false);
      });
    }

    [btuSelect, climateSelect, tempSelect, conditionSelect, vatCheckbox].forEach((ctrl) => {
      if (ctrl) ctrl.addEventListener('change', () => calculateElectricity(false));
    });

    tariffRadios.forEach((r) => r.addEventListener('change', () => calculateElectricity(false)));
    slabRadios.forEach((r) => r.addEventListener('change', () => calculateElectricity(false)));

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        form.reset();
        if (customWrap) customWrap.hidden = true;
        [unitsInput, hoursInput, daysInput, customWattsInput].forEach((el) => {
          if (el) el.removeAttribute('aria-invalid');
        });
        [unitsErr, hoursErr, daysErr, customWattsErr].forEach((el) => {
          if (el) el.textContent = '';
        });
        if (hoursRange && hoursInput) hoursRange.value = hoursInput.value;
        syncHoursPills(parseFloat(hoursInput ? hoursInput.value : 10));
        calculateElectricity(false);
      });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      calculateElectricity(true);
      resBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    if (elecWaBtn) {
      elecWaBtn.addEventListener('click', (e) => {
        e.preventDefault();
        openWhatsApp(elecWaBtn.href);
      });
    }

    applyUrlParams();
    syncHoursPills(parseFloat(hoursInput ? hoursInput.value : 10));
    calculateElectricity(false);
  }

  document.addEventListener('DOMContentLoaded', () => {
    initBtuCalculator();
    initElectricityEstimator();
  });
})();
