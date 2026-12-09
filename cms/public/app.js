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
  themeToggle: document.getElementById("theme-toggle"),
  deleteBtn: document.getElementById("delete-btn"),
  publishBtn: document.getElementById("publish-btn"),
  saveBtn: document.getElementById("save-btn"),
  logoutBtn: document.getElementById("logout-btn"),
  trackFilter: document.getElementById("track-filter"),
  newTrackBtn: document.getElementById("new-track-btn"),
  newPostBtn: document.getElementById("new-post-btn"),
  searchInput: document.getElementById("search-input"),
  postList: document.getElementById("post-list"),
  title: document.getElementById("post-title"),
  slug: document.getElementById("post-slug"),
  track: document.getElementById("post-track"),
  module: document.getElementById("post-module"),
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
  trackForm: document.getElementById("track-form"),
  trackTitle: document.getElementById("track-title"),
  trackSlug: document.getElementById("track-slug"),
  trackOrder: document.getElementById("track-order"),
  trackLevel: document.getElementById("track-level"),
  trackIcon: document.getElementById("track-icon"),
  trackSummary: document.getElementById("track-summary"),
  trackError: document.getElementById("track-error"),
  trackCancelBtn: document.getElementById("track-cancel-btn"),
  trackConfirmBtn: document.getElementById("track-confirm-btn"),
  publishModal: document.getElementById("publish-modal"),
  gitFiles: document.getElementById("git-files"),
  commitMsg: document.getElementById("commit-msg"),
  gitPushCheck: document.getElementById("git-push-check"),
  gitError: document.getElementById("git-error"),
  gitCancelBtn: document.getElementById("git-cancel-btn"),
  gitConfirmBtn: document.getElementById("git-confirm-btn"),
  toast: document.getElementById("toast"),
};

let slugManuallyEdited = false;
let trackSlugManuallyEdited = false;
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

function updatePreview() {
  const title = els.title.value.trim() || "Untitled Lesson";
  const trackObj = state.tracks.find((t) => t.slug === els.track.value);
  const trackLabel = trackObj ? trackObj.title : els.track.value || "Track";
  const moduleName = els.module.value.trim() || "General";
  const level = els.level.value || "Core";
  const formattedDate = formatDateDisplay(els.date.value);
  const body = els.editor.value;
  const imgSrc = els.image.value.trim();

  els.prevMetaBadges.innerHTML = "";
  for (const label of [trackLabel, moduleName, level]) {
    const span = document.createElement("span");
    span.className = "preview-badge";
    span.textContent = label;
    els.prevMetaBadges.appendChild(span);
  }

  els.prevTitle.textContent = title;
  els.prevDate.textContent = formattedDate ? `Published ${formattedDate}` : "";
  els.prevBody.innerHTML = renderMarkdown(body);
  scheduleHighlight();

  els.cardPrevModule.textContent = moduleName;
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

function renderSidebar() {
  const q = state.searchQuery.toLowerCase();
  const filtered = state.posts.filter((p) => {
    if (state.activeTrackFilter && p.track !== state.activeTrackFilter) {
      return false;
    }
    return (
      p.title.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      p.module.toLowerCase().includes(q) ||
      p.track.toLowerCase().includes(q)
    );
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

    const subEl = document.createElement("div");
    subEl.className = "post-item-sub";
    subEl.textContent = `${post.module}`;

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
  els.module.value = trackPosts[trackPosts.length - 1]?.module || "Core Concepts";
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
  els.trackError.classList.add("hidden");
  trackSlugManuallyEdited = false;
  els.trackTitle.value = "";
  els.trackSlug.value = "";
  els.trackOrder.value = String(state.tracks.length + 1);
  els.trackLevel.value = "Core";
  els.trackIcon.value = "book";
  els.trackSummary.value = "";
  els.trackModal.classList.remove("hidden");
  els.trackTitle.focus();
}

async function submitNewTrack(e) {
  e.preventDefault();
  els.trackError.classList.add("hidden");
  els.trackConfirmBtn.disabled = true;
  try {
    const res = await api("/api/tracks", {
      method: "POST",
      body: JSON.stringify({
        title: els.trackTitle.value.trim(),
        slug: els.trackSlug.value.trim().toLowerCase(),
        order: Number(els.trackOrder.value || 1),
        level: els.trackLevel.value,
        icon: els.trackIcon.value,
        summary: els.trackSummary.value.trim(),
      }),
    });
    els.trackModal.classList.add("hidden");
    state.activeTrackFilter = res.track.slug;
    await refreshWorkspace();
    els.track.value = res.track.slug;
    showToast(`Created partition ${res.track.title}`);
  } catch (err) {
    els.trackError.textContent = err.message;
    els.trackError.classList.remove("hidden");
  } finally {
    els.trackConfirmBtn.disabled = false;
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
    els.authTitle.textContent = "Sign in to FPCS Studio";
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
  await refreshWorkspace();
}

// Theme initialization
if (localStorage.getItem("cms-theme") === "dark") {
  document.documentElement.classList.add("dark");
}

els.themeToggle.addEventListener("click", () => {
  const isDark = document.documentElement.classList.toggle("dark");
  localStorage.setItem("cms-theme", isDark ? "dark" : "light");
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

els.newTrackBtn.addEventListener("click", openTrackModal);
els.trackCancelBtn.addEventListener("click", () => els.trackModal.classList.add("hidden"));
els.trackForm.addEventListener("submit", submitNewTrack);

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

for (const field of [
  els.track,
  els.module,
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
els.publishBtn.addEventListener("click", openPublishModal);
els.gitCancelBtn.addEventListener("click", () => els.publishModal.classList.add("hidden"));
els.gitConfirmBtn.addEventListener("click", confirmPublish);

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
