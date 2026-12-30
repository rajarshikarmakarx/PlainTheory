import { renderMarkdown } from "/markdown.js";

const state = {
  configured: false,
  authenticated: false,
  tracks: [],
  posts: [],
  activeTrackFilter: "",
  activeTrack: null,
  activeSlug: null,
  previousTrack: null,
  previousSlug: null,
  isNew: false,
  dirty: false,
  previewMode: "article",
  searchQuery: "",
  modulesModalTrackSlug: null,
  modulesModalItems: [],
};

const els = {
  authScreen: document.getElementById("auth-screen"),
  authTitle: document.getElementById("auth-title"),
  authSubtitle: document.getElementById("auth-subtitle"),
  authForm: document.getElementById("auth-form"),
  authUsername: document.getElementById("auth-username"),
  authPassword: document.getElementById("auth-password"),
  authError: document.getElementById("auth-error"),
  authSubmit: document.getElementById("auth-submit"),
  studio: document.getElementById("studio"),
  saveStatus: document.getElementById("save-status"),
  storageBtn: document.getElementById("storage-btn"),
  themeToggle: document.getElementById("theme-toggle"),
  deleteBtn: document.getElementById("delete-btn"),
  publishBtn: document.getElementById("publish-btn"),
  saveBtn: document.getElementById("save-btn"),
  logoutBtn: document.getElementById("logout-btn"),
  trackFilter: document.getElementById("track-filter"),
  editTrackBtn: document.getElementById("edit-track-btn"),
  newTrackBtn: document.getElementById("new-track-btn"),
  newPostBtn: document.getElementById("new-post-btn"),
  modulesBtn: document.getElementById("modules-btn"),
  searchInput: document.getElementById("search-input"),
  postList: document.getElementById("post-list"),
  title: document.getElementById("post-title"),
  slug: document.getElementById("post-slug"),
  track: document.getElementById("post-track"),
  moduleCombobox: document.getElementById("module-combobox"),
  module: document.getElementById("post-module"),
  moduleDropdownBtn: document.getElementById("module-dropdown-btn"),
  moduleDropdown: document.getElementById("module-dropdown"),
  moduleOrder: document.getElementById("post-module-order"),
  subsectionCombobox: document.getElementById("subsection-combobox"),
  subsection: document.getElementById("post-subsection"),
  subsectionDropdownBtn: document.getElementById("subsection-dropdown-btn"),
  subsectionDropdown: document.getElementById("subsection-dropdown"),
  subsectionOrder: document.getElementById("post-subsection-order"),
  order: document.getElementById("post-order"),
  level: document.getElementById("post-level"),
  date: document.getElementById("post-date"),
  ext: document.getElementById("post-ext"),
  summary: document.getElementById("post-summary"),
  image: document.getElementById("post-image"),
  draft: document.getElementById("post-draft"),
  uploadThumbBtn: document.getElementById("upload-thumb-btn"),
  thumbFileInput: document.getElementById("thumb-file-input"),
  insertImgBtn: document.getElementById("insert-img-btn"),
  inlineFileInput: document.getElementById("inline-file-input"),
  editor: document.getElementById("md-editor"),
  wordCount: document.getElementById("word-count"),
  modeArticleBtn: document.getElementById("mode-article-btn"),
  modeCardBtn: document.getElementById("mode-card-btn"),
  articlePreview: document.getElementById("article-preview"),
  cardPreview: document.getElementById("card-preview"),
  prevMetaBadges: document.getElementById("prev-meta-badges"),
  prevTitle: document.getElementById("prev-title"),
  prevDate: document.getElementById("prev-date"),
  prevBody: document.getElementById("prev-body"),
  cardPrevImg: document.getElementById("card-prev-img"),
  cardPrevModule: document.getElementById("card-prev-module"),
  cardPrevTitle: document.getElementById("card-prev-title"),
  cardPrevSummary: document.getElementById("card-prev-summary"),
  cardPrevDate: document.getElementById("card-prev-date"),
  cardPrevOrder: document.getElementById("card-prev-order"),
  trackModal: document.getElementById("track-modal"),
  trackModalTitle: document.getElementById("track-modal-title"),
  trackModalSub: document.getElementById("track-modal-sub"),
  trackForm: document.getElementById("track-form"),
  trackTitle: document.getElementById("track-title"),
  trackSlug: document.getElementById("track-slug"),
  trackOrder: document.getElementById("track-order"),
  trackLevel: document.getElementById("track-level"),
  trackIcon: document.getElementById("track-icon"),
  trackSummary: document.getElementById("track-summary"),
  trackImage: document.getElementById("track-image"),
  uploadTrackImgBtn: document.getElementById("upload-track-img-btn"),
  trackFileInput: document.getElementById("track-file-input"),
  trackError: document.getElementById("track-error"),
  trackCancelBtn: document.getElementById("track-cancel-btn"),
  trackConfirmBtn: document.getElementById("track-confirm-btn"),
  modulesModal: document.getElementById("modules-modal"),
  modulesModalTitle: document.getElementById("modules-modal-title"),
  modulesOrderList: document.getElementById("modules-order-list"),
  modulesError: document.getElementById("modules-error"),
  modulesCancelBtn: document.getElementById("modules-cancel-btn"),
  modulesSaveBtn: document.getElementById("modules-save-btn"),
  publishModal: document.getElementById("publish-modal"),
  gitFiles: document.getElementById("git-files"),
  commitMsg: document.getElementById("commit-msg"),
  gitPushCheck: document.getElementById("git-push-check"),
  gitError: document.getElementById("git-error"),
  gitCancelBtn: document.getElementById("git-cancel-btn"),
  gitConfirmBtn: document.getElementById("git-confirm-btn"),
  storageModal: document.getElementById("storage-modal"),
  storageForm: document.getElementById("storage-form"),
  r2AccountId: document.getElementById("r2-account-id"),
  r2Bucket: document.getElementById("r2-bucket"),
  r2Prefix: document.getElementById("r2-prefix"),
  r2PublicUrl: document.getElementById("r2-public-url"),
  r2CacheControl: document.getElementById("r2-cache-control"),
  r2AccessKey: document.getElementById("r2-access-key"),
  r2SecretKey: document.getElementById("r2-secret-key"),
  r2CacheTip: document.getElementById("r2-cache-tip"),
  storageError: document.getElementById("storage-error"),
  storageLocalBtn: document.getElementById("storage-local-btn"),
  storageTestBtn: document.getElementById("storage-test-btn"),
  storageCancelBtn: document.getElementById("storage-cancel-btn"),
  storageSaveBtn: document.getElementById("storage-save-btn"),
  toast: document.getElementById("toast"),
};

let slugManuallyEdited = false;
let trackSlugManuallyEdited = false;
let trackModalMode = "create";
let mermaidRenderSeq = 0;
let mermaidTimer = null;
let toastTimer = null;
let highlightTimer = null;
let highlightGeneration = 0;
const highlightCache = new Map();

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove("hidden");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add("hidden"), 2800);
}

