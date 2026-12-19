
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

  function getImageUrl(url) {
    if (!url) return "";

    const match = url.match(/\/file\/d\/([^/]+)/);

    if (match) {
      return `https://drive.google.com/uc?export=view&id=${match[1]}`;
    }

    return url;
  }

  function getVideoUrl(url) {
    if (!url) return "";

    const match = url.match(/\/file\/d\/([^/]+)/);

    if (match) {
      return `https://drive.google.com/file/d/${match[1]}/preview`;
    }

    return url;
  }

  let works = [];
  let selectedWorkId = null;

  function getCategory() {
    const slug = location.hash.startsWith("#portfolio/")
      ? location.hash.slice(11)
      : "";

    return categories.find(c => norm(c) === norm(slug));
  }

  function getAlbumContainer() {
    let album = section.querySelector("#portfolioAlbum");

    if (!album) {
      album = document.createElement("div");
      album.id = "portfolioAlbum";
      grid.after(album);
    }

    return album;
  }

  function render() {
    const category = getCategory();
    const album = section.querySelector("#portfolioAlbum");
    const heading = section.querySelector(".section-head h2");
    const subtitle = section.querySelector(".section-head .muted");

    if (!category) {
      selectedWorkId = null;
      album?.remove();

      if (heading) heading.innerHTML = 'Portfolio <em>kami.</em>';

      if (subtitle) {
        subtitle.textContent =
          "Pilih kategori untuk melihat kumpulan karya ARF Studio.";
      }

      grid.innerHTML = categories.map((cat, i) => {
        const categoryWorks = works.filter(w =>
          norm(w.category) === norm(cat)
        );

        const count = categoryWorks.length;
        const cover = categoryWorks.find(w => w.image_url);
        const image = cover ? getImageUrl(cover.image_url) : "";

        return `
          <a class="work-card portfolio-category"
             href="#portfolio/${norm(cat)}"
             style="position:relative;overflow:hidden;padding:0;border-radius:14px;text-decoration:none;">

            <div style="position:relative;width:100%;height:230px;overflow:hidden;background:#242424;">
              ${image ? `
                <img src="${esc(image)}"
                     alt="${esc(cat)}"
                     loading="lazy"
                     style="width:100%;height:100%;object-fit:cover;display:block;">
              ` : `
                <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#aaa;">
                  ARF STUDIO
                </div>
              `}

              <div style="position:absolute;inset:0;background:linear-gradient(transparent,rgba(0,0,0,.8));"></div>

              <div style="position:absolute;left:18px;bottom:18px;color:white;">
                <span style="font-size:12px;letter-spacing:3px;">0${i + 1}</span>
                <h3 style="margin:6px 0;color:white;">${esc(cat)}</h3>
                <p style="margin:0;color:#eee;font-size:12px;">
                  ${count} karya · Explore ↗
                </p>
              </div>
            </div>
          </a>
        `;
      }).join("");

      section.querySelector(".admin-hint")?.remove();

    } else {
      const items = works.filter(w =>
        norm(w.category) === norm(category)
      );

      if (heading) {
        heading.innerHTML = `
          <a href="#works" class="portfolio-back">← Portfolio</a>
          <br>${esc(category)} <em>Stories.</em>
        `;
      }

      if (subtitle) {
        subtitle.textContent = "Kumpulan karya " + category + " ARF Studio.";
      }

      if (selectedWorkId !== null) {
        grid.innerHTML = "";

        if (norm(category) === "wedding") {
          showWeddingVideo(selectedWorkId);
        } else {
          showAlbum(selectedWorkId);
        }

      } else {
        album?.remove();

        grid.innerHTML = items.length ? items.map(w => `
          <article class="work-card">

            ${norm(category) === "undangandigital"
              ? (w.invitation_url
                ? `
                  <a class="portfolio-open"
                     href="${esc(w.invitation_url)}"
                     target="_blank"
                     rel="noopener noreferrer"
                     style="display:block;">
                    ${w.image_url
                      ? `<img src="${esc(getImageUrl(w.image_url))}"
                              alt="${esc(w.title)}"
                              loading="lazy">`
                      : `<div class="portfolio-category-art">ARF STUDIO</div>`}
                  </a>
                `
                : `
                  <div class="portfolio-open">
                    ${w.image_url
                      ? `<img src="${esc(getImageUrl(w.image_url))}"
                              alt="${esc(w.title)}"
                              loading="lazy">`
                      : `<div class="portfolio-category-art">ARF STUDIO</div>`}
                  </div>
                `)
              : `
                <button class="portfolio-open"
                        data-id="${esc(w.id)}"
                        style="cursor:pointer;width:100%;border:0;background:none;padding:0;">
                  ${w.image_url
                    ? `<img src="${esc(getImageUrl(w.image_url))}"
                            alt="${esc(w.title)}"
                            loading="lazy">`
                    : `<div class="portfolio-category-art">ARF STUDIO</div>`}
                </button>
              `
            }

            <h3>${esc(w.title)}</h3>
            <p>${esc(w.description || category)}</p>

            ${norm(category) === "undangandigital"
              ? (w.invitation_url
                ? `
                  <a class="btn outline"
                     href="${esc(w.invitation_url)}"
                     target="_blank"
                     rel="noopener noreferrer">
                    Lihat Undangan ↗
                  </a>
                `
                : `<p class="muted">Link undangan belum tersedia.</p>`)
              : `
                <button class="btn outline" data-album="${esc(w.id)}">
                  ${norm(category) === "wedding"
                    ? "Tonton Wedding Film ↗"
                    : "Lihat Album Foto ↗"}
                </button>
              `
            }

          </article>
        `).join("") :
          '<p class="muted">Belum ada karya dalam kategori ini.</p>';

        grid.querySelectorAll("[data-id], [data-album]").forEach(btn => {
          btn.addEventListener("click", () => {
            openAlbum(btn.dataset.id || btn.dataset.album);
          });
        });
      }
    }

    if (category) {
      requestAnimationFrame(() => {
        section.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      });
    }
  }

  function openAlbum(id) {
    selectedWorkId = String(id);
    render();
  }

  function showWeddingVideo(id) {
    const work = works.find(item => String(item.id) === String(id));
    if (!work) return;

    const container = getAlbumContainer();
    const videoUrl = getVideoUrl(work.video_url);

    container.innerHTML = `
      <div style="margin:20px 0;">
        <button class="btn outline" id="backWedding">
          ← Kembali ke karya Wedding
        </button>

        <h2 style="margin-top:20px;">${esc(work.title)}</h2>
        <p class="muted">Wedding Film · ARF Studio</p>

        ${videoUrl ? `
          <div style="position:relative;width:100%;aspect-ratio:16/9;background:#111;border-radius:12px;overflow:hidden;">
            <iframe
              src="${esc(videoUrl)}"
              style="width:100%;height:100%;border:0;"
              allow="autoplay; fullscreen"
              allowfullscreen>
            </iframe>
          </div>
        ` : `
          <p class="muted">Link video belum tersedia.</p>
        `}
      </div>
    `;

    container.querySelector("#backWedding").onclick = () => {
      selectedWorkId = null;
      render();
    };

    container.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  async function showAlbum(id) {
    const work = works.find(item => String(item.id) === String(id));
    if (!work) return;

    const album = getAlbumContainer();

    album.innerHTML = `
      <div style="margin:20px 0;">
        <button class="btn outline" id="backToWorks">
          ← Kembali ke daftar karya
        </button>

        <h2 style="margin-top:20px;">${esc(work.title)}</h2>
        <p class="muted">Album foto · ${esc(work.category || "")}</p>
      </div>

      <div id="albumPhotoGrid"
           style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">
        <p class="muted">Memuat foto album...</p>
      </div>
    `;

    album.querySelector("#backToWorks").onclick = () => {
      selectedWorkId = null;
      render();
    };

    album.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    const { data, error } = await db
      .from("portfolio_photos")
      .select("*")
      .eq("portfolio_id", Number(id))
      .order("created_at", { ascending: true });

    const photoGrid = album.querySelector("#albumPhotoGrid");

    if (!photoGrid) return;

    if (error) {
      photoGrid.innerHTML =
        '<p class="muted">Album gagal dimuat. Silakan coba lagi.</p>';
      console.error("Album error:", error);
      return;
    }

    if (!data || data.length === 0) {
      photoGrid.innerHTML =
        '<p class="muted">Album ini belum memiliki foto.</p>';
      return;
    }

    photoGrid.innerHTML = data.map((photo, index) => `
      <button type="button"
              data-photo-index="${index}"
              style="border:0;padding:0;background:none;cursor:pointer;overflow:hidden;border-radius:10px;">
        <img src="${esc(photo.image_url)}"
             alt="${esc(work.title)} - Foto ${index + 1}"
             loading="lazy"
             style="width:100%;aspect-ratio:1/1;object-fit:cover;display:block;">
      </button>
    `).join("");

    photoGrid.querySelectorAll("[data-photo-index]").forEach(btn => {
      btn.addEventListener("click", () => {
        showLightbox(data, Number(btn.dataset.photoIndex));
      });
    });
  }

  function showLightbox(photos, index) {
    let lightbox = document.getElementById("portfolioLightbox");

    if (!lightbox) {
      lightbox = document.createElement("div");
      lightbox.id = "portfolioLightbox";

      lightbox.style.cssText = `
        position:fixed;
        inset:0;
        z-index:99999;
        background:rgba(0,0,0,.94);
        display:flex;
        align-items:center;
        justify-content:center;
        padding:15px;
      `;

      document.body.appendChild(lightbox);
    }

    const photo = photos[index];

    lightbox.innerHTML = `
      <button id="closeLightbox"
        style="position:absolute;top:15px;right:18px;color:white;background:none;border:0;font-size:32px;cursor:pointer;">
        ×
      </button>

      <button id="prevPhoto"
        style="position:absolute;left:10px;color:white;background:none;border:0;font-size:32px;cursor:pointer;">
        ‹
      </button>

      <img src="${esc(photo.image_url)}"
        style="max-width:90%;max-height:85vh;object-fit:contain;">

      <button id="nextPhoto"
        style="position:absolute;right:10px;color:white;background:none;border:0;font-size:32px;cursor:pointer;">
        ›
      </button>

      <span style="position:absolute;bottom:15px;color:white;">
        ${index + 1} / ${photos.length}
      </span>
    `;

    lightbox.querySelector("#closeLightbox").onclick = () => {
      lightbox.remove();
    };

    lightbox.querySelector("#prevPhoto").onclick = () => {
      showLightbox(photos, (index - 1 + photos.length) % photos.length);
    };

    lightbox.querySelector("#nextPhoto").onclick = () => {
      showLightbox(photos, (index + 1) % photos.length);
    };

    lightbox.onclick = event => {
      if (event.target === lightbox) lightbox.remove();
    };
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
    selectedWorkId = null;
    section.querySelector("#portfolioAlbum")?.remove();
    document.getElementById("portfolioLightbox")?.remove();
    render();
  });

  loadWorks();
})();
