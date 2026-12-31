(() => {
  "use strict";

  const STORAGE_KEY = "myLyricsLibrary.progress.v1";

  const state = {
    searchQuery: "",
    filter: "all", // "all" | "completed" | "pending"
    sortBy: "default", // "default" | "az" | "za"
    activeSongId: null,
    isPerformanceMode: false,
    progressMap: {},
    lastFocusedElement: null,
    toastTimer: null
  };

  // DOM References
  const els = {
    totalSongsCount: document.getElementById("totalSongsCount"),
    completedSongsCount: document.getElementById("completedSongsCount"),
    pendingSongsCount: document.getElementById("pendingSongsCount"),
    completionPercent: document.getElementById("completionPercent"),
    progressSummaryText: document.getElementById("progressSummaryText"),
    progressTrack: document.getElementById("progressTrack"),
    progressFill: document.getElementById("progressFill"),

    searchInput: document.getElementById("searchInput"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    filterPills: Array.from(document.querySelectorAll(".filter-pill")),
    sortSelect: document.getElementById("sortSelect"),
    resultsMeta: document.getElementById("resultsMeta"),
    songTableBody: document.getElementById("songTableBody"),
    emptyState: document.getElementById("emptyState"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),

    resetProgressBtn: document.getElementById("resetProgressBtn"),
    confirmResetModal: document.getElementById("confirmResetModal"),
    cancelResetBtn: document.getElementById("cancelResetBtn"),
    confirmResetBtn: document.getElementById("confirmResetBtn"),

    lyricsModal: document.getElementById("lyricsModal"),
    viewerBackBtn: document.getElementById("viewerBackBtn"),
    viewerPerformanceBtn: document.getElementById("viewerPerformanceBtn"),
    viewerPerformanceLabel: document.getElementById("viewerPerformanceLabel"),
    viewerCopyBtn: document.getElementById("viewerCopyBtn"),
    viewerCopyLabel: document.getElementById("viewerCopyLabel"),
    viewerToggleStatusBtn: document.getElementById("viewerToggleStatusBtn"),
    viewerToggleStatusLabel: document.getElementById("viewerToggleStatusLabel"),
    viewerSongIndex: document.getElementById("viewerSongIndex"),
    viewerStatusBadge: document.getElementById("viewerStatusBadge"),
    viewerSongTitle: document.getElementById("viewerSongTitle"),
    viewerSongArtist: document.getElementById("viewerSongArtist"),
    viewerNotice: document.getElementById("viewerNotice"),
    viewerLyricsText: document.getElementById("viewerLyricsText"),
    viewerBodyScroll: document.getElementById("viewerBodyScroll"),
    viewerPrevBtn: document.getElementById("viewerPrevBtn"),
    viewerPrevName: document.getElementById("viewerPrevName"),
    viewerNextBtn: document.getElementById("viewerNextBtn"),
    viewerNextName: document.getElementById("viewerNextName"),

    toast: document.getElementById("toast")
  };

  function loadProgress() {
    const initial = {};
    for (const song of SONGS_DATA) {
      initial[song.id] = Boolean(song.completed);
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return initial;
      }
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        for (const song of SONGS_DATA) {
          if (Object.prototype.hasOwnProperty.call(parsed, song.id)) {
            initial[song.id] = Boolean(parsed[song.id]);
          }
        }
      }
    } catch {
      // Fall back safely if localStorage is unavailable or malformed
    }

    return initial;
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progressMap));
    } catch {
      showToast("Unable to save progress in this browser mode.");
    }
  }

  function isCompleted(songId) {
    return Boolean(state.progressMap[songId]);
  }

  function setSongCompletion(songId, completed) {
    state.progressMap[songId] = Boolean(completed);
    saveProgress();
    renderAll();

    if (state.activeSongId === songId) {
      renderViewerContent(songId);
    }
  }

  function getFilteredAndSortedSongs() {
    const query = state.searchQuery.trim().toLowerCase();

    const filtered = SONGS_DATA.filter((song) => {
      const matchesSearch = !query || song.title.toLowerCase().includes(query);
      if (!matchesSearch) return false;

      const done = isCompleted(song.id);
      if (state.filter === "completed") return done;
      if (state.filter === "pending") return !done;
      return true;
    });

    if (state.sortBy === "az") {
      return [...filtered].sort((a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" }));
    }

    if (state.sortBy === "za") {
      return [...filtered].sort((a, b) => b.title.localeCompare(a.title, "en", { sensitivity: "base" }));
    }

    return filtered;
  }

  function getSortedAllSongs() {
    if (state.sortBy === "az") {
      return [...SONGS_DATA].sort((a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" }));
    }
    if (state.sortBy === "za") {
      return [...SONGS_DATA].sort((a, b) => b.title.localeCompare(a.title, "en", { sensitivity: "base" }));
    }
    return SONGS_DATA;
  }

  function renderDashboard() {
    const total = SONGS_DATA.length;
    let completed = 0;

    for (const song of SONGS_DATA) {
      if (isCompleted(song.id)) {
        completed += 1;
      }
    }

    const pending = total - completed;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    els.totalSongsCount.textContent = String(total);
    els.completedSongsCount.textContent = String(completed);
    els.pendingSongsCount.textContent = String(pending);
    els.completionPercent.textContent = `${percentage}%`;
    els.progressSummaryText.textContent = `${completed} of ${total} songs completed`;
    els.progressFill.style.width = `${percentage}%`;
    els.progressTrack.setAttribute("aria-valuenow", String(percentage));
  }

  function createCheckSvg() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "14");
    svg.setAttribute("height", "14");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "3");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const polyline = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    polyline.setAttribute("points", "20 6 9 17 4 12");
    svg.appendChild(polyline);
    return svg;
  }

  function renderTable() {
    const visibleSongs = getFilteredAndSortedSongs();
    els.songTableBody.innerHTML = "";

    const totalCount = SONGS_DATA.length;
    if (visibleSongs.length === totalCount && !state.searchQuery.trim() && state.filter === "all") {
      els.resultsMeta.textContent = `Showing all ${totalCount} songs`;
    } else {
      els.resultsMeta.textContent = `Showing ${visibleSongs.length} of ${totalCount} songs`;
    }

    if (visibleSongs.length === 0) {
      els.emptyState.hidden = false;
      return;
    }

    els.emptyState.hidden = true;
    const fragment = document.createDocumentFragment();

    visibleSongs.forEach((song, index) => {
      const done = isCompleted(song.id);
      const tr = document.createElement("tr");
      if (done) {
        tr.classList.add("is-done");
      }

      // 1. S.No.
      const tdSno = document.createElement("td");
      tdSno.className = "col-sno";
      const snoSpan = document.createElement("span");
      snoSpan.className = "sno-text";
      snoSpan.textContent = String(index + 1).padStart(2, "0");
      tdSno.appendChild(snoSpan);

      // 2. Song Name
      const tdSong = document.createElement("td");
      const songWrap = document.createElement("div");
      songWrap.className = "song-cell-wrap";

      const songBtn = document.createElement("button");
      songBtn.type = "button";
      songBtn.className = "song-link-btn";
      songBtn.textContent = song.title;
      songBtn.addEventListener("click", () => openLyricsViewer(song.id));
      songWrap.appendChild(songBtn);

      if (song.needsCompletion) {
        const flagBadge = document.createElement("span");
        flagBadge.className = "needs-lyrics-tag";
        flagBadge.textContent = "Needs Lyrics";
        flagBadge.title = "Full lyrics pending from original ChatGPT export";
        songWrap.appendChild(flagBadge);
      }
      tdSong.appendChild(songWrap);

      // 3. Artist
      const tdArtist = document.createElement("td");
      const artistSpan = document.createElement("span");
      artistSpan.className = "artist-text";
      if (song.artist === "—" || song.artist.toLowerCase().includes("to be added")) {
        artistSpan.classList.add("is-placeholder");
      }
      artistSpan.textContent = song.artist;
      tdArtist.appendChild(artistSpan);

      // 4. Status (Done / Pending checkbox)
      const tdStatus = document.createElement("td");
      const label = document.createElement("label");
      label.className = "status-toggle";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "status-checkbox";
      checkbox.checked = done;
      checkbox.setAttribute("aria-label", `Mark ${song.title} as ${done ? "pending" : "completed"}`);
      checkbox.addEventListener("change", (event) => {
        setSongCompletion(song.id, event.target.checked);
      });

      const visual = document.createElement("span");
      visual.className = "checkbox-visual";
      visual.appendChild(createCheckSvg());

      const statusText = document.createElement("span");
      statusText.className = "status-label";
      statusText.textContent = done ? "Done" : "Pending";

      label.append(checkbox, visual, statusText);
      tdStatus.appendChild(label);

      // 5. Action
      const tdAction = document.createElement("td");
      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.className = "btn btn-secondary action-open-btn";
      actionBtn.textContent = "Read Lyrics";
      actionBtn.addEventListener("click", () => openLyricsViewer(song.id));
      tdAction.appendChild(actionBtn);

      tr.append(tdSno, tdSong, tdArtist, tdStatus, tdAction);
      fragment.appendChild(tr);
    });

    els.songTableBody.appendChild(fragment);
  }

  function renderAll() {
    renderDashboard();
    renderTable();
  }

  function getNavigationList(currentSongId) {
    const visible = getFilteredAndSortedSongs();
    if (visible.some((song) => song.id === currentSongId)) {
      return visible;
    }
    return getSortedAllSongs();
  }

  function renderViewerContent(songId) {
    const song = SONGS_DATA.find((item) => item.id === songId);
    if (!song) return;

    const done = isCompleted(song.id);
    const navList = getNavigationList(song.id);
    const navIndex = navList.findIndex((item) => item.id === song.id);
    const prevSong = navIndex > 0 ? navList[navIndex - 1] : null;
    const nextSong = navIndex >= 0 && navIndex < navList.length - 1 ? navList[navIndex + 1] : null;

    els.viewerSongIndex.textContent = `#${String(song.id).padStart(2, "0")}`;
    els.viewerSongTitle.textContent = song.title;
    els.viewerSongArtist.textContent = song.artist === "—" ? "Artist not specified in source" : song.artist;
    els.viewerLyricsText.textContent = song.lyrics;
    els.viewerNotice.hidden = !song.needsCompletion;

    els.viewerStatusBadge.textContent = done ? "Completed" : "Pending";
    els.viewerStatusBadge.classList.toggle("is-done", done);

    els.viewerToggleStatusBtn.classList.toggle("is-completed", done);
    els.viewerToggleStatusLabel.textContent = done ? "Completed \u2713 (Mark Pending)" : "Mark as Done";

    els.viewerCopyLabel.textContent = "Copy Lyrics";

    els.viewerPrevBtn.disabled = !prevSong;
    els.viewerPrevName.textContent = prevSong ? prevSong.title : "Start of list";
    els.viewerPrevBtn.dataset.targetId = prevSong ? String(prevSong.id) : "";

    els.viewerNextBtn.disabled = !nextSong;
    els.viewerNextName.textContent = nextSong ? nextSong.title : "End of list";
    els.viewerNextBtn.dataset.targetId = nextSong ? String(nextSong.id) : "";

    els.viewerBodyScroll.scrollTop = 0;
  }

  function setPerformanceMode(enabled) {
    state.isPerformanceMode = Boolean(enabled);
    els.lyricsModal.classList.toggle("is-performance", state.isPerformanceMode);
    document.body.classList.toggle("performance-mode", state.isPerformanceMode);
    els.viewerPerformanceBtn.classList.toggle("is-active", state.isPerformanceMode);
    els.viewerPerformanceBtn.setAttribute("aria-pressed", String(state.isPerformanceMode));
    els.viewerPerformanceLabel.textContent = state.isPerformanceMode
      ? "Exit Performance Mode"
      : "Performance Mode";
  }

  function openLyricsViewer(songId) {
    state.lastFocusedElement = document.activeElement;
    state.activeSongId = songId;
    renderViewerContent(songId);
    els.lyricsModal.hidden = false;
    document.body.classList.add("modal-open");
    els.viewerBackBtn.focus();
  }

  function closeLyricsViewer() {
    if (els.lyricsModal.hidden) return;
    setPerformanceMode(false);
    els.lyricsModal.hidden = true;
    state.activeSongId = null;
    document.body.classList.remove("modal-open");

    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
    }
  }

  function openResetModal() {
    state.lastFocusedElement = document.activeElement;
    els.confirmResetModal.hidden = false;
    document.body.classList.add("modal-open");
    els.cancelResetBtn.focus();
  }

  function closeResetModal() {
    if (els.confirmResetModal.hidden) return;
    els.confirmResetModal.hidden = true;
    if (els.lyricsModal.hidden) {
      document.body.classList.remove("modal-open");
    }
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
    }
  }

  function resetAllProgress() {
    for (const song of SONGS_DATA) {
      state.progressMap[song.id] = false;
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
    closeResetModal();
    renderAll();
    if (state.activeSongId !== null) {
      renderViewerContent(state.activeSongId);
    }
    showToast("All song progress has been reset.");
  }

  async function copyActiveLyrics() {
    const song = SONGS_DATA.find((item) => item.id === state.activeSongId);
    if (!song) return;

    const header = song.artist && song.artist !== "—" ? `${song.title}\n${song.artist}` : song.title;
    const textToCopy = `${header}\n\n${song.lyrics}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        fallbackCopy(textToCopy);
      }
      els.viewerCopyLabel.textContent = "Copied!";
      showToast(`Copied "${song.title}" lyrics`);
      window.setTimeout(() => {
        if (state.activeSongId === song.id) {
          els.viewerCopyLabel.textContent = "Copy Lyrics";
        }
      }, 1800);
    } catch {
      fallbackCopy(textToCopy);
    }
  }

  function fallbackCopy(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      els.viewerCopyLabel.textContent = "Copied!";
      showToast("Lyrics copied to clipboard");
    } catch {
      showToast("Copy failed. Please select and copy manually.");
    } finally {
      document.body.removeChild(area);
    }
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    if (state.toastTimer) {
      window.clearTimeout(state.toastTimer);
    }
    state.toastTimer = window.setTimeout(() => {
      els.toast.hidden = true;
    }, 2400);
  }

  function bindEvents() {
    els.searchInput.addEventListener("input", (event) => {
      state.searchQuery = event.target.value;
      els.clearSearchBtn.hidden = state.searchQuery.length === 0;
      renderTable();
    });

    els.clearSearchBtn.addEventListener("click", () => {
      state.searchQuery = "";
      els.searchInput.value = "";
      els.clearSearchBtn.hidden = true;
      els.searchInput.focus();
      renderTable();
    });

    els.filterPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        state.filter = pill.dataset.filter || "all";
        els.filterPills.forEach((btn) => {
          const active = btn === pill;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-selected", String(active));
        });
        renderTable();
      });
    });

    els.sortSelect.addEventListener("change", (event) => {
      state.sortBy = event.target.value;
      renderTable();
    });

    els.resetFiltersBtn.addEventListener("click", () => {
      state.searchQuery = "";
      state.filter = "all";
      state.sortBy = "default";
      els.searchInput.value = "";
      els.clearSearchBtn.hidden = true;
      els.sortSelect.value = "default";
      els.filterPills.forEach((btn) => {
        const active = btn.dataset.filter === "all";
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
      renderTable();
    });

    els.viewerBackBtn.addEventListener("click", closeLyricsViewer);
    els.viewerPerformanceBtn.addEventListener("click", () => {
      setPerformanceMode(!state.isPerformanceMode);
      els.viewerBodyScroll.focus?.();
    });
    els.viewerCopyBtn.addEventListener("click", copyActiveLyrics);

    els.viewerToggleStatusBtn.addEventListener("click", () => {
      if (state.activeSongId === null) return;
      const nextStatus = !isCompleted(state.activeSongId);
      setSongCompletion(state.activeSongId, nextStatus);
      showToast(nextStatus ? "Marked as Completed" : "Marked as Pending");
    });

    els.viewerPrevBtn.addEventListener("click", () => {
      const targetId = Number(els.viewerPrevBtn.dataset.targetId);
      if (targetId) {
        state.activeSongId = targetId;
        renderViewerContent(targetId);
      }
    });

    els.viewerNextBtn.addEventListener("click", () => {
      const targetId = Number(els.viewerNextBtn.dataset.targetId);
      if (targetId) {
        state.activeSongId = targetId;
        renderViewerContent(targetId);
      }
    });

    els.lyricsModal.addEventListener("click", (event) => {
      if (event.target === els.lyricsModal) {
        closeLyricsViewer();
      }
    });

    els.resetProgressBtn.addEventListener("click", openResetModal);
    els.cancelResetBtn.addEventListener("click", closeResetModal);
    els.confirmResetBtn.addEventListener("click", resetAllProgress);

    els.confirmResetModal.addEventListener("click", (event) => {
      if (event.target === els.confirmResetModal) {
        closeResetModal();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (!els.confirmResetModal.hidden && event.key === "Escape") {
        closeResetModal();
        return;
      }

      if (!els.lyricsModal.hidden) {
        if (event.key === "Escape") {
          if (state.isPerformanceMode) {
            setPerformanceMode(false);
          } else {
            closeLyricsViewer();
          }
        } else if (event.key === "ArrowLeft" && !els.viewerPrevBtn.disabled) {
          els.viewerPrevBtn.click();
        } else if (event.key === "ArrowRight" && !els.viewerNextBtn.disabled) {
          els.viewerNextBtn.click();
        }
      }
    });
  }

  function init() {
    state.progressMap = loadProgress();
    bindEvents();
    renderAll();
  }

  init();
})();