function formatDateDisplay(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function setDirty(isDirty) {
  state.dirty = isDirty;
  els.saveStatus.textContent = isDirty ? "Unsaved changes" : "Saved";
  els.saveStatus.className = `status-pill ${isDirty ? "dirty" : "saved"}`;
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function applyCachedHighlighting() {
  const preNodes = els.prevBody.querySelectorAll("pre[data-lang]");
  const pending = [];

  for (const pre of preNodes) {
    const codeEl = pre.querySelector("code");
    if (!codeEl) continue;
    const lang = pre.getAttribute("data-lang") || "plaintext";
    const code = codeEl.textContent || "";
    const key = `${lang}\0${code}`;

    if (highlightCache.has(key)) {
      codeEl.innerHTML = highlightCache.get(key);
    } else {
      pending.push({ pre, codeEl, lang, code, key });
    }
  }
  return pending;
}

function scheduleHighlight() {
  const pending = applyCachedHighlighting();
  if (pending.length === 0) return;

  if (highlightTimer) clearTimeout(highlightTimer);
  const gen = ++highlightGeneration;

  highlightTimer = setTimeout(async () => {
    try {
      const { results } = await api("/api/highlight", {
        method: "POST",
        body: JSON.stringify({
          blocks: pending.map((item) => ({ lang: item.lang, code: item.code })),
        }),
      });
      if (gen !== highlightGeneration) return;
      results.forEach((html, idx) => {
        const item = pending[idx];
        if (!item || typeof html !== "string") return;
        highlightCache.set(item.key, html);
        if (item.codeEl.isConnected) {
          item.codeEl.innerHTML = html;
        }
      });
    } catch {
      // Keep plain fallback code if highlight endpoint fails
    }
  }, 150);
}

function renderMermaidBlocks() {
  const nodes = els.prevBody.querySelectorAll(".mermaid-render[data-mermaid]");
  if (nodes.length === 0) return;
  if (!window.mermaid || typeof window.mermaid.render !== "function") return;

  if (mermaidTimer) clearTimeout(mermaidTimer);
  mermaidTimer = setTimeout(async () => {
    const isDark = document.documentElement.classList.contains("dark");
    try {
      window.mermaid.initialize({
        startOnLoad: false,
        theme: "base",
        themeVariables: isDark
          ? {
              darkMode: true,
              background: "#0e100e",
              primaryColor: "#1b2413",
              primaryTextColor: "#f0f2ed",
              primaryBorderColor: "#465c26",
              secondaryColor: "#171a16",
              secondaryTextColor: "#d9ddd4",
              secondaryBorderColor: "#2d332a",
              tertiaryColor: "#171a16",
              tertiaryTextColor: "#d9ddd4",
              tertiaryBorderColor: "#2d332a",
              lineColor: "#5e6858",
              textColor: "#e6e9e2",
              mainBkg: "#1b2413",
              nodeBorder: "#465c26",
              clusterBkg: "#141713",
              clusterBorder: "#2a2f27",
              edgeLabelBackground: "#111311",
            }
          : {
              darkMode: false,
              background: "#f4f6f0",
              primaryColor: "#eaf2d2",
              primaryTextColor: "#141712",
              primaryBorderColor: "#9ab55c",
              secondaryColor: "#ffffff",
              secondaryTextColor: "#141712",
              secondaryBorderColor: "#d5dacd",
              tertiaryColor: "#ffffff",
              tertiaryTextColor: "#141712",
              tertiaryBorderColor: "#d5dacd",
              lineColor: "#6d7668",
              textColor: "#141712",
              mainBkg: "#eaf2d2",
              nodeBorder: "#9ab55c",
              clusterBkg: "#f7f8f4",
              clusterBorder: "#d5dacd",
              edgeLabelBackground: "#fafaf7",
            },
        securityLevel: "loose",
      });

      for (const node of nodes) {
        const chart = node.getAttribute("data-mermaid") || "";
        if (!chart.trim()) continue;
        const id = `cms-mermaid-${++mermaidRenderSeq}`;
        try {
          const { svg } = await window.mermaid.render(id, chart);
          if (node.isConnected) {
            node.innerHTML = svg;
          }
        } catch (err) {
          if (node.isConnected) {
            const msg = err instanceof Error ? err.message : "Mermaid syntax error";
            node.innerHTML = `<pre class="mermaid-fallback">${msg}\n\n${chart.replace(/</g, "&lt;")}</pre>`;
          }
        }
      }
    } catch {
      // keep fallback pre block
    }
  }, 150);
}

function updatePreview() {
  const title = els.title.value.trim() || "Untitled Lesson";
  const trackObj = state.tracks.find((t) => t.slug === els.track.value);
  const trackLabel = trackObj ? trackObj.title : els.track.value || "Track";
  const moduleName = els.module.value.trim() || "General";
  const modOrderNum = Number(els.moduleOrder.value);
  const moduleBadge =
    Number.isFinite(modOrderNum) && modOrderNum > 0
      ? `M${String(Math.floor(modOrderNum)).padStart(2, "0")} · ${moduleName}`
      : moduleName;
  const subsectionName = els.subsection.value.trim();
  const subOrderNum = Number(els.subsectionOrder.value);
  const subsectionBadge =
    subsectionName && Number.isFinite(subOrderNum) && subOrderNum > 0
      ? `#${Math.floor(subOrderNum)} · ${subsectionName}`
      : subsectionName;
  const level = els.level.value || "Core";
  const formattedDate = formatDateDisplay(els.date.value);
  const body = els.editor.value;
  const imgSrc = els.image.value.trim();

  els.prevMetaBadges.innerHTML = "";
  [
    { label: moduleBadge, accent: true },
    ...(subsectionBadge ? [{ label: subsectionBadge, accent: false }] : []),
    { label: level, accent: false },
    { label: trackLabel, accent: false },
  ].forEach(({ label, accent }) => {
    const span = document.createElement("span");
    span.className = accent
      ? "preview-badge preview-badge-accent"
      : "preview-badge";
    span.textContent = label;
    els.prevMetaBadges.appendChild(span);
  });

  els.prevTitle.textContent = title;
  els.prevDate.textContent = formattedDate ? `Published ${formattedDate}` : "";
  els.prevBody.innerHTML = renderMarkdown(body);
  scheduleHighlight();
  renderMermaidBlocks();

  els.cardPrevModule.textContent = subsectionBadge
    ? `${moduleBadge} · ${subsectionBadge}`
    : moduleBadge;
  els.cardPrevTitle.textContent = title;
  els.cardPrevSummary.textContent = els.summary.value.trim() || "Lesson summary...";
  els.cardPrevDate.textContent = formattedDate;
  els.cardPrevOrder.textContent = String(Number(els.order.value || 1)).padStart(2, "0");

  if (imgSrc) {
    els.cardPrevImg.src = imgSrc;
    els.cardPrevImg.classList.remove("hidden");
  } else {
    els.cardPrevImg.removeAttribute("src");
    els.cardPrevImg.classList.add("hidden");
  }

  const words = body.trim() ? body.trim().split(/\s+/).length : 0;
  els.wordCount.textContent = `${words} words`;
}

function renderTrackSelects() {
  const currentFilter = els.trackFilter.value || state.activeTrackFilter;
  const currentPostTrack = els.track.value || state.activeTrack;

  els.trackFilter.innerHTML = "";
  const allOpt = document.createElement("option");
  allOpt.value = "";
  allOpt.textContent = "All Partitions";
  els.trackFilter.appendChild(allOpt);

  els.track.innerHTML = "";
  for (const t of state.tracks) {
    const fOpt = document.createElement("option");
    fOpt.value = t.slug;
    fOpt.textContent = `${String(t.order).padStart(2, "0")}. ${t.title}`;
    els.trackFilter.appendChild(fOpt);

    const pOpt = document.createElement("option");
    pOpt.value = t.slug;
    pOpt.textContent = `${t.title} (${t.slug})`;
    els.track.appendChild(pOpt);
  }

  els.trackFilter.value = currentFilter;
  if (currentPostTrack && state.tracks.some((t) => t.slug === currentPostTrack)) {
    els.track.value = currentPostTrack;
  } else if (state.tracks.length > 0) {
    els.track.value = state.tracks[0].slug;
  }
}

let moduleComboboxCtrl = null;
let subsectionComboboxCtrl = null;

function compareRankCms(a, b) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function getModuleMetaForTrack(trackSlug) {
  const track = state.tracks.find((t) => t.slug === trackSlug);
  const trackPosts = state.posts.filter((p) => p.track === trackSlug);
  const models = track
    ? buildTrackModulesModel(track, trackPosts)
    : [];
  const moduleOrderMap = new Map();
  let nextAutoMod = 1;
  models.forEach((m, idx) => {
    const modNum = Number.isFinite(m.explicitNumber)
      ? m.explicitNumber
      : nextAutoMod;
    nextAutoMod = Math.max(nextAutoMod + 1, modNum + 1);
    moduleOrderMap.set(m.name, {
      rank: idx,
      moduleNumber: modNum,
      explicitNumber: m.explicitNumber,
      subsections: m.subsections,
    });
  });
  return { models, moduleOrderMap };
}

function getAvailableModuleItems() {
  const trackSlug = els.track.value;
  const { models, moduleOrderMap } = getModuleMetaForTrack(trackSlug);
  const items = models.map((m) => {
    const info = moduleOrderMap.get(m.name);
    const num = info?.moduleNumber;
    return {
      value: m.name,
      badge: num ? `M${String(num).padStart(2, "0")}` : "",
      explicitNumber: m.explicitNumber,
    };
  });

  // Also include any module declared in track.modules that may not have posts yet
  const track = state.tracks.find((t) => t.slug === trackSlug);
  if (track && Array.isArray(track.modules)) {
    for (const entry of track.modules) {
      const name = String(typeof entry === "string" ? entry : entry?.name || "").trim();
      if (!name || items.some((it) => it.value === name)) continue;
      const num =
        entry && typeof entry !== "string" && Number.isFinite(Number(entry.number)) && Number(entry.number) > 0
          ? Math.floor(Number(entry.number))
          : undefined;
      items.push({
        value: name,
        badge: num ? `M${String(num).padStart(2, "0")}` : "",
        explicitNumber: num,
      });
    }
  }
  return items;
}

function getAvailableSubsectionItems() {
  const trackSlug = els.track.value;
  const modName = els.module.value.trim();
  const trackPosts = state.posts.filter((p) => p.track === trackSlug);
  const { moduleOrderMap } = getModuleMetaForTrack(trackSlug);
  const seen = new Map();

  if (modName && moduleOrderMap.has(modName)) {
    for (const sub of moduleOrderMap.get(modName).subsections) {
      seen.set(sub, undefined);
    }
  }

  for (const p of trackPosts) {
    if (modName && (p.module || "").trim() !== modName) continue;
    const sub = (p.subsection || "").trim();
    if (!sub) continue;
    const ord = Number(p.subsectionOrder);
    const prev = seen.get(sub);
    if (Number.isFinite(ord) && ord > 0) {
      seen.set(sub, prev ? Math.min(prev, Math.floor(ord)) : Math.floor(ord));
    } else if (!seen.has(sub)) {
      seen.set(sub, undefined);
    }
  }

  return Array.from(seen.entries()).map(([sub, ord]) => ({
    value: sub,
    badge: ord ? `#${ord}` : "",
    explicitNumber: ord,
  }));
}

function syncOrderPlaceholders() {
  const trackSlug = els.track.value;
  const modName = els.module.value.trim();
  const { moduleOrderMap } = getModuleMetaForTrack(trackSlug);
  const modInfo = modName ? moduleOrderMap.get(modName) : undefined;
  els.moduleOrder.placeholder = modInfo?.explicitNumber
    ? `auto (${modInfo.explicitNumber})`
    : "auto";
}

function setupCombobox({ root, input, toggleBtn, menu, getItems, onSelect, entityLabel }) {
  let isOpen = false;
  let highlightedIdx = -1;
  let currentFilterMode = false;

  function close() {
    if (!isOpen) return;
    isOpen = false;
    highlightedIdx = -1;
    menu.classList.add("hidden");
    toggleBtn.setAttribute("aria-expanded", "false");
  }

  function renderMenu() {
    const allItems = getItems();
    const rawQuery = input.value.trim();
    const query = currentFilterMode ? rawQuery.toLowerCase() : "";
    const filtered = query
      ? allItems.filter((item) => item.value.toLowerCase().includes(query))
      : allItems;

    menu.innerHTML = "";
    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "combobox-empty";
      empty.textContent = rawQuery
        ? `New ${entityLabel}: "${rawQuery}"`
        : `No existing ${entityLabel}s in this partition yet.`;
      menu.appendChild(empty);
      highlightedIdx = -1;
      return;
    }

    if (highlightedIdx >= filtered.length) {
      highlightedIdx = filtered.length - 1;
    }

    filtered.forEach((item, idx) => {
      const optBtn = document.createElement("button");
      optBtn.type = "button";
      optBtn.role = "option";
      const isSelected = item.value === rawQuery;
      optBtn.className = `combobox-option${isSelected ? " is-selected" : ""}${
        idx === highlightedIdx ? " is-highlighted" : ""
      }`;

      const labelSpan = document.createElement("span");
      labelSpan.className = "combobox-option-label";
      labelSpan.textContent = item.value;
      optBtn.appendChild(labelSpan);

      if (item.badge) {
        const badgeSpan = document.createElement("span");
        badgeSpan.className = "combobox-option-badge";
        badgeSpan.textContent = item.badge;
        optBtn.appendChild(badgeSpan);
      }

      optBtn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        selectItem(item);
      });

      menu.appendChild(optBtn);
    });
  }

  function open({ filter = false } = {}) {
    currentFilterMode = filter;
    isOpen = true;
    const allItems = getItems();
    highlightedIdx = allItems.findIndex((item) => item.value === input.value.trim());
    renderMenu();
    menu.classList.remove("hidden");
    toggleBtn.setAttribute("aria-expanded", "true");
  }

  function selectItem(item) {
    input.value = item.value;
    close();
    if (onSelect) onSelect(item);
  }

  toggleBtn.addEventListener("mousedown", (e) => {
    e.preventDefault();
    if (isOpen) {
      close();
    } else {
      input.focus();
      open({ filter: false });
    }
  });

  input.addEventListener("focus", () => {
    open({ filter: false });
  });

  input.addEventListener("click", () => {
    if (!isOpen) {
      open({ filter: false });
    }
  });

  input.addEventListener("input", () => {
    open({ filter: true });
  });

  input.addEventListener("keydown", (e) => {
    if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      open({ filter: false });
      return;
    }
    if (!isOpen) return;

    const optionBtns = menu.querySelectorAll(".combobox-option");
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (optionBtns.length > 0) {
        highlightedIdx = (highlightedIdx + 1) % optionBtns.length;
        renderMenu();
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (optionBtns.length > 0) {
        highlightedIdx =
          highlightedIdx <= 0 ? optionBtns.length - 1 : highlightedIdx - 1;
        renderMenu();
      }
    } else if (e.key === "Enter" && highlightedIdx >= 0) {
      const allItems = getItems();
      const rawQuery = input.value.trim();
      const query = currentFilterMode ? rawQuery.toLowerCase() : "";
      const filtered = query
        ? allItems.filter((item) => item.value.toLowerCase().includes(query))
        : allItems;
      const chosen = filtered[highlightedIdx];
      if (chosen) {
        e.preventDefault();
        selectItem(chosen);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    }
  });

  document.addEventListener("click", (e) => {
    if (!root.contains(e.target)) {
      close();
    }
  });

  return {
    refresh: () => {
      if (isOpen) renderMenu();
    },
    close,
  };
}

