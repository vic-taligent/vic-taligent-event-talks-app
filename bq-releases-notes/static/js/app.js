(() => {
  "use strict";

  const API = "/api/releases";
  const cardList = document.getElementById("card-list");
  const refreshBtn = document.getElementById("refresh-btn");
  const spinner = document.getElementById("refresh-spinner");
  const countLabel = document.getElementById("entry-count");

  let entries = [];
  let selectedIdx = null;

  /* ── Fetch releases ───────────────────────────────── */
  async function fetchReleases() {
    setLoading(true);
    try {
      const res = await fetch(API);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      entries = data.entries;
      selectedIdx = null;
      render();
    } catch (err) {
      cardList.innerHTML = `<div class="state-msg state-msg--error">
        <p>⚠️ Failed to load release notes.</p>
        <p style="margin-top:6px;font-size:.85rem;">${escapeHtml(err.message)}</p>
      </div>`;
      countLabel.textContent = "";
    } finally {
      setLoading(false);
    }
  }

  /* ── Render cards ─────────────────────────────────── */
  function render() {
    if (!entries.length) {
      cardList.innerHTML = `<div class="state-msg">No release notes found.</div>`;
      countLabel.textContent = "";
      return;
    }

    countLabel.textContent = `${entries.length} release${entries.length === 1 ? "" : "s"}`;

    cardList.innerHTML = entries
      .map((e, i) => {
        const dateStr = formatDate(e.updated);
        const selected = i === selectedIdx ? " card--selected" : "";
        return `
      <article class="card${selected}" data-index="${i}" style="animation-delay:${i * 0.04}s">
        <div class="card__header">
          <h2 class="card__title">${escapeHtml(e.title)}</h2>
          <time class="card__date" datetime="${e.updated}">${dateStr}</time>
        </div>
        <div class="card__body">${e.content_html}</div>
        <div class="card__footer">
          <a class="card__link" href="${e.link}" target="_blank" rel="noopener">
            View full notes ↗
          </a>
          <button class="btn btn--tweet" data-index="${i}" title="Share on X (Twitter)">
            <svg viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            Tweet
          </button>
        </div>
      </article>`;
      })
      .join("");

    attachCardListeners();
  }

  /* ── Card interactions ────────────────────────────── */
  function attachCardListeners() {
    // Select/deselect on card body click
    document.querySelectorAll(".card").forEach((card) => {
      card.addEventListener("click", (e) => {
        // Ignore if they clicked a link or the tweet button
        if (e.target.closest("a") || e.target.closest(".btn--tweet")) return;
        const idx = Number(card.dataset.index);
        selectedIdx = selectedIdx === idx ? null : idx;
        render();
      });
    });

    // Tweet buttons
    document.querySelectorAll(".btn--tweet").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.index);
        tweetEntry(entries[idx]);
      });
    });
  }

  /* ── Compose tweet ────────────────────────────────── */
  function tweetEntry(entry) {
    const maxLen = 240;
    let text = `📢 BigQuery Update — ${entry.title}\n\n${entry.summary}`;
    if (text.length > maxLen) text = text.slice(0, maxLen - 1) + "…";
    const url = entry.link;
    const tweetUrl =
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    window.open(tweetUrl, "_blank", "noopener,width=600,height=420");
  }

  /* ── Helpers ──────────────────────────────────────── */
  function setLoading(on) {
    spinner.classList.toggle("spinner--active", on);
    refreshBtn.disabled = on;
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return iso;
    }
  }

  function escapeHtml(str) {
    const d = document.createElement("div");
    d.textContent = str;
    return d.innerHTML;
  }

  /* ── Init ──────────────────────────────────────────── */
  refreshBtn.addEventListener("click", fetchReleases);
  fetchReleases();
})();
