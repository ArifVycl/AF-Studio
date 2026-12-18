
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./supabase-config.js";

const BUCKET = "portofolio-thumbnail";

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
const saveButton = workForm.querySelector('button[type="submit"]');

let db = null;
let editingId = null;

let fileInput = workForm.elements.thumbnail_file;

if (!fileInput) {
  const label = document.createElement("label");
  label.textContent = "Upload thumbnail dari galeri HP";

  fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.name = "thumbnail_file";
  fileInput.accept = "image/*";
  label.appendChild(fileInput);

  const urlField = workForm.elements.image_url;
  if (urlField) {
    urlField.closest("label").before(label);
  } else {
    workForm.insertBefore(label, saveButton);
  }
}

const cancelButton = document.createElement("button");
cancelButton.type = "button";
cancelButton.className = "btn outline";
cancelButton.textContent = "Batal Edit";
cancelButton.hidden = true;
saveButton.insertAdjacentElement("afterend", cancelButton);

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

login.addEventListener("submit", async (e) => {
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

cancelButton.addEventListener("click", resetEditor);

async function loadWorks() {
  const { data, error } = await db
    .from("portfolio")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    msg.textContent = "Gagal memuat karya: " + error.message;
    return;
  }

  workList.innerHTML = data.map(w => `
    <div class="work-row">
      <b>${esc(w.title)}</b> — ${esc(w.category || "")}
      ${w.image_url ? `<br><img src="${esc(w.image_url)}" alt="" style="width:90px;height:65px;object-fit:cover;margin-top:8px">` : ""}
      <button class="btn outline" type="button" data-edit="${esc(w.id)}">Edit</button>
      <button class="btn outline" type="button" data-delete="${esc(w.id)}">Hapus</button>
    </div>
  `).join("") || '<p class="muted">Belum ada karya portfolio.</p>';

  workList.querySelectorAll("[data-edit]").forEach(button => {
    button.addEventListener("click", () => {
      const work = data.find(item =>
        String(item.id) === button.dataset.edit
      );

      if (!work) return;

      ["title", "category", "video_url", "image_url", "description"]
        .forEach(field => {
          if (workForm.elements[field]) {
            workForm.elements[field].value = work[field] || "";
          }
        });

      editingId = work.id;
      saveButton.textContent = "Perbarui karya";
      cancelButton.hidden = false;
      msg.textContent = "Sedang mengedit: " + work.title +
        ". Foto lama tetap digunakan jika tidak memilih foto baru.";

      workForm.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });

  workList.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", async () => {
      if (!confirm("Hapus karya ini?")) return;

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
    });
  });
}

async function uploadThumbnail(file) {
  if (!file.type.startsWith("image/")) {
    throw new Error("File harus berupa gambar.");
  }

  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Ukuran foto maksimal 8 MB.");
  }

  const extension = file.name.split(".").pop().replace(/[^a-zA-Z0-9]/g, "") || "jpg";
  const path = `${Date.now()}-${crypto.randomUUID()}.${extension}`;

  const { error } = await db.storage
    .from(BUCKET)
    .upload(path, file, {
      contentType: file.type,
      upsert: false
    });

  if (error) throw error;

  const { data } = db.storage
    .from(BUCKET)
    .getPublicUrl(path);

  return data.publicUrl;
}

workForm.addEventListener("submit", async (e) => {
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
      image_url: String(f.get("image_url") || "").trim(),
      description: String(f.get("description") || "").trim()
    };

    const file = fileInput.files?.[0];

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
  cancelButton.hidden = true;
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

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