function renderModuleAndSubsectionOptions() {
  syncOrderPlaceholders();
  moduleComboboxCtrl?.refresh();
  subsectionComboboxCtrl?.refresh();
}

function renderSidebar() {
  const q = state.searchQuery.toLowerCase();
  const trackOrderMap = new Map(state.tracks.map((t) => [t.slug, t.order]));
  const trackMetaCache = new Map();
  const getMeta = (trackSlug) => {
    if (!trackMetaCache.has(trackSlug)) {
      trackMetaCache.set(trackSlug, getModuleMetaForTrack(trackSlug));
    }
    return trackMetaCache.get(trackSlug);
  };

  const filtered = state.posts
    .filter((p) => {
      if (state.activeTrackFilter && p.track !== state.activeTrackFilter) {
        return false;
      }
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.module.toLowerCase().includes(q) ||
        (p.subsection || "").toLowerCase().includes(q) ||
        p.track.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const trackCmp = compareRankCms(
        trackOrderMap.get(a.track) ?? 999,
        trackOrderMap.get(b.track) ?? 999
      );
      if (trackCmp !== 0) return trackCmp;

      const metaA = getMeta(a.track).moduleOrderMap.get(a.module || "General");
      const metaB = getMeta(b.track).moduleOrderMap.get(b.module || "General");
      const modCmp = compareRankCms(metaA?.rank ?? Infinity, metaB?.rank ?? Infinity);
      if (modCmp !== 0) return modCmp;

      const subList = metaA?.subsections || [];
      const subIdxA = a.subsection ? subList.indexOf(a.subsection) : -1;
      const subIdxB = b.subsection ? subList.indexOf(b.subsection) : -1;
      const subRankA = subIdxA >= 0 ? subIdxA : Infinity;
      const subRankB = subIdxB >= 0 ? subIdxB : Infinity;
      const subCmp = compareRankCms(subRankA, subRankB);
      if (subCmp !== 0) return subCmp;

      return compareRankCms(a.order, b.order) || a.title.localeCompare(b.title);
    });

  els.postList.innerHTML = "";
  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.style.padding = "14px";
    empty.style.fontSize = "12.5px";
    empty.style.color = "var(--muted)";
    empty.textContent = "No matching lessons.";
    els.postList.appendChild(empty);
    return;
  }

  for (const post of filtered) {
    const btn = document.createElement("button");
    btn.type = "button";
    const isActive =
      !state.isNew &&
      state.activeTrack === post.track &&
      state.activeSlug === post.slug;
    btn.className = `post-item ${isActive ? "active" : ""}`;
    btn.addEventListener("click", () => {
      if (state.dirty && !confirm("Discard unsaved changes?")) return;
      loadPost(post.track, post.slug);
    });

    const titleEl = document.createElement("div");
    titleEl.className = "post-item-title";
    titleEl.textContent = post.title;

    const modInfo = getMeta(post.track).moduleOrderMap.get(post.module || "General");
    const modPrefix = modInfo?.moduleNumber
      ? `M${String(modInfo.moduleNumber).padStart(2, "0")} · `
      : "";

    const subEl = document.createElement("div");
    subEl.className = "post-item-sub";
    subEl.textContent = post.subsection
      ? `${modPrefix}${post.module} · ${post.subsection}`
      : `${modPrefix}${post.module}`;

    const metaEl = document.createElement("div");
    metaEl.className = "post-item-meta";

    const trackSpan = document.createElement("span");
    trackSpan.textContent = `${post.track.toUpperCase()} · #${String(post.order).padStart(2, "0")}`;

    const badges = document.createElement("span");
    badges.style.display = "inline-flex";
    badges.style.gap = "4px";
    if (post.draft) {
      const draftTag = document.createElement("span");
      draftTag.className = "tag tag-draft";
      draftTag.textContent = "draft";
      badges.appendChild(draftTag);
    }
    const extTag = document.createElement("span");
    extTag.className = "tag";
    extTag.textContent = `.${post.ext}`;
    badges.appendChild(extTag);

    metaEl.appendChild(trackSpan);
    metaEl.appendChild(badges);
    btn.appendChild(titleEl);
    btn.appendChild(subEl);
    btn.appendChild(metaEl);
    els.postList.appendChild(btn);
  }
}

