
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./supabase-config.js";

(() => {
  const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const section = document.querySelector("#works");
  const grid = section?.querySelector(".work-grid");

  if (!section || !grid) return;

  const categories = [
    "Wedding",
    "Prewedding",
    "Engagement",
    "Event",
    "Undangan Digital"
  ];

  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);

  const norm = value => String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  let works = [];

  function render() {
    const slug = location.hash.startsWith("#portfolio/")
      ? location.hash.slice(11)
      : "";

    const category = categories.find(c =>
      norm(c) === norm(slug)
    );

if (location.hash.startsWith("#portfolio/")) {
  section.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

    if (!category) {
      section.querySelector(".section-head h2").innerHTML =
        'Portfolio <em>kami.</em>';

      section.querySelector(".section-head .muted").textContent =
        "Pilih kategori untuk melihat kumpulan karya ARF Studio.";

      grid.innerHTML = categories.map((cat, i) => {
        const count = works.filter(w =>
          norm(w.category) === norm(cat)
        ).length;

        return `
          <a class="work-card portfolio-category"
             href="#portfolio/${norm(cat)}">
            <div class="portfolio-category-art">
              <span>0${i + 1}</span>
              <b>${esc(cat)}</b>
            </div>
            <h3>${esc(cat)}</h3>
            <p>${count} karya · Lihat galeri ↗</p>
          </a>`;
      }).join("");

      section.querySelector(".admin-hint")?.remove();
      return;
    }

    const items = works.filter(w =>
      norm(w.category) === norm(category)
    );

    section.querySelector(".section-head h2").innerHTML =
      `<a href="#works" class="portfolio-back">← Portfolio</a>
       <br>${esc(category)} <em>Stories.</em>`;

    section.querySelector(".section-head .muted").textContent =
      "Kumpulan karya " + category + " ARF Studio.";

    grid.innerHTML = items.length ? items.map(w => `
      <article class="work-card">
        <button class="portfolio-open" data-id="${esc(w.id)}">
          ${w.image_url
            ? `<img src="${esc(w.image_url)}" alt="${esc(w.title)}">`
            : `<div class="portfolio-category-art">ARF STUDIO</div>`}
        </button>
        <h3>${esc(w.title)}</h3>
        <p>${esc(w.description || category)}</p>
      </article>
    `).join("") :
      '<p class="muted">Belum ada karya dalam kategori ini.</p>';

    grid.querySelectorAll("[data-id]").forEach(btn => {
      btn.addEventListener("click", () => showVideo(btn.dataset.id));
    });
section.scrollIntoView({
  behavior: "smooth",
  block: "start"
});
  }

  function showVideo(id) {
    const w = works.find(item => String(item.id) === String(id));
    if (!w) return;

    let url = String(w.video_url || "").trim();
    const match = url.match(/(?:\/file\/d\/|id=)([a-zA-Z0-9_-]+)/);

    if (match) {
      url = "https://drive.google.com/file/d/" +
        match[1] + "/preview";
    }

    let player = section.querySelector("#portfolioPlayer");

    if (!player) {
      player = document.createElement("div");
      player.id = "portfolioPlayer";
      player.className = "portfolio-player";
      grid.after(player);
    }

    player.innerHTML = `
      <button class="btn outline" id="closePortfolio">
        Tutup video ✕
      </button>
      <h3>${esc(w.title)}</h3>
      ${url ? `
        <div class="portfolio-video">
          <iframe src="${esc(url)}" allowfullscreen></iframe>
        </div>
      ` : '<p>Video belum tersedia.</p>'}
      <p>${esc(w.description || "")}</p>`;

    document.getElementById("closePortfolio").onclick = () => {
      player.remove();
    };

    player.scrollIntoView({ behavior: "smooth" });
  }

  async function loadWorks() {
    grid.innerHTML = '<p class="muted">Memuat portfolio...</p>';

    const { data, error } = await db
      .from("portfolio")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      grid.innerHTML =
        '<p class="muted">Portfolio gagal dimuat. Periksa koneksi database.</p>';
      console.error("Portfolio error:", error);
      return;
    }

    works = data || [];
    render();
  }

  window.addEventListener("hashchange", () => {
    section.querySelector("#portfolioPlayer")?.remove();
    render();
  });

  loadWorks();
})();
