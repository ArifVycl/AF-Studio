
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./supabase-config.js";

const BUCKET = "portofolio-thumbnail";
const ALBUM_BUCKET = "portfolio-albums";

const configured =
  SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("ISI_") &&
  !SUPABASE_ANON_KEY.includes("ISI_");

const notice = document.getElementById("setupNotice");
const login = document.getElementById("loginForm");
const dashboard = document.getElementById("dashboard");
const msg = document.getElementById("adminMessage");
const workForm = document.getElementById("workForm");
const workList = document.getElementById("workList");
const saveButton = workForm.querySelector("button");

const albumSelect = document.getElementById("albumWorkSelect");
const albumFiles = document.getElementById("albumFiles");
const uploadAlbumBtn = document.getElementById("uploadAlbumBtn");
const albumMessage = document.getElementById("albumMessage");
const albumPhotoList = document.getElementById("albumPhotoList");

let db = null;
let editingId = null;
let works = [];

if (configured) {
  db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  notice.hidden = true;
} else {
  login.querySelector("button").disabled = true;
  msg.textContent = "Konfigurasi Supabase belum diisi.";
}

function isAdmin(user) {
  return user?.app_metadata?.role === "admin";
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

async function enterDashboard(user) {
  if (!isAdmin(user)) {
    await db.auth.signOut();
    login.hidden = false;
    dashboard.hidden = true;
    msg.textContent = "Akses ditolak. Akun bukan admin.";
    return;
  }

  login.hidden = true;
  dashboard.hidden = false;
  msg.textContent = "Login admin berhasil.";
  await loadWorks();
}

login.addEventListener("submit", async e => {
  e.preventDefault();
  if (!db) return;

  const f = new FormData(login);
  msg.textContent = "Memeriksa akun...";

  const { data, error } = await db.auth.signInWithPassword({
    email: f.get("email"),
    password: f.get("password")
  });

  if (error) {
    msg.textContent = error.message;
    return;
  }

  await enterDashboard(data.user);
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  if (db) await db.auth.signOut();
  resetEditor();
  login.hidden = false;
  dashboard.hidden = true;
  msg.textContent = "Anda sudah keluar.";
});

async function loadWorks() {
  const { data, error } = await db
    .from("portfolio")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    msg.textContent = "Gagal memuat karya: " + error.message;
    return;
  }

  works = data || [];

  workList.innerHTML = works.map(w => `
    <div class="work-row">
      <b>${esc(w.title)}</b> — ${esc(w.category || "")}
      ${w.image_url
        ? `<br><img src="${esc(w.image_url)}" alt=""
            style="width:90px;height:65px;object-fit:cover;margin-top:8px">`
        : ""}
      <button class="btn outline" type="button" data-edit="${esc(w.id)}">Edit</button>
      <button class="btn outline" type="button" data-delete="${esc(w.id)}">Hapus</button>
    </div>
  `).join("") || '<p class="muted">Belum ada karya portfolio.</p>';

  const previousSelection = albumSelect.value;

  albumSelect.innerHTML =
    '<option value="">Pilih karya terlebih dahulu</option>' +
    works.map(w => `
      <option value="${esc(w.id)}">${esc(w.title)} — ${esc(w.category || "")}</option>
    `).join("");

  if (works.some(w => String(w.id) === previousSelection)) {
    albumSelect.value = previousSelection;
  }

  workList.querySelectorAll("[data-edit]").forEach(button => {
    button.addEventListener("click", () => {
      const work = works.find(item =>
        String(item.id) === button.dataset.edit
      );

      if (!work) return;

      ["title", "category", "video_url", "invitation_url", "image_url", "description"]
        .forEach(field => {
          if (workForm.elements[field]) {
            workForm.elements[field].value = work[field] || "";
          }
        });

      editingId = work.id;
      saveButton.textContent = "Perbarui karya";

      msg.textContent = "Sedang mengedit: " + work.title;
      workForm.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });

  workList.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", async () => {
      if (!confirm("Hapus karya ini? Album fotonya juga akan dihapus dari database.")) return;

      const { error } = await db
        .from("portfolio")
        .delete()
        .eq("id", button.dataset.delete);

      if (error) {
        msg.textContent = "Gagal menghapus: " + error.message;
        return;
      }

      if (String(editingId) === button.dataset.delete) {
        resetEditor();
      }

      msg.textContent = "Karya berhasil dihapus.";
      await loadWorks();
      await loadAlbumPhotos();
    });
  });

  await loadAlbumPhotos();
}

async function uploadThumbnail(file) {
  if (!file.type.startsWith("image/")) {
    throw new Error("File harus berupa gambar.");
  }

  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Ukuran thumbnail maksimal 8 MB.");
  }

  const extension = file.name.split(".").pop()
    .replace(/[^a-zA-Z0-9]/g, "") || "jpg";

  const path = `${Date.now()}-${crypto.randomUUID()}.${extension}`;

  const { error } = await db.storage
    .from(BUCKET)
    .upload(path, file, {
      contentType: file.type,
      upsert: false
    });

  if (error) throw error;

  return db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