function startNewPost() {
  state.isNew = true;
  state.activeTrack = state.activeTrackFilter || state.tracks[0]?.slug || "";
  state.activeSlug = null;
  state.previousTrack = null;
  state.previousSlug = null;
  slugManuallyEdited = false;

  const trackPosts = state.posts.filter((p) => p.track === state.activeTrack);
  const nextOrder =
    trackPosts.length > 0
      ? Math.max(...trackPosts.map((p) => Number(p.order || 0))) + 1
      : 1;

  els.title.value = "";
  els.slug.value = "";
  if (state.activeTrack) els.track.value = state.activeTrack;
  const defaultMod = trackPosts[trackPosts.length - 1]?.module || "Core Concepts";
  els.module.value = defaultMod;
  const { moduleOrderMap } = getModuleMetaForTrack(els.track.value);
  const defaultModInfo = moduleOrderMap.get(defaultMod);
  els.moduleOrder.value = defaultModInfo?.explicitNumber
    ? String(defaultModInfo.explicitNumber)
    : "";
  els.subsection.value = "";
  els.subsectionOrder.value = "";
  els.order.value = String(nextOrder);
  els.level.value = "Core";
  els.date.value = todayIso();
  els.ext.value = "md";
  els.summary.value = "";
  els.image.value = "";
  els.draft.checked = false;
  els.editor.value =
    "## Intuition & First Principles\n\nStart writing your lesson here...\n\n$$\nT(n) = a\\,T\\!\\left(\\frac{n}{b}\\right) + f(n)\n$$\n";
  els.deleteBtn.disabled = true;

  setDirty(false);
  renderModuleAndSubsectionOptions();
  updatePreview();
  renderSidebar();
  els.title.focus();
}

async function loadPost(track, slug) {
  const { post } = await api(
    `/api/posts/${encodeURIComponent(track)}/${encodeURIComponent(slug)}`
  );
  state.isNew = false;
  state.activeTrack = post.track;
  state.activeSlug = post.slug;
  state.previousTrack = post.track;
  state.previousSlug = post.slug;
  slugManuallyEdited = true;

  els.title.value = post.title;
  els.slug.value = post.slug;
  els.track.value = post.track;
  els.module.value = post.module;
  els.moduleOrder.value = post.moduleOrder ? String(post.moduleOrder) : "";
  els.subsection.value = post.subsection || "";
  els.subsectionOrder.value = post.subsectionOrder ? String(post.subsectionOrder) : "";
  els.order.value = String(post.order || 1);
  els.level.value = post.level || "Core";
  els.date.value = post.publishedAt;
  els.ext.value = post.ext;
  els.summary.value = post.summary;
  els.image.value = post.image || "";
  els.draft.checked = Boolean(post.draft);
  els.editor.value = post.content;
  els.deleteBtn.disabled = false;

  setDirty(false);
  renderModuleAndSubsectionOptions();
  updatePreview();
  renderSidebar();
}

async function refreshWorkspace(selectTarget = null) {
  const [{ tracks }, { posts }] = await Promise.all([
    api("/api/tracks"),
    api("/api/posts"),
  ]);
  state.tracks = tracks;
  state.posts = posts;
  renderTrackSelects();
  renderModuleAndSubsectionOptions();
  renderSidebar();

  if (selectTarget) {
    await loadPost(selectTarget.track, selectTarget.slug);
  } else if (
    !state.activeSlug &&
    posts.length > 0 &&
    !state.isNew
  ) {
    await loadPost(posts[0].track, posts[0].slug);
  } else if (posts.length === 0) {
    startNewPost();
  }
}

async function saveCurrentPost() {
  const track = els.track.value.trim();
  const slug = els.slug.value.trim();
  const title = els.title.value.trim();
  const moduleName = els.module.value.trim();
  const summary = els.summary.value.trim();
  const publishedAt = els.date.value.trim();

  if (!track) {
    showToast("Please select or create a partition track first.");
    return;
  }
  if (!title) {
    showToast("Please enter a lesson title.");
    els.title.focus();
    return;
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    showToast("Slug must be lowercase letters, numbers, and hyphens.");
    els.slug.focus();
    return;
  }
  if (!moduleName) {
    showToast("Please enter a module name.");
    els.module.focus();
    return;
  }
  if (!summary) {
    showToast("Please enter a short summary.");
    els.summary.focus();
    return;
  }
  if (!publishedAt) {
    showToast("Please choose a publication date.");
    els.date.focus();
    return;
  }

  els.saveBtn.disabled = true;
  try {
    const res = await api(
      `/api/posts/${encodeURIComponent(track)}/${encodeURIComponent(slug)}`,
      {
        method: "PUT",
        body: JSON.stringify({
          previousTrack: state.previousTrack,
          previousSlug: state.previousSlug,
          ext: els.ext.value,
          title,
          module: moduleName,
          moduleOrder: els.moduleOrder.value.trim(),
          subsection: els.subsection.value.trim(),
          subsectionOrder: els.subsectionOrder.value.trim(),
          order: Number(els.order.value || 1),
          level: els.level.value,
          summary,
          publishedAt,
          updatedAt: todayIso(),
          image: els.image.value.trim(),
          draft: els.draft.checked,
          content: els.editor.value,
        }),
      }
    );

    state.isNew = false;
    state.activeTrack = res.track;
    state.activeSlug = res.slug;
    state.previousTrack = res.track;
    state.previousSlug = res.slug;
    setDirty(false);
    await refreshWorkspace({ track: res.track, slug: res.slug });
    showToast(`Saved ${res.path}`);
  } catch (err) {
    showToast(err.message);
  } finally {
    els.saveBtn.disabled = false;
  }
}

