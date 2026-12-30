import {
  COVERS,
  DEFAULT_DOC,
  DAILY_NOTES,
  BACKLINK_NOTES,
  TEMPLATES,
  PRICING_PLANS,
} from '../data/documents.js';

const STORAGE_KEYS = {
  doc: 'forma_doc_state_v1',
  daily: 'forma_daily_state_v1',
  account: 'forma_demo_account_v1',
};

function readStorage(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function slugify(text) {
  const cleaned = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 32);
  return cleaned || 'untitled-page';
}

function getCoverById(coverId) {
  return COVERS.find((c) => c.id === coverId) || COVERS[0];
}

export function createFormaUI() {
  const savedDoc = readStorage(STORAGE_KEYS.doc);
  let docState =
    savedDoc && typeof savedDoc.title === 'string' && Array.isArray(savedDoc.checklist)
      ? { ...clone(DEFAULT_DOC), ...savedDoc }
      : clone(DEFAULT_DOC);
  let isPublished = Boolean(savedDoc?.isPublished);
  let subPageOpen = false;

  const savedDaily = readStorage(STORAGE_KEYS.daily);
  let dailyTasksByDay = savedDaily?.tasksByDay || {};
  let activeDayId = savedDaily?.activeDayId || 'wed-30';
  if (!DAILY_NOTES.some((d) => d.id === activeDayId)) {
    activeDayId = 'wed-30';
  }

  let activeBacklinkId = BACKLINK_NOTES[0].id;
  let activeTemplateId = TEMPLATES[0].id;
  let billingInterval = 'monthly';
  let selectedUse = 'Writing & briefs';
  let activePlanLabel = 'Free';
  let demoAccount = readStorage(STORAGE_KEYS.account);
  let toastTimer = null;
  let lastFocusedEl = null;

  // DOM References
  const canvas = document.getElementById('forma-canvas');
  const docBreadcrumb = document.getElementById('doc-breadcrumb');
  const docSaveStatus = document.getElementById('doc-save-status');
  const docPublishedBadge = document.getElementById('doc-published-badge');
  const docCoverWrap = document.getElementById('doc-cover-wrap');
  const docCoverImg = document.getElementById('doc-cover-img');
  const docCoverCaption = document.getElementById('doc-cover-caption');
  const coverCycleBtn = document.getElementById('cover-cycle-btn');
  const coverCycleLabel = document.getElementById('cover-cycle-label');
  const coverToggleBtn = document.getElementById('cover-toggle-btn');

  const docMainView = document.getElementById('doc-main-view');
  const docSubpageView = document.getElementById('doc-subpage-view');
  const docCategoryTag = document.getElementById('doc-category-tag');
  const docUpdatedLabel = document.getElementById('doc-updated-label');
  const docTitleEl = document.getElementById('doc-title');
  const docLeadEl = document.getElementById('doc-lead');
  const docCalloutLabel = document.getElementById('doc-callout-label');
  const docCalloutText = document.getElementById('doc-callout-text');
  const checklistProgressText = document.getElementById('checklist-progress-text');
  const checklistProgressFill = document.getElementById('checklist-progress-fill');
  const docChecklistEl = document.getElementById('doc-checklist');

  const subpageCardTrigger = document.getElementById('subpage-card-trigger');
  const subpageCardThumb = document.getElementById('subpage-card-thumb');
  const subpageCardTitle = document.getElementById('subpage-card-title');
  const subpageCardMeta = document.getElementById('subpage-card-meta');
  const subpageBackBtn = document.getElementById('subpage-back-btn');
  const subpageParentChip = document.getElementById('subpage-parent-chip');
  const subpageTitleEl = document.getElementById('subpage-title');
  const subpageIntroEl = document.getElementById('subpage-intro');
  const subpageBlocksEl = document.getElementById('subpage-blocks');

  const publishBtn = document.getElementById('publish-btn');
  const publishPopover = document.getElementById('publish-popover');
  const publishSwitch = document.getElementById('publish-switch');
  const publishUrlEl = document.getElementById('publish-url');
  const copyLinkBtn = document.getElementById('copy-link-btn');
  const popoverStatusText = document.getElementById('popover-status-text');

  const dailyStripEl = document.getElementById('daily-strip');
  const dailyDateTitle = document.getElementById('daily-date-title');
  const dailyTodayPill = document.getElementById('daily-today-pill');
  const dailyFocusEl = document.getElementById('daily-focus');
  const dailyProgressPill = document.getElementById('daily-progress-pill');
  const dailyTasksEl = document.getElementById('daily-tasks');
  const dailyLinksEl = document.getElementById('daily-links');

  const miniDocPreview = document.getElementById('mini-doc-preview');
  const miniBrowser = document.getElementById('mini-browser');
  const backlinkChipsEl = document.getElementById('backlink-chips');
  const backlinkTitleEl = document.getElementById('backlink-title');
  const backlinkCountEl = document.getElementById('backlink-count');
  const backlinkExcerptEl = document.getElementById('backlink-excerpt');
  const backlinkConnectedEl = document.getElementById('backlink-connected');

  const templateTabsEl = document.getElementById('template-tabs');
  const templateCoverImg = document.getElementById('template-cover-img');
  const templateReadingTime = document.getElementById('template-reading-time');
  const templateCategory = document.getElementById('template-category');
  const templateBlockCount = document.getElementById('template-block-count');
  const templateTitle = document.getElementById('template-title');
  const templateSummary = document.getElementById('template-summary');
  const templateOutline = document.getElementById('template-outline');
  const templateCalloutText = document.getElementById('template-callout-text');
  const templateThemeNote = document.getElementById('template-theme-note');
  const loadTemplateBtn = document.getElementById('load-template-btn');

  const pricingGridEl = document.getElementById('pricing-grid');
  const headerSigninBtn = document.getElementById('header-signin-btn');
  const headerTryBtn = document.getElementById('header-try-btn');
  const heroStartBtn = document.getElementById('hero-start-btn');

  const demoModal = document.getElementById('demo-modal');
  const demoModalClose = document.getElementById('demo-modal-close');
  const demoModalFormView = document.getElementById('demo-modal-form-view');
  const demoModalSuccess = document.getElementById('demo-modal-success');
  const demoModalPlan = document.getElementById('demo-modal-plan');
  const demoModalTitle = document.getElementById('demo-modal-title');
  const demoForm = document.getElementById('demo-access-form');
  const demoWorkspaceInput = document.getElementById('demo-workspace-input');
  const demoEmailInput = document.getElementById('demo-email-input');
  const demoFormError = document.getElementById('demo-form-error');
  const demoSuccessText = document.getElementById('demo-success-text');
  const demoDoneBtn = document.getElementById('demo-done-btn');
  const demoResetBtn = document.getElementById('demo-reset-btn');
  const toastEl = document.getElementById('toast');

  function showToast(message) {
    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.hidden = false;
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  function persistDoc() {
    writeStorage(STORAGE_KEYS.doc, { ...docState, isPublished });
    if (docSaveStatus) {
      docSaveStatus.textContent = 'Saved locally';
    }
  }

  function persistDaily() {
    writeStorage(STORAGE_KEYS.daily, {
      activeDayId,
      tasksByDay: dailyTasksByDay,
    });
  }

  function updatePublishUI() {
    const slug = docState.slug || slugify(docState.title);
    if (publishUrlEl) {
      publishUrlEl.textContent = `forma.page/${slug}`;
    }
    if (publishSwitch) {
      publishSwitch.checked = isPublished;
    }
    if (docPublishedBadge) {
      docPublishedBadge.hidden = !isPublished;
    }
    if (popoverStatusText) {
      popoverStatusText.textContent = isPublished
        ? 'Live · Anyone with the link can view'
        : 'Draft · Private to your workspace';
    }
  }

  function renderChecklist() {
    if (!docChecklistEl) return;
    docChecklistEl.replaceChildren();

    const items = docState.checklist || [];
    const doneCount = items.filter((item) => item.done).length;
    const total = items.length || 1;
    const pct = Math.round((doneCount / total) * 100);

    if (checklistProgressText) {
      checklistProgressText.textContent = `${doneCount} of ${items.length} completed`;
    }
    if (checklistProgressFill) {
      checklistProgressFill.style.width = `${pct}%`;
    }

    items.forEach((item) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `check-item${item.done ? ' is-done' : ''}`;
      btn.setAttribute('aria-pressed', String(Boolean(item.done)));

      const box = document.createElement('span');
      box.className = 'check-box';
      box.setAttribute('aria-hidden', 'true');
      box.textContent = item.done ? '✓' : '';

      const text = document.createElement('span');
      text.className = 'check-text';
      text.textContent = item.text;

      btn.append(box, text);
      btn.addEventListener('click', () => {
        item.done = !item.done;
        docState.updatedLabel = 'Updated just now';
        if (docUpdatedLabel) docUpdatedLabel.textContent = docState.updatedLabel;
        renderChecklist();
        persistDoc();
      });

      li.appendChild(btn);
      docChecklistEl.appendChild(li);
    });
  }

  function renderSubPage() {
    const sub = docState.subPage || DEFAULT_DOC.subPage;
    const thumbCover = getCoverById(sub.coverId);

    if (subpageCardThumb) {
      subpageCardThumb.src = thumbCover.src;
      subpageCardThumb.alt = '';
    }
    if (subpageCardTitle) subpageCardTitle.textContent = sub.title;
    if (subpageCardMeta) subpageCardMeta.textContent = sub.meta || '3 blocks · Nested page';
    if (subpageParentChip) subpageParentChip.textContent = docState.title;
    if (subpageTitleEl) subpageTitleEl.textContent = sub.title;
    if (subpageIntroEl) subpageIntroEl.textContent = sub.intro;

    if (!subpageBlocksEl) return;
    subpageBlocksEl.replaceChildren();

    // Block 1: Color palette swatch card
    const paletteBlock = document.createElement('div');
    paletteBlock.className = 'sub-block-card';
    const paletteLabel = document.createElement('span');
    paletteLabel.className = 'sub-block-label';
    paletteLabel.textContent = '01 · Palette tokens';
    const swatchGrid = document.createElement('div');
    swatchGrid.className = 'swatch-grid';

    (sub.palette || []).forEach((sw) => {
      const item = document.createElement('div');
      item.className = 'swatch-item';
      const chip = document.createElement('div');
      chip.className = `swatch-chip${sw.border ? ' has-border' : ''}`;
      chip.style.backgroundColor = sw.hex;
      const name = document.createElement('span');
      name.className = 'swatch-name';
      name.textContent = sw.name;
      const hex = document.createElement('span');
      hex.className = 'swatch-hex tabular-nums';
      hex.textContent = sw.hex;
      item.append(chip, name, hex);
      swatchGrid.appendChild(item);
    });
    paletteBlock.append(paletteLabel, swatchGrid);

    // Block 2: Editorial typography note
    const typoBlock = document.createElement('div');
    typoBlock.className = 'sub-block-card';
    const typoLabel = document.createElement('span');
    typoLabel.className = 'sub-block-label';
    typoLabel.textContent = '02 · Typography & pacing';
    const typoNote = document.createElement('p');
    typoNote.className = 'sub-typo-note';
    typoNote.textContent = sub.typographyNote;
    typoBlock.append(typoLabel, typoNote);

    // Block 3: Sign-off deliverables checklist
    const delivBlock = document.createElement('div');
    delivBlock.className = 'sub-block-card';
    const delivLabel = document.createElement('span');
    delivLabel.className = 'sub-block-label';
    delivLabel.textContent = '03 · Review sign-offs';
    const delivList = document.createElement('ul');
    delivList.className = 'doc-checklist';

    (sub.deliverables || []).forEach((d) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `check-item${d.done ? ' is-done' : ''}`;
      btn.setAttribute('aria-pressed', String(Boolean(d.done)));

      const box = document.createElement('span');
      box.className = 'check-box';
      box.setAttribute('aria-hidden', 'true');
      box.textContent = d.done ? '✓' : '';

      const text = document.createElement('span');
      text.className = 'check-text';
      text.textContent = d.text;

      btn.append(box, text);
      btn.addEventListener('click', () => {
        d.done = !d.done;
        renderSubPage();
        persistDoc();
      });

      li.appendChild(btn);
      delivList.appendChild(li);
    });
    delivBlock.append(delivLabel, delivList);

    subpageBlocksEl.append(paletteBlock, typoBlock, delivBlock);
  }

  function renderCanvas() {
    if (!canvas) return;
    canvas.setAttribute('data-theme', docState.theme || 'paper');

    document.querySelectorAll('[data-theme-btn]').forEach((btn) => {
      const active = btn.getAttribute('data-theme-btn') === docState.theme;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    const cover = getCoverById(docState.coverId);
    if (docCoverImg) {
      docCoverImg.src = cover.src;
      docCoverImg.alt = cover.alt;
    }
    if (docCoverCaption) docCoverCaption.textContent = cover.label;
    if (coverCycleLabel) coverCycleLabel.textContent = cover.label;
    if (docCoverWrap) {
      docCoverWrap.classList.toggle('is-cover-hidden', !docState.coverVisible);
    }
    if (coverToggleBtn) {
      coverToggleBtn.textContent = docState.coverVisible ? 'Hide cover' : 'Show cover';
      coverToggleBtn.setAttribute('aria-pressed', String(docState.coverVisible));
    }

    if (docCategoryTag) docCategoryTag.textContent = docState.category || 'Document';
    if (docUpdatedLabel) docUpdatedLabel.textContent = docState.updatedLabel || 'Updated just now';
    if (docTitleEl && document.activeElement !== docTitleEl) {
      docTitleEl.textContent = docState.title;
    }
    if (docLeadEl) docLeadEl.textContent = docState.lead;
    if (docCalloutLabel) docCalloutLabel.textContent = docState.callout?.label || 'Note';
    if (docCalloutText) docCalloutText.textContent = docState.callout?.text || '';

    if (docBreadcrumb) {
      docBreadcrumb.textContent = subPageOpen
        ? `${docState.category} / ${docState.subPage?.title || 'Sub-page'}`
        : `Workspace / ${docState.category}`;
    }

    if (docMainView) docMainView.hidden = subPageOpen;
    if (docSubpageView) docSubpageView.hidden = !subPageOpen;

    renderChecklist();
    renderSubPage();
    updatePublishUI();
  }

  function setTheme(themeId) {
    docState.theme = themeId;
    renderCanvas();
    persistDoc();
  }

  function cycleCover() {
    const idx = COVERS.findIndex((c) => c.id === docState.coverId);
    const next = COVERS[(idx + 1) % COVERS.length];
    docState.coverId = next.id;
    docState.coverVisible = true;
    renderCanvas();
    persistDoc();
  }

  function toggleCover() {
    docState.coverVisible = !docState.coverVisible;
    renderCanvas();
    persistDoc();
  }

  function closePopovers() {
    if (publishPopover && !publishPopover.hidden) {
      publishPopover.hidden = true;
      publishBtn?.setAttribute('aria-expanded', 'false');
    }
  }

  function openSubPage() {
    subPageOpen = true;
    renderCanvas();
    subpageBackBtn?.focus();
  }

  function closeSubPage() {
    subPageOpen = false;
    renderCanvas();
    subpageCardTrigger?.focus();
  }

  function loadTemplateIntoEditor(templateId, shouldScroll = true) {
    const tpl = TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;

    docState = clone(tpl.editorPayload);
    subPageOpen = false;
    renderCanvas();
    persistDoc();

    if (shouldScroll && canvas) {
      canvas.scrollIntoView({ behavior: 'smooth', block: 'center' });
      canvas.classList.remove('is-template-pulse');
      // Force reflow so pulse restarts cleanly
      void canvas.offsetWidth;
      canvas.classList.add('is-template-pulse');
    }

    showToast(`Loaded "${tpl.name}" into the editor`);
  }

  // Daily Notes
  function getDayTasks(day) {
    if (!dailyTasksByDay[day.id]) {
      return day.tasks.map((t) => ({ ...t }));
    }
    return day.tasks.map((t) => ({
      ...t,
      done:
        typeof dailyTasksByDay[day.id][t.id] === 'boolean'
          ? dailyTasksByDay[day.id][t.id]
          : t.done,
    }));
  }

  function renderDailyNotes() {
    if (!dailyStripEl) return;
    dailyStripEl.replaceChildren();

    DAILY_NOTES.forEach((day) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      const active = day.id === activeDayId;
      btn.className = `day-pill${active ? ' is-active' : ''}${day.isToday ? ' is-today' : ''}`;
      btn.setAttribute('aria-selected', String(active));
      btn.setAttribute('data-day-id', day.id);

      const shortEl = document.createElement('span');
      shortEl.className = 'day-pill-short';
      shortEl.textContent = day.dayShort;

      const numEl = document.createElement('span');
      numEl.className = 'day-pill-num tabular-nums';
      numEl.textContent = day.dayNum;

      const dotEl = document.createElement('span');
      dotEl.className = 'day-pill-dot';
      dotEl.setAttribute('aria-hidden', 'true');

      btn.append(shortEl, numEl, dotEl);
      btn.addEventListener('click', () => {
        activeDayId = day.id;
        persistDaily();
        renderDailyNotes();
      });
      dailyStripEl.appendChild(btn);
    });

    const activeDay = DAILY_NOTES.find((d) => d.id === activeDayId) || DAILY_NOTES[0];
    const tasks = getDayTasks(activeDay);
    const doneCount = tasks.filter((t) => t.done).length;

    if (dailyDateTitle) dailyDateTitle.textContent = activeDay.fullDate;
    if (dailyTodayPill) dailyTodayPill.hidden = !activeDay.isToday;
    if (dailyFocusEl) dailyFocusEl.textContent = activeDay.focus;
    if (dailyProgressPill) {
      dailyProgressPill.textContent = `${doneCount} / ${tasks.length} done`;
    }

    if (dailyTasksEl) {
      dailyTasksEl.replaceChildren();
      tasks.forEach((task) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `daily-task-btn${task.done ? ' is-done' : ''}`;
        btn.setAttribute('aria-pressed', String(Boolean(task.done)));

        const box = document.createElement('span');
        box.className = 'daily-task-box';
        box.setAttribute('aria-hidden', 'true');
        box.textContent = task.done ? '✓' : '';

        const text = document.createElement('span');
        text.className = 'daily-task-text';
        text.textContent = task.text;

        const time = document.createElement('span');
        time.className = 'daily-task-time tabular-nums';
        time.textContent = task.time;

        btn.append(box, text, time);
        btn.addEventListener('click', () => {
          if (!dailyTasksByDay[activeDay.id]) {
            dailyTasksByDay[activeDay.id] = {};
          }
          dailyTasksByDay[activeDay.id][task.id] = !task.done;
          persistDaily();
          renderDailyNotes();
        });

        li.appendChild(btn);
        dailyTasksEl.appendChild(li);
      });
    }

    if (dailyLinksEl) {
      dailyLinksEl.replaceChildren();
      activeDay.linkedDocs.forEach((link) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'daily-link-chip';

        const name = document.createElement('span');
        name.className = 'daily-link-name';
        name.textContent = link.label;

        const meta = document.createElement('span');
        meta.className = 'daily-link-meta';
        meta.textContent = `${link.meta} →`;

        chip.append(name, meta);
        chip.addEventListener('click', () => {
          loadTemplateIntoEditor(link.templateId, true);
        });
        dailyLinksEl.appendChild(chip);
      });
    }
  }

  // Bento: Backlinks
  function renderBacklinks() {
    if (!backlinkChipsEl) return;
    backlinkChipsEl.replaceChildren();

    BACKLINK_NOTES.forEach((note) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      const active = note.id === activeBacklinkId;
      btn.className = `backlink-chip${active ? ' is-active' : ''}`;
      btn.setAttribute('aria-selected', String(active));
      btn.textContent = note.label;
      btn.addEventListener('click', () => {
        activeBacklinkId = note.id;
        renderBacklinks();
      });
      backlinkChipsEl.appendChild(btn);
    });

    const activeNote =
      BACKLINK_NOTES.find((n) => n.id === activeBacklinkId) || BACKLINK_NOTES[0];
    if (backlinkTitleEl) backlinkTitleEl.textContent = activeNote.label;
    if (backlinkCountEl) {
      backlinkCountEl.textContent = `${activeNote.mentions} mentions`;
    }
    if (backlinkExcerptEl) backlinkExcerptEl.textContent = activeNote.excerpt;

    if (backlinkConnectedEl) {
      backlinkConnectedEl.replaceChildren();
      activeNote.connectedTo.forEach((tag) => {
        const span = document.createElement('span');
        span.className = 'connected-tag';
        span.textContent = `↗ ${tag}`;
        backlinkConnectedEl.appendChild(span);
      });
    }
  }

  // Template Showcase
  function renderTemplates() {
    if (!templateTabsEl) return;
    templateTabsEl.replaceChildren();

    TEMPLATES.forEach((tpl) => {
      const cover = getCoverById(tpl.coverId);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      const active = tpl.id === activeTemplateId;
      btn.className = `template-tab${active ? ' is-active' : ''}`;
      btn.setAttribute('aria-selected', String(active));
      btn.setAttribute('data-template-tab', tpl.id);

      const thumb = document.createElement('img');
      thumb.className = 'template-tab-thumb';
      thumb.src = cover.src;
      thumb.alt = '';
      thumb.width = 60;
      thumb.height = 44;

      const label = document.createElement('span');
      label.textContent = tpl.name;

      btn.append(thumb, label);
      btn.addEventListener('click', () => {
        activeTemplateId = tpl.id;
        renderTemplates();
      });
      templateTabsEl.appendChild(btn);
    });

    const active = TEMPLATES.find((t) => t.id === activeTemplateId) || TEMPLATES[0];
    const activeCover = getCoverById(active.coverId);

    if (templateCoverImg) {
      templateCoverImg.src = activeCover.src;
      templateCoverImg.alt = activeCover.alt;
    }
    if (templateReadingTime) templateReadingTime.textContent = active.readingTime;
    if (templateCategory) templateCategory.textContent = active.category;
    if (templateBlockCount) templateBlockCount.textContent = active.blockCount;
    if (templateTitle) templateTitle.textContent = active.name;
    if (templateSummary) templateSummary.textContent = active.summary;
    if (templateCalloutText) templateCalloutText.textContent = active.callout;
    if (templateThemeNote) {
      const label =
        active.recommendedTheme.charAt(0).toUpperCase() +
        active.recommendedTheme.slice(1);
      templateThemeNote.textContent = `Applies ${label} theme`;
    }

    if (templateOutline) {
      templateOutline.replaceChildren();
      active.outline.forEach((row) => {
        const li = document.createElement('li');
        const kind = document.createElement('span');
        kind.className = 'outline-kind';
        kind.textContent = row.kind;
        const label = document.createElement('span');
        label.textContent = row.label;
        li.append(kind, label);
        templateOutline.appendChild(li);
      });
    }
  }

  // Pricing
  function renderPricing() {
    if (!pricingGridEl) return;
    pricingGridEl.replaceChildren();

    document.querySelectorAll('[data-billing]').forEach((btn) => {
      const active = btn.getAttribute('data-billing') === billingInterval;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    PRICING_PLANS.forEach((plan) => {
      const card = document.createElement('article');
      card.className = `price-card${plan.popular ? ' price-card--popular' : ''}`;

      if (plan.popular) {
        const badge = document.createElement('span');
        badge.className = 'popular-badge';
        badge.textContent = 'Most popular';
        card.appendChild(badge);
      }

      const name = document.createElement('h3');
      name.className = 'price-name';
      name.textContent = plan.name;

      const desc = document.createElement('p');
      desc.className = 'price-desc';
      desc.textContent = plan.description;

      const amountRow = document.createElement('div');
      amountRow.className = 'price-amount-row';

      const amount = document.createElement('span');
      amount.className = 'price-amount tabular-nums';
      const priceValue =
        billingInterval === 'yearly' ? plan.yearlyEur : plan.monthlyEur;
      amount.textContent = `€${priceValue}`;

      const period = document.createElement('span');
      period.className = 'price-period';
      period.textContent = plan.id === 'team' ? '/ member / mo' : '/ month';

      amountRow.append(amount, period);

      const note = document.createElement('p');
      note.className = 'price-note tabular-nums';
      note.textContent =
        billingInterval === 'yearly'
          ? plan.yearlyNote
          : plan.monthlyEur === 0
            ? 'Free forever · No card required'
            : 'Billed monthly · Cancel anytime';

      const list = document.createElement('ul');
      list.className = 'price-features';
      plan.features.forEach((feat) => {
        const li = document.createElement('li');
        const check = document.createElement('span');
        check.className = 'price-check';
        check.setAttribute('aria-hidden', 'true');
        check.textContent = '✓';
        const txt = document.createElement('span');
        txt.textContent = feat;
        li.append(check, txt);
        list.appendChild(li);
      });

      const cta = document.createElement('button');
      cta.type = 'button';
      cta.className = plan.popular ? 'btn-primary btn-full' : 'btn-secondary btn-full';
      cta.textContent = plan.ctaLabel;
      cta.setAttribute('data-open-demo', 'plan');
      cta.setAttribute('data-plan', plan.name);
      cta.addEventListener('click', () => openDemoModal('plan', plan.name));

      card.append(name, desc, amountRow, note, list, cta);
      pricingGridEl.appendChild(card);
    });
  }

  function updateHeaderAccount() {
    if (!headerSigninBtn) return;
    if (demoAccount?.workspace) {
      headerSigninBtn.textContent = demoAccount.workspace;
    } else {
      headerSigninBtn.textContent = 'Sign in';
    }
  }

  function openDemoModal(mode = 'try', planLabel = 'Free') {
    if (!demoModal) return;
    closePopovers();
    lastFocusedEl = document.activeElement;
    activePlanLabel = planLabel || 'Free';

    if (demoFormError) demoFormError.hidden = true;

    if (demoAccount?.workspace && mode === 'signin') {
      if (demoModalFormView) demoModalFormView.hidden = true;
      if (demoModalSuccess) demoModalSuccess.hidden = false;
      if (demoSuccessText) {
        demoSuccessText.textContent = `Signed in locally as "${demoAccount.workspace}" (${demoAccount.email}) on the ${demoAccount.plan} demo plan.`;
      }
    } else {
      if (demoModalFormView) demoModalFormView.hidden = false;
      if (demoModalSuccess) demoModalSuccess.hidden = true;
      if (demoModalPlan) {
        demoModalPlan.textContent = `${activePlanLabel} Plan · Demo Access`;
      }
      if (demoModalTitle) {
        demoModalTitle.textContent =
          mode === 'signin'
            ? 'Sign in to Forma demo'
            : `Start with Forma ${activePlanLabel}`;
      }
      if (demoWorkspaceInput && demoAccount?.workspace) {
        demoWorkspaceInput.value = demoAccount.workspace;
      }
      if (demoEmailInput && demoAccount?.email) {
        demoEmailInput.value = demoAccount.email;
      }
    }

    demoModal.hidden = false;
    setTimeout(() => {
      if (!demoModalFormView?.hidden) {
        demoWorkspaceInput?.focus();
      } else {
        demoDoneBtn?.focus();
      }
    }, 30);
  }

  function closeDemoModal() {
    if (!demoModal || demoModal.hidden) return;
    demoModal.hidden = true;
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
  }

  function bindEvents() {
    // Theme buttons
    document.querySelectorAll('[data-theme-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setTheme(btn.getAttribute('data-theme-btn'));
      });
    });

    // Cover controls
    coverCycleBtn?.addEventListener('click', cycleCover);
    coverToggleBtn?.addEventListener('click', toggleCover);

    // Editable document title
    docTitleEl?.addEventListener('input', () => {
      const nextText = docTitleEl.textContent.replace(/\s+/g, ' ').trim();
      docState.title = nextText || 'Untitled page';
      docState.slug = slugify(docState.title);
      docState.updatedLabel = 'Edited just now';
      if (docUpdatedLabel) docUpdatedLabel.textContent = docState.updatedLabel;
      if (subpageParentChip) subpageParentChip.textContent = docState.title;
      updatePublishUI();
      persistDoc();
    });

    docTitleEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        docTitleEl.blur();
      }
    });

    docTitleEl?.addEventListener('blur', () => {
      const cleaned = docTitleEl.textContent.replace(/\s+/g, ' ').trim();
      if (!cleaned) {
        docState.title = DEFAULT_DOC.title;
        docState.slug = DEFAULT_DOC.slug;
        docTitleEl.textContent = docState.title;
        updatePublishUI();
        persistDoc();
      }
    });

    // Nested sub-page
    subpageCardTrigger?.addEventListener('click', openSubPage);
    subpageBackBtn?.addEventListener('click', closeSubPage);

    // Publish popover
    publishBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = publishPopover.hidden;
      publishPopover.hidden = !willOpen;
      publishBtn.setAttribute('aria-expanded', String(willOpen));
      if (willOpen && !isPublished) {
        isPublished = true;
        updatePublishUI();
        persistDoc();
      }
    });

    publishSwitch?.addEventListener('change', () => {
      isPublished = Boolean(publishSwitch.checked);
      updatePublishUI();
      persistDoc();
      showToast(isPublished ? 'Demo link published' : 'Document set to private draft');
    });

    copyLinkBtn?.addEventListener('click', async () => {
      const url = `https://forma.page/${docState.slug || slugify(docState.title)}`;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
        } else {
          const temp = document.createElement('textarea');
          temp.value = url;
          document.body.appendChild(temp);
          temp.select();
          document.execCommand('copy');
          temp.remove();
        }
      } catch {
        // Fallback confirmation still shown for demo environment
      }
      copyLinkBtn.textContent = 'Copied!';
      copyLinkBtn.classList.add('is-copied');
      showToast(`Copied ${url}`);
      setTimeout(() => {
        copyLinkBtn.textContent = 'Copy link';
        copyLinkBtn.classList.remove('is-copied');
      }, 1800);
    });

    // Hero CTA focusing editor title
    heroStartBtn?.addEventListener('click', () => {
      if (subPageOpen) closeSubPage();
      canvas?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => {
        docTitleEl?.focus();
      }, 360);
    });

    // Header buttons
    headerSigninBtn?.addEventListener('click', () => openDemoModal('signin', 'Free'));
    headerTryBtn?.addEventListener('click', () => openDemoModal('try', 'Free'));

    // Bento Card 1: selectable nested stack
    document.querySelectorAll('[data-stack-card]').forEach((card) => {
      card.addEventListener('click', () => {
        document.querySelectorAll('[data-stack-card]').forEach((el) => {
          el.classList.toggle('is-selected', el === card);
        });
      });
    });

    // Bento Card 2: Compact / Airy
    document.querySelectorAll('[data-density-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const density = btn.getAttribute('data-density-btn');
        miniDocPreview?.setAttribute('data-density', density);
        document.querySelectorAll('[data-density-btn]').forEach((el) => {
          const active = el === btn;
          el.classList.toggle('is-active', active);
          el.setAttribute('aria-pressed', String(active));
        });
      });
    });

    // Bento Card 4: Light / Dark reader
    document.querySelectorAll('[data-reader-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-reader-btn');
        miniBrowser?.setAttribute('data-reader', mode);
        document.querySelectorAll('[data-reader-btn]').forEach((el) => {
          const active = el === btn;
          el.classList.toggle('is-active', active);
          el.setAttribute('aria-pressed', String(active));
        });
      });
    });

    // Template Load button
    loadTemplateBtn?.addEventListener('click', () => {
      loadTemplateIntoEditor(activeTemplateId, true);
    });

    // Billing toggle
    document.querySelectorAll('[data-billing]').forEach((btn) => {
      btn.addEventListener('click', () => {
        billingInterval = btn.getAttribute('data-billing');
        renderPricing();
      });
    });

    // Generic demo triggers (mobile drawer, footer)
    document.querySelectorAll('[data-open-demo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openDemoModal(
          btn.getAttribute('data-open-demo') || 'try',
          btn.getAttribute('data-plan') || 'Free'
        );
      });
    });

    // Footer template shortcuts
    document.querySelectorAll('[data-footer-template]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-footer-template');
        activeTemplateId = id;
        renderTemplates();
        document.getElementById('templates')?.scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Footer informational links
    document.querySelectorAll('[data-footer-toast]').forEach((btn) => {
      btn.addEventListener('click', () => {
        showToast(btn.getAttribute('data-footer-toast'));
      });
    });

    // Modal controls
    demoModalClose?.addEventListener('click', closeDemoModal);
    demoModal?.addEventListener('click', (e) => {
      if (e.target === demoModal) closeDemoModal();
    });

    document.querySelectorAll('[data-use]').forEach((pill) => {
      pill.addEventListener('click', () => {
        selectedUse = pill.getAttribute('data-use');
        document.querySelectorAll('[data-use]').forEach((el) => {
          const active = el === pill;
          el.classList.toggle('is-active', active);
          el.setAttribute('aria-pressed', String(active));
        });
      });
    });

    demoForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const workspace = demoWorkspaceInput?.value.trim() || '';
      const email = demoEmailInput?.value.trim() || '';

      if (!workspace) {
        demoFormError.textContent = 'Please enter a workspace name.';
        demoFormError.hidden = false;
        demoWorkspaceInput?.focus();
        return;
      }
      if (!email || !email.includes('@')) {
        demoFormError.textContent = 'Please enter a valid work email address.';
        demoFormError.hidden = false;
        demoEmailInput?.focus();
        return;
      }

      demoFormError.hidden = true;
      demoAccount = {
        workspace,
        email,
        use: selectedUse,
        plan: activePlanLabel,
      };
      writeStorage(STORAGE_KEYS.account, demoAccount);
      updateHeaderAccount();

      if (demoModalFormView) demoModalFormView.hidden = true;
      if (demoModalSuccess) demoModalSuccess.hidden = false;
      if (demoSuccessText) {
        demoSuccessText.textContent = `"${workspace}" is configured locally on the ${activePlanLabel} demo plan for ${selectedUse.toLowerCase()}.`;
      }
      showToast(`Demo workspace "${workspace}" saved`);
    });

    demoDoneBtn?.addEventListener('click', () => {
      closeDemoModal();
      canvas?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    demoResetBtn?.addEventListener('click', () => {
      demoAccount = null;
      try {
        localStorage.removeItem(STORAGE_KEYS.account);
      } catch {
        // Ignore storage error
      }
      updateHeaderAccount();
      if (demoForm) demoForm.reset();
      if (demoModalFormView) demoModalFormView.hidden = false;
      if (demoModalSuccess) demoModalSuccess.hidden = true;
      showToast('Demo profile cleared');
    });
  }

  function init() {
    renderCanvas();
    renderDailyNotes();
    renderBacklinks();
    renderTemplates();
    renderPricing();
    updateHeaderAccount();
    bindEvents();
  }

  return {
    init,
    closePopovers,
    closeDemoModal,
    showToast,
  };
}