workForm.addEventListener("submit", async e => {
  e.preventDefault();
  if (!db) return;

  saveButton.disabled = true;
  msg.textContent = "Sedang menyimpan karya...";

  try {
    const f = new FormData(workForm);

    const row = {
      title: String(f.get("title") || "").trim(),
      category: String(f.get("category") || "").trim(),
      video_url: String(f.get("video_url") || "").trim(),
invitation_url: String(f.get("invitation_url") || "").trim(),
      image_url: String(f.get("image_url") || "").trim(),
      description: String(f.get("description") || "").trim()
    };

    const file = workForm.elements.thumbnail_file.files?.[0];

    if (file) {
      msg.textContent = "Mengunggah thumbnail...";
      row.image_url = await uploadThumbnail(file);
    }

    const result = editingId === null
      ? await db.from("portfolio").insert(row)
      : await db.from("portfolio").update(row).eq("id", editingId);

    if (result.error) throw result.error;

    msg.textContent = editingId === null
      ? "Karya berhasil ditambahkan."
      : "Perubahan karya berhasil disimpan.";

    resetEditor();
    await loadWorks();

  } catch (error) {
    msg.textContent = "Gagal menyimpan: " + error.message;
  } finally {
    saveButton.disabled = false;
  }
});

function resetEditor() {
  workForm.reset();
  editingId = null;
  saveButton.textContent = "Simpan karya";
}

// ===============================
// KELOLA ALBUM FOTO
// ===============================

async function uploadAlbumPhoto(file, workId) {
  if (!file.type.startsWith("image/")) {
    throw new Error(file.name + " bukan file gambar.");
  }

  if (file.size > 8 * 1024 * 1024) {
    throw new Error(file.name + " melebihi batas 8 MB.");
  }

  const extension = file.name.split(".").pop()
    .replace(/[^a-zA-Z0-9]/g, "") || "jpg";

  const path = `${workId}/${Date.now()}-${crypto.randomUUID()}.${extension}`;

  const { error: uploadError } = await db.storage
    .from(ALBUM_BUCKET)
    .upload(path, file, {
      contentType: file.type,
      upsert: false
    });

  if (uploadError) throw uploadError;

  const imageUrl = db.storage
    .from(ALBUM_BUCKET)
    .getPublicUrl(path).data.publicUrl;

  const { error: insertError } = await db
    .from("portfolio_photos")
    .insert({
      portfolio_id: Number(workId),
      image_url: imageUrl,
      storage_path: path
    });

  if (insertError) throw insertError;
}

uploadAlbumBtn.addEventListener("click", async () => {
  const workId = albumSelect.value;
  const files = Array.from(albumFiles.files || []);

  if (!workId) {
    albumMessage.textContent = "Pilih karya terlebih dahulu.";
    return;
  }

  if (!files.length) {
    albumMessage.textContent = "Pilih foto dari galeri HP.";
    return;
  }

  uploadAlbumBtn.disabled = true;
  let success = 0;
  const errors = [];

  try {
    for (let i = 0; i < files.length; i++) {
      albumMessage.textContent =
        `Mengunggah foto ${i + 1} dari ${files.length}...`;

      try {
        await uploadAlbumPhoto(files[i], workId);
        success++;
      } catch (error) {
        errors.push(files[i].name + ": " + error.message);
      }
    }

    albumFiles.value = "";
    await loadAlbumPhotos();

    albumMessage.textContent =
      `${success} foto berhasil diunggah.` +
      (errors.length ? ` ${errors.length} foto gagal: ${errors.join(" | ")}` : "");

  } finally {
    uploadAlbumBtn.disabled = false;
  }
});

albumSelect.addEventListener("change", loadAlbumPhotos);

async function loadAlbumPhotos() {
  const workId = albumSelect.value;

  if (!workId) {
    albumPhotoList.innerHTML =
      '<p class="muted">Pilih karya untuk melihat album fotonya.</p>';
    return;
  }

  albumPhotoList.innerHTML =
    '<p class="muted">Memuat foto album...</p>';

  const { data, error } = await db
    .from("portfolio_photos")
    .select("*")
    .eq("portfolio_id", Number(workId))
    .order("created_at", { ascending: false });

  if (error) {
    albumPhotoList.innerHTML =
      '<p class="muted">Gagal memuat album: ' + esc(error.message) + '</p>';
    return;
  }

  if (!data.length) {
    albumPhotoList.innerHTML =
      '<p class="muted">Belum ada foto dalam album ini.</p>';
    return;
  }

  albumPhotoList.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:12px">
      ${data.map(photo => `
        <div>
          <img
            src="${esc(photo.image_url)}"
            alt="Foto album"
            style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px"
          >
          <button
            class="btn outline"
            type="button"
            data-photo-delete="${esc(photo.id)}"
            style="width:100%;margin-top:5px"
          >Hapus</button>
        </div>
      `).join("")}
    </div>
  `;

  albumPhotoList.querySelectorAll("[data-photo-delete]")
    .forEach(button => {
      button.addEventListener("click", async () => {
        if (!confirm("Hapus foto ini dari album?")) return;

        const photo = data.find(p =>
          String(p.id) === button.dataset.photoDelete
        );

        if (!photo) return;

        button.disabled = true;

        if (photo.storage_path) {
          const { error: storageError } = await db.storage
            .from(ALBUM_BUCKET)
            .remove([photo.storage_path]);

          if (storageError) {
            albumMessage.textContent =
              "Gagal menghapus file: " + storageError.message;
            button.disabled = false;
            return;
          }
        }

        const { error } = await db
          .from("portfolio_photos")
          .delete()
          .eq("id", photo.id);

        if (error) {
          albumMessage.textContent =
            "Gagal menghapus data foto: " + error.message;
          button.disabled = false;
          return;
        }

        albumMessage.textContent = "Foto berhasil dihapus.";
        await loadAlbumPhotos();
      });
    });
}

// ===============================
// PERIKSA SESI LOGIN
// ===============================

if (configured) {
  const { data: { session } } = await db.auth.getSession();

  if (session) {
    const { data: { user }, error } = await db.auth.getUser();

    if (!error && user) {
      await enterDashboard(user);
    } else {
      await db.auth.signOut();
    }
  }
}