async function deleteCurrentPost() {
  if (state.isNew || !state.activeSlug || !state.activeTrack) return;
  if (
    !confirm(
      `Delete "${state.activeTrack}/${state.activeSlug}"? This removes the file from content/.`
    )
  ) {
    return;
  }
  try {
    await api(
      `/api/posts/${encodeURIComponent(state.activeTrack)}/${encodeURIComponent(
        state.activeSlug
      )}`,
      { method: "DELETE" }
    );
    state.activeTrack = null;
    state.activeSlug = null;
    state.previousTrack = null;
    state.previousSlug = null;
    showToast("Lesson deleted");
    await refreshWorkspace();
  } catch (err) {
    showToast(err.message);
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

async function optimizeImageBeforeUpload(file) {
  const rawDataUrl = await readFileAsDataUrl(file);
  const skipTypes = ["image/svg+xml", "image/gif"];
  if (skipTypes.includes(file.type)) {
    return { filename: file.name, dataUrl: rawDataUrl };
  }

  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image decode failed"));
      el.src = rawDataUrl;
    });

    const MAX_DIM = 1600;
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (!width || !height) {
      return { filename: file.name, dataUrl: rawDataUrl };
    }

    if (width > MAX_DIM || height > MAX_DIM) {
      const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { filename: file.name, dataUrl: rawDataUrl };
    }
    ctx.drawImage(img, 0, 0, width, height);

    const webpDataUrl = canvas.toDataURL("image/webp", 0.84);
    if (
      webpDataUrl.startsWith("data:image/webp;base64,") &&
      (webpDataUrl.length < rawDataUrl.length || width < (img.naturalWidth || width))
    ) {
      return {
        filename: file.name.replace(/\.[^.]+$/, "") + ".webp",
        dataUrl: webpDataUrl,
      };
    }
  } catch {
    // Fallback to raw data URL
  }

  return { filename: file.name, dataUrl: rawDataUrl };
}

async function uploadImageFile(file) {
  const { filename, dataUrl } = await optimizeImageBeforeUpload(file);
  const track = els.track.value.trim() || "general";
  const slug = els.slug.value.trim() || "general";
  return api("/api/media", {
    method: "POST",
    body: JSON.stringify({
      filename,
      dataUrl,
      track,
      slug,
    }),
  });
}

function insertAtCursor(text) {
  const start = els.editor.selectionStart;
  const end = els.editor.selectionEnd;
  const val = els.editor.value;
  els.editor.value = val.slice(0, start) + text + val.slice(end);
  els.editor.selectionStart = els.editor.selectionEnd = start + text.length;
  els.editor.focus();
  setDirty(true);
  updatePreview();
}

function wrapSelection(before, after, placeholder) {
  const start = els.editor.selectionStart;
  const end = els.editor.selectionEnd;
  const val = els.editor.value;
  const selected = val.slice(start, end) || placeholder;
  const replacement = `${before}${selected}${after}`;
  els.editor.value = val.slice(0, start) + replacement + val.slice(end);
  els.editor.selectionStart = start + before.length;
  els.editor.selectionEnd = start + before.length + selected.length;
  els.editor.focus();
  setDirty(true);
  updatePreview();
}

function applyToolbarAction(action) {
  switch (action) {
    case "h2":
      insertAtCursor("\n## Section Title\n");
      break;
    case "bold":
      wrapSelection("**", "**", "bold text");
      break;
    case "italic":
      wrapSelection("*", "*", "italic text");
      break;
    case "code":
      wrapSelection("`", "`", "code");
      break;
    case "codeblock":
      insertAtCursor('\n```python title="example.py"\n# code here\n```\n');
      break;
    case "mermaid":
      insertAtCursor("\n```mermaid\nflowchart LR\n  A[\"Input\"] --> B[\"Process\"] --> C[\"Output\"]\n```\n");
      break;
    case "math":
      wrapSelection("$", "$", "O(n \\log n)");
      break;
    case "mathblock":
      insertAtCursor("\n$$\n\\nabla_{\\mathbf{w}} \\mathcal{L}(\\mathbf{w}) = 0\n$$\n");
      break;
    case "quote":
      insertAtCursor("\n> **First Principle:** Key takeaway\n");
      break;
    case "list":
      insertAtCursor("\n- Item one\n- Item two\n");
      break;
    case "link":
      wrapSelection("[", "](https://example.com)", "link text");
      break;
    case "table":
      insertAtCursor("\n| Dimension | Complexity | Notes |\n| --- | --- | --- |\n| Time | $O(n)$ | Linear |\n");
      break;
  }
}

function openTrackModal() {
  trackModalMode = "create";
  els.trackError.classList.add("hidden");
  trackSlugManuallyEdited = false;
  els.trackModalTitle.textContent = "Create New Partition";
  els.trackModalSub.innerHTML =
    "Creates <code>content/&lt;slug&gt;/_track.json</code> for a new subject track.";
  els.trackConfirmBtn.textContent = "Create Track";
  els.trackSlug.disabled = false;
  els.trackTitle.value = "";
  els.trackSlug.value = "";
  els.trackOrder.value = String(state.tracks.length + 1);
  els.trackLevel.value = "Core";
  els.trackIcon.value = "book";
  els.trackSummary.value = "";
  els.trackImage.value = "";
  els.trackModal.classList.remove("hidden");
  els.trackTitle.focus();
}

function openEditTrackModal() {
  const targetSlug =
    els.trackFilter.value || els.track.value || state.tracks[0]?.slug;
  const track = state.tracks.find((t) => t.slug === targetSlug);
  if (!track) {
    showToast("No partition available to edit.");
    return;
  }

  trackModalMode = "edit";
  els.trackError.classList.add("hidden");
  trackSlugManuallyEdited = true;
  els.trackModalTitle.textContent = `Edit Partition (${track.slug})`;
  els.trackModalSub.innerHTML = `Updates <code>content/${track.slug}/_track.json</code>.`;
  els.trackConfirmBtn.textContent = "Save Track";
  els.trackSlug.disabled = true;
  els.trackTitle.value = track.title;
  els.trackSlug.value = track.slug;
  els.trackOrder.value = String(track.order || 1);
  els.trackLevel.value = track.level || "Core";
  els.trackIcon.value = track.icon || "book";
  els.trackSummary.value = track.summary || "";
  els.trackImage.value = track.image || "";
  els.trackModal.classList.remove("hidden");
  els.trackTitle.focus();
}

async function submitTrackForm(e) {
  e.preventDefault();
  els.trackError.classList.add("hidden");
  els.trackConfirmBtn.disabled = true;
  const slug = els.trackSlug.value.trim().toLowerCase();
  const payload = {
    title: els.trackTitle.value.trim(),
    slug,
    order: Number(els.trackOrder.value || 1),
    level: els.trackLevel.value,
    icon: els.trackIcon.value,
    summary: els.trackSummary.value.trim(),
    image: els.trackImage.value.trim(),
  };

  try {
    const isEdit = trackModalMode === "edit";
    const endpoint = isEdit
      ? `/api/tracks/${encodeURIComponent(slug)}`
      : "/api/tracks";
    const res = await api(endpoint, {
      method: isEdit ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });
    els.trackModal.classList.add("hidden");
    state.activeTrackFilter = res.track.slug;
    const prevTarget =
      state.activeTrack && state.activeSlug
        ? { track: state.activeTrack, slug: state.activeSlug }
        : null;
    await refreshWorkspace(prevTarget);
    if (!isEdit) {
      els.track.value = res.track.slug;
    }
    updatePreview();
    showToast(
      isEdit
        ? `Updated partition ${res.track.title}`
        : `Created partition ${res.track.title}`
    );
  } catch (err) {
    els.trackError.textContent = err.message;
    els.trackError.classList.remove("hidden");
  } finally {
    els.trackConfirmBtn.disabled = false;
  }
}

