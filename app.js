(() => {
  "use strict";

  const root = document.documentElement;
  const state = {
    data: null,
    category: "all",
    query: "",
    theme: "light",
  };

  const els = {
    sidebar: document.getElementById("sidebar"),
    scrim: document.getElementById("scrim"),
    menuBtn: document.getElementById("menuBtn"),
    categoryNav: document.getElementById("categoryNav"),
    sideSearch: document.getElementById("sideSearch"),
    searchInput: document.getElementById("searchInput"),
    clearSearch: document.getElementById("clearSearch"),
    searchTrigger: document.getElementById("searchTrigger"),
    themeToggle: document.getElementById("themeToggle"),
    heroStats: document.getElementById("heroStats"),
    quickSection: document.getElementById("quickSection"),
    quickGrid: document.getElementById("quickGrid"),
    catalogContent: document.getElementById("catalogContent"),
    emptyState: document.getElementById("emptyState"),
    resetFromEmpty: document.getElementById("resetFromEmpty"),
    catalogEyebrow: document.getElementById("catalogEyebrow"),
    catalogTitle: document.getElementById("catalogTitle"),
    catalogSubtitle: document.getElementById("catalogSubtitle"),
    resultInfo: document.getElementById("resultInfo"),
    crumbText: document.getElementById("crumbText"),
    toTop: document.getElementById("toTop"),
    toast: document.getElementById("toast"),
  };

  const ICONS = {
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/></svg>',
  };

  const escapeHtml = (value = "") =>
    String(value).replace(/[&<>"']/g, (char) => {
      const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
      return map[char];
    });

  const safeUrl = (value) => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "#";
    } catch {
      return "#";
    }
  };

  const getInitial = (name = "") => {
    const clean = String(name).replace(/\s+/g, "");
    return clean ? clean.slice(0, 2).toUpperCase() : "?";
  };

  const totalTools = () => {
    if (!state.data || !Array.isArray(state.data.categories)) return 0;
    return state.data.categories.reduce((sum, category) => sum + (category.items?.length || 0), 0);
  };

  const findCategory = (id) => state.data?.categories?.find((category) => category.id === id) || null;

  /* ---------- Theme ---------- */

  function applyTheme(theme, persist = true) {
    state.theme = theme === "dark" ? "dark" : "light";
    root.dataset.theme = state.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", state.theme === "dark" ? "#090c16" : "#6d5efc");
    if (els.themeToggle) {
      const label = state.theme === "dark" ? "切换到浅色主题" : "切换到深色主题";
      els.themeToggle.setAttribute("aria-label", label);
      els.themeToggle.setAttribute("title", label);
    }
    if (persist) {
      try {
        localStorage.setItem("lucifer-theme", state.theme);
      } catch {
        /* localStorage may be unavailable */
      }
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem("lucifer-theme");
    } catch {
      saved = null;
    }
    if (saved === "light" || saved === "dark") {
      applyTheme(saved, false);
      return;
    }
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(prefersDark ? "dark" : "light", false);
  }

  /* ---------- Toast ---------- */

  let toastTimer = null;
  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.toast.classList.remove("show"), 2200);
  }

  /* ---------- Data loading ---------- */

  async function loadData() {
    try {
      const response = await fetch("./sites.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!data || !Array.isArray(data.categories) || data.categories.length === 0) {
        throw new Error("sites.json 格式不正确");
      }
      state.data = data;
      initFromHash();
      renderEverything();
    } catch (error) {
      console.error("Failed to load sites.json:", error);
      renderLoadError();
    }
  }

  function initFromHash() {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash && hash !== "top" && findCategory(hash)) {
      state.category = hash;
    } else {
      state.category = "all";
    }
  }

  function renderLoadError() {
    if (els.quickSection) els.quickSection.hidden = true;
    if (els.emptyState) els.emptyState.hidden = true;
    if (els.catalogContent) {
      els.catalogContent.hidden = false;
      els.catalogContent.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${ICONS.search}</div>
          <h3>工具列表加载失败</h3>
          <p>请确认 <code>sites.json</code> 和 <code>index.html</code> 在同一目录，并通过 HTTP 访问本站。 <button type="button" id="retryLoad">重新加载</button></p>
        </div>`;
      const retry = document.getElementById("retryLoad");
      if (retry) retry.addEventListener("click", loadData);
    }
    if (els.resultInfo) els.resultInfo.textContent = "加载失败";
    if (els.crumbText) els.crumbText.textContent = "加载失败";
  }

  function renderEverything() {
    renderStats();
    renderCategoryNav();
    renderQuickLinks();
    renderCatalog();
  }

  /* ---------- Render: stats ---------- */

  function renderStats() {
    if (!els.heroStats || !state.data) return;
    const categories = state.data.categories.length;
    const tools = totalTools();
    els.heroStats.innerHTML = `
      <div class="stat"><strong>${categories}</strong><span>个分类</span></div>
      <div class="stat"><strong>${tools}</strong><span>个工具</span></div>
      <div class="stat"><strong>0</strong><span>广告追踪</span></div>
      <div class="stat"><strong>100%</strong><span>静态免费</span></div>`;
  }

  /* ---------- Render: sidebar nav ---------- */

  function renderCategoryNav() {
    if (!els.categoryNav || !state.data) return;
    const allActive = state.category === "all";
    const allButton = `
      <button class="cat-btn ${allActive ? "active" : ""}" type="button" data-category="all" aria-current="${allActive ? "true" : "false"}">
        <span class="cat-icon" style="--cat:#6d5efc">ALL</span>
        <span class="cat-name">全部工具</span>
        <span class="cat-count">${totalTools()}</span>
      </button>`;

    const buttons = state.data.categories
      .map((category) => {
        const active = state.category === category.id;
        return `
          <button class="cat-btn ${active ? "active" : ""}" type="button" data-category="${escapeHtml(category.id)}" aria-current="${active ? "true" : "false"}">
            <span class="cat-icon" style="--cat:${escapeHtml(category.color || "#6d5efc")}">${escapeHtml(category.icon || getInitial(category.name))}</span>
            <span class="cat-name">${escapeHtml(category.name)}</span>
            <span class="cat-count">${category.items?.length || 0}</span>
          </button>`;
      })
      .join("");

    els.categoryNav.innerHTML = allButton + buttons;
  }

  function setCategory(id, { closeMobile = true } = {}) {
    if (id !== "all" && !findCategory(id)) return;
    state.category = id;
    renderCategoryNav();
    renderQuickLinksVisibility();
    renderCatalog();
    if (closeMobile && window.innerWidth <= 1000) closeSidebar();

    const nextHash = id === "all" ? "#top" : `#${id}`;
    try {
      history.replaceState(null, "", nextHash);
    } catch {
      /* ignore */
    }

    const catalog = document.getElementById("catalog");
    if (catalog) {
      const top = catalog.getBoundingClientRect().top + window.scrollY - 78;
      if (window.scrollY > catalog.offsetTop + 120) window.scrollTo({ top, behavior: "smooth" });
    }
  }

  /* ---------- Render: quick links ---------- */

  function renderQuickLinks() {
    if (!els.quickGrid || !state.data) return;
    const links = state.data.quickLinks || [];
    els.quickGrid.innerHTML = links
      .map((item) => {
        const url = safeUrl(item.url);
        const color = escapeHtml(item.color || "#6d5efc");
        return `
          <a class="quick-card" href="${url}" target="_blank" rel="noopener noreferrer" style="--qcolor:${color}">
            <span class="quick-badge">${escapeHtml(item.badge || getInitial(item.name))}</span>
            <span class="quick-text">
              <strong>${escapeHtml(item.name)}</strong>
              <small>${escapeHtml(item.desc || "")}</small>
            </span>
            <span class="quick-arrow" aria-hidden="true">↗</span>
          </a>`;
      })
      .join("");
    renderQuickLinksVisibility();
  }

  function renderQuickLinksVisibility() {
    if (!els.quickSection) return;
    const searching = state.query.trim().length > 0;
    els.quickSection.hidden = searching || state.category !== "all";
  }

  /* ---------- Search ---------- */

  function setQuery(rawValue, source = "hero") {
    const value = String(rawValue ?? "");
    state.query = value;
    if (els.searchInput && els.searchInput.value !== value) els.searchInput.value = value;
    if (els.sideSearch && els.sideSearch.value !== value) els.sideSearch.value = value;
    if (els.clearSearch) els.clearSearch.hidden = value.length === 0;
    renderQuickLinksVisibility();
    renderCatalog();
    if (source === "hero" && els.crumbText && value.trim()) {
      els.crumbText.textContent = `搜索：${value.trim()}`;
    }
  }

  function clearSearch() {
    setQuery("");
    if (els.searchInput) els.searchInput.focus();
  }

  function matchesQuery(item, categoryName, terms) {
    const haystack = [item.name, item.desc, categoryName, ...(item.tags || [])]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => {
      if (/^[a-z0-9.+#]+$/.test(term)) {
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`).test(haystack);
      }
      return haystack.includes(term);
    });
  }

  function getVisibleSections() {
    if (!state.data) return [];
    const query = state.query.trim().toLowerCase();
    const terms = query.split(/\s+/).filter(Boolean);

    if (terms.length > 0) {
      return state.data.categories
        .map((category) => ({
          category,
          items: (category.items || []).filter((item) => matchesQuery(item, category.name, terms)),
        }))
        .filter((section) => section.items.length > 0);
    }

    if (state.category === "all") {
      return state.data.categories.map((category) => ({
        category,
        items: category.items || [],
      }));
    }

    const category = findCategory(state.category);
    return category ? [{ category, items: category.items || [] }] : [];
  }

  /* ---------- Render: catalog ---------- */

  function renderToolCard(item, category) {
    const url = safeUrl(item.url);
    const badgeText = item.badge || getInitial(item.name);
    const badgeClass = badgeText.length >= 3 ? "tool-badge long" : "tool-badge";
    const tags = Array.isArray(item.tags) ? item.tags : [];
    return `
      <a class="tool-card" href="${url}" target="_blank" rel="noopener noreferrer" style="--cat:${escapeHtml(category.color || "#6d5efc")}" aria-label="${escapeHtml(item.name)}：${escapeHtml(item.desc || "")}">
        <span class="${badgeClass}">${escapeHtml(badgeText)}</span>
        <div class="tool-main">
          <div class="tool-title-row"><h4>${escapeHtml(item.name)}</h4></div>
          <p class="tool-desc">${escapeHtml(item.desc || "")}</p>
          ${tags.length ? `<div class="tool-tags">${tags.map((tag) => `<span class="tool-tag">${escapeHtml(tag)}</span>`).join("")}</div>` : ""}
        </div>
        <span class="tool-arrow" aria-hidden="true">${ICONS.arrow}</span>
      </a>`;
  }

  function renderCatalog() {
    if (!els.catalogContent || !state.data) return;

    const query = state.query.trim();
    const searching = query.length > 0;
    const sections = getVisibleSections();
    const visibleCount = sections.reduce((sum, section) => sum + section.items.length, 0);
    const category = findCategory(state.category);

    if (searching) {
      els.catalogEyebrow.textContent = "SEARCH";
      els.catalogTitle.textContent = `搜索 “${query}”`;
      els.catalogSubtitle.textContent = `在全部 ${totalTools()} 个工具中匹配名称、描述和标签。`;
      els.crumbText.textContent = `搜索：${query}`;
      els.resultInfo.textContent = visibleCount > 0 ? `找到 ${visibleCount} 个结果` : "没有匹配结果";
    } else if (category) {
      els.catalogEyebrow.textContent = category.id.toUpperCase();
      els.catalogTitle.textContent = category.name;
      els.catalogSubtitle.textContent = category.desc || "选择左侧分类，或直接搜索。";
      els.crumbText.textContent = category.name;
      els.resultInfo.textContent = `${visibleCount} 个工具`;
    } else {
      els.catalogEyebrow.textContent = "ALL TOOLS";
      els.catalogTitle.textContent = "按分类浏览";
      els.catalogSubtitle.textContent = "选择左侧分类，或直接搜索。";
      els.crumbText.textContent = "全部工具";
      els.resultInfo.textContent = `${visibleCount} 个工具 · ${state.data.categories.length} 个分类`;
    }

    if (visibleCount === 0) {
      els.catalogContent.hidden = true;
      els.catalogContent.innerHTML = "";
      els.emptyState.hidden = false;
      return;
    }

    els.emptyState.hidden = true;
    els.catalogContent.hidden = false;
    els.catalogContent.innerHTML = sections
      .map(
        ({ category: cat, items }) => `
        <section class="category-section" id="cat-${escapeHtml(cat.id)}" style="--cat:${escapeHtml(cat.color || "#6d5efc")}">
          <div class="category-head">
            <span class="cat-icon-lg">${escapeHtml(cat.icon || getInitial(cat.name))}</span>
            <div class="category-title-wrap">
              <h3>${escapeHtml(cat.name)}</h3>
              <p>${escapeHtml(cat.desc || "")}</p>
            </div>
            <span class="category-count">${items.length} 个工具</span>
          </div>
          <div class="tool-grid">
            ${items.map((item) => renderToolCard(item, cat)).join("")}
          </div>
        </section>`
      )
      .join("");
  }

  /* ---------- Sidebar (mobile) ---------- */

  function openSidebar() {
    if (!els.sidebar) return;
    els.sidebar.classList.add("open");
    if (els.scrim) els.scrim.hidden = false;
    if (els.menuBtn) els.menuBtn.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
  }

  function closeSidebar() {
    if (!els.sidebar) return;
    els.sidebar.classList.remove("open");
    if (els.scrim) els.scrim.hidden = true;
    if (els.menuBtn) els.menuBtn.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }

  function toggleSidebar() {
    if (els.sidebar.classList.contains("open")) closeSidebar();
    else openSidebar();
  }

  /* ---------- Events ---------- */

  function bindEvents() {
    els.themeToggle?.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });

    els.menuBtn?.addEventListener("click", toggleSidebar);
    els.scrim?.addEventListener("click", closeSidebar);

    els.categoryNav?.addEventListener("click", (event) => {
      const button = event.target.closest(".cat-btn");
      if (!button) return;
      setCategory(button.dataset.category || "all");
    });

    els.searchInput?.addEventListener("input", (event) => setQuery(event.target.value, "hero"));
    els.sideSearch?.addEventListener("input", (event) => setQuery(event.target.value, "side"));
    els.clearSearch?.addEventListener("click", clearSearch);

    els.searchTrigger?.addEventListener("click", () => {
      if (els.searchInput) {
        els.searchInput.focus();
        els.searchInput.select();
        els.searchInput.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });

    els.resetFromEmpty?.addEventListener("click", () => {
      setQuery("");
      setCategory("all", { closeMobile: false });
      if (els.searchInput) els.searchInput.focus();
    });

    document.addEventListener("keydown", (event) => {
      const target = event.target;
      const isTyping =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        els.searchInput?.focus();
        els.searchInput?.select();
        return;
      }

      if (event.key === "/" && !isTyping) {
        event.preventDefault();
        els.searchInput?.focus();
        els.searchInput?.select();
        return;
      }

      if (event.key === "Escape") {
        if (els.sidebar?.classList.contains("open")) {
          closeSidebar();
          return;
        }
        if (state.query) {
          clearSearch();
          return;
        }
        if (target instanceof HTMLElement) target.blur();
      }
    });

    window.addEventListener(
      "scroll",
      () => {
        els.toTop?.classList.toggle("show", window.scrollY > 420);
      },
      { passive: true }
    );

    els.toTop?.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1000) closeSidebar();
    });

    window.addEventListener("hashchange", () => {
      if (!state.data) return;
      const hash = window.location.hash.replace(/^#/, "");
      if (hash === "top" || hash === "") {
        if (state.category !== "all") {
          state.category = "all";
          renderCategoryNav();
          renderQuickLinksVisibility();
          renderCatalog();
        }
        return;
      }
      if (findCategory(hash) && hash !== state.category) {
        state.category = hash;
        renderCategoryNav();
        renderQuickLinksVisibility();
        renderCatalog();
      }
    });
  }

  function init() {
    initTheme();
    bindEvents();
    loadData();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();