function buildTrackModulesModel(track, trackPosts) {
  const modIdxMap = new Map();
  const modNumMap = new Map();
  const subIdxMap = new Map();
  if (Array.isArray(track.modules)) {
    track.modules.forEach((entry, idx) => {
      const name = String(typeof entry === "string" ? entry : entry?.name || "").trim();
      if (!name) return;
      if (!modIdxMap.has(name)) modIdxMap.set(name, idx);
      if (
        entry &&
        typeof entry !== "string" &&
        typeof entry.number === "number" &&
        Number.isFinite(entry.number) &&
        entry.number > 0 &&
        !modNumMap.has(name)
      ) {
        modNumMap.set(name, Math.floor(entry.number));
      }
      if (entry && typeof entry !== "string" && Array.isArray(entry.subsections)) {
        const sMap = new Map();
        entry.subsections.forEach((s, sIdx) => {
          const trimmed = String(s || "").trim();
          if (trimmed && !sMap.has(trimmed)) sMap.set(trimmed, sIdx);
        });
        subIdxMap.set(name, sMap);
      }
    });
  }

  const byModule = new Map();
  for (const post of trackPosts) {
    const modName = post.module || "General";
    const list = byModule.get(modName) || [];
    list.push(post);
    byModule.set(modName, list);
  }

  const orderedModules = Array.from(byModule.entries())
    .map(([name, posts]) => {
      const sorted = [...posts].sort((a, b) => a.order - b.order);
      const cfgRank = modIdxMap.has(name) ? modIdxMap.get(name) : Infinity;
      const cfgNum = modNumMap.get(name);
      const modOrders = sorted
        .map((p) => Number(p.moduleOrder))
        .filter((v) => Number.isFinite(v) && v > 0);
      const expRank = modOrders.length ? Math.min(...modOrders) : Infinity;
      const effectiveRank = Number.isFinite(expRank)
        ? Math.floor(expRank)
        : cfgNum ?? Infinity;
      const minOrder = sorted[0]?.order ?? Infinity;
      return { name, posts: sorted, cfgRank, effectiveRank, minOrder };
    })
    .sort(
      (a, b) =>
        compareRankCms(a.effectiveRank, b.effectiveRank) ||
        compareRankCms(a.cfgRank, b.cfgRank) ||
        compareRankCms(a.minOrder, b.minOrder) ||
        a.name.localeCompare(b.name)
    );

  return orderedModules.map(({ name, posts, effectiveRank }) => {
    const sIdxMap = subIdxMap.get(name);
    const bySub = new Map();
    for (const p of posts) {
      const sub = (p.subsection || "").trim();
      if (!sub) continue;
      const list = bySub.get(sub) || [];
      list.push(p);
      bySub.set(sub, list);
    }

    const subsections = Array.from(bySub.entries())
      .map(([subName, subPosts]) => {
        const cfgRank = sIdxMap?.has(subName) ? sIdxMap.get(subName) : Infinity;
        const subOrders = subPosts
          .map((p) => Number(p.subsectionOrder))
          .filter((v) => Number.isFinite(v) && v > 0);
        const expRank = subOrders.length ? Math.min(...subOrders) : Infinity;
        const minOrder = subPosts[0]?.order ?? Infinity;
        return { subName, cfgRank, expRank, minOrder };
      })
      .sort(
        (a, b) =>
          compareRankCms(a.cfgRank, b.cfgRank) ||
          compareRankCms(a.expRank, b.expRank) ||
          compareRankCms(a.minOrder, b.minOrder) ||
          a.subName.localeCompare(b.subName)
      )
      .map((s) => s.subName);

    const publishedCount = posts.filter((p) => !p.draft).length;
    return {
      name,
      explicitNumber: Number.isFinite(effectiveRank) ? effectiveRank : undefined,
      subsections,
      lessonCount: posts.length,
      publishedCount,
    };
  });
}

function sortModulesModalItems() {
  state.modulesModalItems = state.modulesModalItems
    .map((m, idx) => ({ m, idx }))
    .sort((a, b) => {
      const numA = Number.isFinite(a.m.explicitNumber) ? a.m.explicitNumber : Infinity;
      const numB = Number.isFinite(b.m.explicitNumber) ? b.m.explicitNumber : Infinity;
      return compareRankCms(numA, numB) || compareRankCms(a.idx, b.idx);
    })
    .map(({ m }) => m);
}

function renderModulesOrderList() {
  els.modulesOrderList.innerHTML = "";
  if (state.modulesModalItems.length === 0) {
    const empty = document.createElement("div");
    empty.style.fontSize = "12.5px";
    empty.style.color = "var(--muted)";
    empty.style.padding = "12px 4px";
    empty.textContent = "No modules found in this partition yet.";
    els.modulesOrderList.appendChild(empty);
    return;
  }

  let nextAutoMod = 1;
  state.modulesModalItems.forEach((mod, modIdx) => {
    const isDraftOnly = mod.publishedCount === 0;
    const effectiveModNum = Number.isFinite(mod.explicitNumber)
      ? mod.explicitNumber
      : nextAutoMod;
    nextAutoMod = Math.max(nextAutoMod + 1, effectiveModNum + 1);

    const card = document.createElement("div");
    card.className = "module-order-card";

    const row = document.createElement("div");
    row.className = "module-order-row";

    const label = document.createElement("div");
    label.className = "module-order-label";

    const numWrap = document.createElement("label");
    numWrap.className = "module-num-edit";
    numWrap.title = "Edit module number";
    const numPrefix = document.createElement("span");
    numPrefix.textContent = "M";
    const numInput = document.createElement("input");
    numInput.type = "number";
    numInput.min = "1";
    numInput.className = "module-num-input";
    numInput.placeholder = String(effectiveModNum);
    numInput.value = Number.isFinite(mod.explicitNumber)
      ? String(mod.explicitNumber)
      : String(effectiveModNum);
    numInput.addEventListener("change", () => {
      const raw = numInput.value.trim();
      const parsed = Number(raw);
      mod.explicitNumber =
        raw !== "" && Number.isFinite(parsed) && parsed > 0
          ? Math.floor(parsed)
          : undefined;
      sortModulesModalItems();
      renderModulesOrderList();
    });
    numWrap.appendChild(numPrefix);
    numWrap.appendChild(numInput);

    const nameSpan = document.createElement("span");
    nameSpan.textContent = mod.name;

    label.appendChild(numWrap);
    label.appendChild(nameSpan);
    if (isDraftOnly) {
      const draftTag = document.createElement("span");
      draftTag.className = "tag tag-draft";
      draftTag.textContent = "draft";
      label.appendChild(draftTag);
    }

    const arrows = document.createElement("div");
    arrows.className = "order-arrows";

    const swapModules = (i, j) => {
      const arr = state.modulesModalItems;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      if (arr.some((m) => Number.isFinite(m.explicitNumber))) {
        arr.forEach((m, idx) => {
          m.explicitNumber = idx + 1;
        });
      }
      renderModulesOrderList();
    };

    const upBtn = document.createElement("button");
    upBtn.type = "button";
    upBtn.className = "btn btn-sm";
    upBtn.textContent = "↑";
    upBtn.disabled = modIdx === 0;
    upBtn.addEventListener("click", () => swapModules(modIdx - 1, modIdx));

    const downBtn = document.createElement("button");
    downBtn.type = "button";
    downBtn.className = "btn btn-sm";
    downBtn.textContent = "↓";
    downBtn.disabled = modIdx === state.modulesModalItems.length - 1;
    downBtn.addEventListener("click", () => swapModules(modIdx, modIdx + 1));

    arrows.appendChild(upBtn);
    arrows.appendChild(downBtn);
    row.appendChild(label);
    row.appendChild(arrows);
    card.appendChild(row);

    if (mod.subsections.length > 0) {
      const subList = document.createElement("div");
      subList.className = "sub-order-list";

      mod.subsections.forEach((subName, subIdx) => {
        const subRow = document.createElement("div");
        subRow.className = "sub-order-row";

        const subLabel = document.createElement("div");
        subLabel.className = "sub-order-label";

        const subPill = document.createElement("span");
        subPill.className = "order-num-pill";
        subPill.textContent = `${effectiveModNum}.${subIdx + 1}`;

        const subText = document.createElement("span");
        subText.textContent = subName;

        subLabel.appendChild(subPill);
        subLabel.appendChild(subText);

        const subArrows = document.createElement("div");
        subArrows.className = "order-arrows";

        const subUp = document.createElement("button");
        subUp.type = "button";
        subUp.className = "btn btn-sm";
        subUp.textContent = "↑";
        subUp.disabled = subIdx === 0;
        subUp.addEventListener("click", () => {
          const subs = mod.subsections;
          [subs[subIdx - 1], subs[subIdx]] = [subs[subIdx], subs[subIdx - 1]];
          renderModulesOrderList();
        });

        const subDown = document.createElement("button");
        subDown.type = "button";
        subDown.className = "btn btn-sm";
        subDown.textContent = "↓";
        subDown.disabled = subIdx === mod.subsections.length - 1;
        subDown.addEventListener("click", () => {
          const subs = mod.subsections;
          [subs[subIdx], subs[subIdx + 1]] = [subs[subIdx + 1], subs[subIdx]];
          renderModulesOrderList();
        });

        subArrows.appendChild(subUp);
        subArrows.appendChild(subDown);
        subRow.appendChild(subLabel);
        subRow.appendChild(subArrows);
        subList.appendChild(subRow);
      });

      card.appendChild(subList);
    }

    els.modulesOrderList.appendChild(card);
  });
}

function openModulesModal() {
  const targetSlug =
    els.trackFilter.value || els.track.value || state.tracks[0]?.slug;
  const track = state.tracks.find((t) => t.slug === targetSlug);
  if (!track) {
    showToast("No partition selected.");
    return;
  }
  const trackPosts = state.posts.filter((p) => p.track === track.slug);
  state.modulesModalTrackSlug = track.slug;
  state.modulesModalItems = buildTrackModulesModel(track, trackPosts);
  els.modulesModalTitle.textContent = `${track.title} · Modules`;
  els.modulesError.classList.add("hidden");
  renderModulesOrderList();
  els.modulesModal.classList.remove("hidden");
}

async function saveModulesOrder() {
  if (!state.modulesModalTrackSlug) return;
  els.modulesError.classList.add("hidden");
  els.modulesSaveBtn.disabled = true;
  try {
    await api(
      `/api/tracks/${encodeURIComponent(state.modulesModalTrackSlug)}/modules`,
      {
        method: "PUT",
        body: JSON.stringify({
          modules: state.modulesModalItems.map((m) => ({
            name: m.name,
            ...(Number.isFinite(m.explicitNumber)
              ? { number: m.explicitNumber }
              : {}),
            subsections: m.subsections,
          })),
        }),
      }
    );
    els.modulesModal.classList.add("hidden");
    const prevTarget =
      state.activeTrack && state.activeSlug
        ? { track: state.activeTrack, slug: state.activeSlug }
        : null;
    await refreshWorkspace(prevTarget);
    showToast("Saved module & subsection order");
  } catch (err) {
    els.modulesError.textContent = err.message;
    els.modulesError.classList.remove("hidden");
  } finally {
    els.modulesSaveBtn.disabled = false;
  }
}

async function refreshStorageStatus() {
  try {
    const info = await api("/api/media/config");
    const isR2 = info.storage === "r2";
    els.storageBtn.textContent = isR2
      ? `Media: R2 (${info.r2.bucket})`
      : "Media: Local";
  } catch {
    els.storageBtn.textContent = "Media: Local";
  }
}

async function openStorageModal() {
  els.storageError.classList.add("hidden");
  els.storageModal.classList.remove("hidden");
  try {
    const info = await api("/api/media/config");
    els.r2AccountId.value = info.r2.accountId || "";
    els.r2Bucket.value = info.r2.bucket || "plain-theory-public";
    els.r2Prefix.value = info.r2.prefix || "";
    els.r2PublicUrl.value = info.r2.publicUrl || "";
    els.r2CacheControl.value =
      info.r2.cacheControl || "public, max-age=31536000, immutable";
    els.r2CacheTip.classList.toggle("hidden", !info.r2.isR2DevUrl);
    els.r2AccessKey.value = "";
    els.r2SecretKey.value = "";
    els.r2AccessKey.placeholder = info.r2.accessKeyIdMasked
      ? `Current: ${info.r2.accessKeyIdMasked} (leave blank to keep)`
      : "R2 Access Key ID";
    els.r2SecretKey.placeholder = info.r2.hasSecretKey
      ? "Saved (leave blank to keep)"
      : "R2 Secret Access Key";
  } catch (err) {
    els.storageError.textContent = err.message;
    els.storageError.classList.remove("hidden");
  }
}

async function saveR2Config(e) {
  e.preventDefault();
  els.storageError.classList.add("hidden");
  els.storageSaveBtn.disabled = true;
  try {
    const res = await api("/api/media/config", {
      method: "PUT",
      body: JSON.stringify({
        storage: "r2",
        accountId: els.r2AccountId.value.trim(),
        bucket: els.r2Bucket.value.trim() || "plain-theory-public",
        prefix: els.r2Prefix.value.trim(),
        publicUrl: els.r2PublicUrl.value.trim(),
        cacheControl: els.r2CacheControl.value.trim(),
        accessKeyId: els.r2AccessKey.value.trim(),
        secretAccessKey: els.r2SecretKey.value.trim(),
      }),
    });
    els.storageModal.classList.add("hidden");
    await refreshStorageStatus();
    showToast(
      res.isR2DevUrl
        ? `R2 (${res.bucket}) saved — attach a Custom Domain for CDN caching`
        : `Cloudflare R2 (${res.bucket}) enabled!`
    );
  } catch (err) {
    els.storageError.textContent = err.message;
    els.storageError.classList.remove("hidden");
  } finally {
    els.storageSaveBtn.disabled = false;
  }
}

async function testR2Connection() {
  els.storageError.classList.add("hidden");
  els.storageTestBtn.disabled = true;
  try {
    const res = await api("/api/media/test", { method: "POST" });
    showToast(`Bucket "${res.bucket}" reachable (Cache: ${res.cacheControl})`);
  } catch (err) {
    els.storageError.textContent = err.message;
    els.storageError.classList.remove("hidden");
  } finally {
    els.storageTestBtn.disabled = false;
  }
}

async function switchToLocalStorage() {
  els.storageError.classList.add("hidden");
  try {
    await api("/api/media/config", {
      method: "PUT",
      body: JSON.stringify({ storage: "local" }),
    });
    els.storageModal.classList.add("hidden");
    await refreshStorageStatus();
    showToast("Switched media storage to local public/media/");
  } catch (err) {
    els.storageError.textContent = err.message;
    els.storageError.classList.remove("hidden");
  }
}

async function openPublishModal() {
  els.gitError.classList.add("hidden");
  els.gitFiles.textContent = "Checking git status...";
  els.publishModal.classList.remove("hidden");
  try {
    const { files } = await api("/api/git/status");
    els.gitFiles.textContent =
      files.length > 0 ? files.join("\n") : "No uncommitted changes detected.";
    if (state.activeTrack && state.activeSlug) {
      els.commitMsg.value = `notes(${state.activeTrack}): update ${state.activeSlug}`;
    }
  } catch (err) {
    els.gitFiles.textContent = err.message;
  }
}

async function confirmPublish() {
  els.gitError.classList.add("hidden");
  els.gitConfirmBtn.disabled = true;
  try {
    const res = await api("/api/git/publish", {
      method: "POST",
      body: JSON.stringify({
        message: els.commitMsg.value.trim() || "Update knowledge base notes",
        push: els.gitPushCheck.checked,
      }),
    });
    els.publishModal.classList.add("hidden");
    showToast(
      res.committed
        ? res.pushed
          ? "Committed & pushed!"
          : "Committed locally!"
        : res.message
    );
  } catch (err) {
    els.gitError.textContent = err.message;
    els.gitError.classList.remove("hidden");
  } finally {
    els.gitConfirmBtn.disabled = false;
  }
}

function renderAuthView() {
  els.studio.classList.add("hidden");
  els.authScreen.classList.remove("hidden");
  els.authError.classList.add("hidden");
  if (!state.configured) {
    els.authTitle.textContent = "Create Local CMS Login";
    els.authSubtitle.innerHTML =
      "First-time setup: credentials are hashed and stored locally in <code>.cms.env</code>.";
    els.authSubmit.textContent = "Create Account & Enter Studio";
    els.authPassword.autocomplete = "new-password";
  } else {
    els.authTitle.textContent = "Sign in to PlainTheory Studio";
    els.authSubtitle.innerHTML =
      "Log in to write and preview partitioned lessons in <code>content/</code>.";
    els.authSubmit.textContent = "Sign in";
    els.authPassword.autocomplete = "current-password";
  }
}

async function initAuth() {
  const status = await api("/api/auth/status");
  state.configured = status.configured;
  state.authenticated = status.authenticated;

  if (!state.authenticated) {
    renderAuthView();
    return;
  }

  els.authScreen.classList.add("hidden");
  els.studio.classList.remove("hidden");
  await Promise.all([refreshWorkspace(), refreshStorageStatus()]);
}

// Theme initialization (defaults to dark to match PlainTheory theme)
function syncThemeLabel() {
  const isDark = document.documentElement.classList.contains("dark");
  els.themeToggle.textContent = isDark ? "Light" : "Dark";
}

if (localStorage.getItem("cms-theme") !== "light") {
  document.documentElement.classList.add("dark");
}
syncThemeLabel();

els.themeToggle.addEventListener("click", () => {
  const isDark = document.documentElement.classList.toggle("dark");
  localStorage.setItem("cms-theme", isDark ? "dark" : "light");
  syncThemeLabel();
  renderMermaidBlocks();
});

els.authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  els.authError.classList.add("hidden");
  const endpoint = state.configured ? "/api/auth/login" : "/api/auth/setup";
  try {
    await api(endpoint, {
      method: "POST",
      body: JSON.stringify({
        username: els.authUsername.value.trim(),
        password: els.authPassword.value,
      }),
    });
    els.authPassword.value = "";
    await initAuth();
  } catch (err) {
    els.authError.textContent = err.message;
    els.authError.classList.remove("hidden");
  }
});

els.logoutBtn.addEventListener("click", async () => {
  await api("/api/auth/logout", { method: "POST" });
  state.authenticated = false;
  state.activeTrack = null;
  state.activeSlug = null;
  renderAuthView();
});

els.trackFilter.addEventListener("change", () => {
  state.activeTrackFilter = els.trackFilter.value;
  renderSidebar();
});

els.editTrackBtn.addEventListener("click", openEditTrackModal);
els.newTrackBtn.addEventListener("click", openTrackModal);
els.trackCancelBtn.addEventListener("click", () => els.trackModal.classList.add("hidden"));
els.trackForm.addEventListener("submit", submitTrackForm);

els.uploadTrackImgBtn.addEventListener("click", () => els.trackFileInput.click());
els.trackFileInput.addEventListener("change", async () => {
  const file = els.trackFileInput.files?.[0];
  if (!file) return;
  try {
    const { filename, dataUrl } = await optimizeImageBeforeUpload(file);
    const track = els.trackSlug.value.trim().toLowerCase() || "general";
    const res = await api("/api/media", {
      method: "POST",
      body: JSON.stringify({
        filename,
        dataUrl,
        track,
        slug: "track-cover",
      }),
    });
    els.trackImage.value = res.url;
    const kb = res.bytes ? ` (${Math.max(1, Math.round(res.bytes / 1024))} KB)` : "";
    showToast(`Track thumbnail uploaded${kb}`);
  } catch (err) {
    showToast(err.message);
  } finally {
    els.trackFileInput.value = "";
  }
});

els.trackTitle.addEventListener("input", () => {
  if (!trackSlugManuallyEdited) {
    els.trackSlug.value = slugify(els.trackTitle.value);
  }
});
els.trackSlug.addEventListener("input", () => {
  trackSlugManuallyEdited = true;
});

els.newPostBtn.addEventListener("click", () => {
  if (state.dirty && !confirm("Discard unsaved changes?")) return;
  startNewPost();
});

els.searchInput.addEventListener("input", () => {
  state.searchQuery = els.searchInput.value;
  renderSidebar();
});

els.title.addEventListener("input", () => {
  if (state.isNew && !slugManuallyEdited) {
    els.slug.value = slugify(els.title.value);
  }
  setDirty(true);
  updatePreview();
});

els.slug.addEventListener("input", () => {
  slugManuallyEdited = true;
  setDirty(true);
});

moduleComboboxCtrl = setupCombobox({
  root: els.moduleCombobox,
  input: els.module,
  toggleBtn: els.moduleDropdownBtn,
  menu: els.moduleDropdown,
  getItems: getAvailableModuleItems,
  entityLabel: "module",
  onSelect: (item) => {
    els.moduleOrder.value = item.explicitNumber ? String(item.explicitNumber) : "";
    renderModuleAndSubsectionOptions();
    setDirty(true);
    updatePreview();
  },
});

subsectionComboboxCtrl = setupCombobox({
  root: els.subsectionCombobox,
  input: els.subsection,
  toggleBtn: els.subsectionDropdownBtn,
  menu: els.subsectionDropdown,
  getItems: getAvailableSubsectionItems,
  entityLabel: "subsection",
  onSelect: (item) => {
    els.subsectionOrder.value = item.explicitNumber ? String(item.explicitNumber) : "";
    renderModuleAndSubsectionOptions();
    setDirty(true);
    updatePreview();
  },
});

for (const field of [
  els.track,
  els.module,
  els.moduleOrder,
  els.subsection,
  els.subsectionOrder,
  els.order,
  els.level,
  els.date,
  els.ext,
  els.summary,
  els.image,
  els.draft,
  els.editor,
]) {
  field.addEventListener("input", () => {
    if (field === els.track || field === els.module) {
      renderModuleAndSubsectionOptions();
    }
    setDirty(true);
    updatePreview();
  });
}

els.editor.addEventListener("keydown", (e) => {
  if (e.key === "Tab") {
    e.preventDefault();
    insertAtCursor("  ");
  }
});

els.editor.addEventListener("dragover", (e) => e.preventDefault());
els.editor.addEventListener("drop", async (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (!file || !file.type.startsWith("image/")) return;
  e.preventDefault();
  try {
    const res = await uploadImageFile(file);
    insertAtCursor(`\n![${file.name.replace(/\.[^.]+$/, "")}](${res.url})\n`);
    const kb = res.bytes ? ` (${Math.max(1, Math.round(res.bytes / 1024))} KB)` : "";
    showToast(`Image uploaded${kb}`);
  } catch (err) {
    showToast(err.message);
  }
});

document.querySelectorAll("[data-md]").forEach((btn) => {
  btn.addEventListener("click", () => applyToolbarAction(btn.dataset.md));
});

els.uploadThumbBtn.addEventListener("click", () => els.thumbFileInput.click());
els.thumbFileInput.addEventListener("change", async () => {
  const file = els.thumbFileInput.files?.[0];
  if (!file) return;
  try {
    const res = await uploadImageFile(file);
    els.image.value = res.url;
    setDirty(true);
    updatePreview();
    const kb = res.bytes ? ` (${Math.max(1, Math.round(res.bytes / 1024))} KB)` : "";
    showToast(`Thumbnail uploaded${kb}`);
  } catch (err) {
    showToast(err.message);
  } finally {
    els.thumbFileInput.value = "";
  }
});

els.insertImgBtn.addEventListener("click", () => els.inlineFileInput.click());
els.inlineFileInput.addEventListener("change", async () => {
  const file = els.inlineFileInput.files?.[0];
  if (!file) return;
  try {
    const res = await uploadImageFile(file);
    insertAtCursor(`\n![${file.name.replace(/\.[^.]+$/, "")}](${res.url})\n`);
    const kb = res.bytes ? ` (${Math.max(1, Math.round(res.bytes / 1024))} KB)` : "";
    showToast(`Image inserted${kb}`);
  } catch (err) {
    showToast(err.message);
  } finally {
    els.inlineFileInput.value = "";
  }
});

els.modeArticleBtn.addEventListener("click", () => {
  state.previewMode = "article";
  els.articlePreview.classList.remove("hidden");
  els.cardPreview.classList.add("hidden");
  els.modeArticleBtn.classList.add("btn-primary");
  els.modeCardBtn.classList.remove("btn-primary");
});

els.modeCardBtn.addEventListener("click", () => {
  state.previewMode = "card";
  els.cardPreview.classList.remove("hidden");
  els.articlePreview.classList.add("hidden");
  els.modeCardBtn.classList.add("btn-primary");
  els.modeArticleBtn.classList.remove("btn-primary");
});

els.saveBtn.addEventListener("click", saveCurrentPost);
els.deleteBtn.addEventListener("click", deleteCurrentPost);
els.modulesBtn.addEventListener("click", openModulesModal);
els.modulesCancelBtn.addEventListener("click", () => els.modulesModal.classList.add("hidden"));
els.modulesSaveBtn.addEventListener("click", saveModulesOrder);
els.publishBtn.addEventListener("click", openPublishModal);
els.gitCancelBtn.addEventListener("click", () => els.publishModal.classList.add("hidden"));
els.gitConfirmBtn.addEventListener("click", confirmPublish);
els.storageBtn.addEventListener("click", openStorageModal);
els.storageTestBtn.addEventListener("click", testR2Connection);
els.storageCancelBtn.addEventListener("click", () => els.storageModal.classList.add("hidden"));
els.storageLocalBtn.addEventListener("click", switchToLocalStorage);
els.storageForm.addEventListener("submit", saveR2Config);
els.r2PublicUrl.addEventListener("input", () => {
  const val = els.r2PublicUrl.value.trim();
  els.r2CacheTip.classList.toggle("hidden", !val.includes(".r2.dev"));
});

window.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
    if (!state.authenticated) return;
    e.preventDefault();
    saveCurrentPost();
  }
});

initAuth().catch((err) => {
  console.error(err);
  showToast(err.message);
});
