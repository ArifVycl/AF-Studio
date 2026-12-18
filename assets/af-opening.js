
/* =================================
   ARF STUDIO - OPENING CONTROLLER
================================= */

(() => {
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // Opening hanya sekali dalam satu sesi tab
  try {
    if (sessionStorage.getItem("arfOpeningShown")) {
      return;
    }

    sessionStorage.setItem("arfOpeningShown", "1");
  } catch (error) {
    // Tetap jalankan opening jika storage tidak tersedia
  }

  // Buat elemen opening
  const opening = document.createElement("div");

  opening.id = "arf-opening";
  opening.setAttribute("role", "dialog");
  opening.setAttribute("aria-label", "ARF Studio introduction");

  opening.innerHTML = `
    <div class="arf-opening-content">

      <div class="arf-opening-line"></div>

      <div class="arf-opening-logo">
        ARF
      </div>

      <div class="arf-opening-name">
        ARTISTIC REAL FRAME
      </div>

      <div class="arf-opening-tagline">
        Every moment has a story.
      </div>

      <button
        class="arf-opening-enter"
        type="button"
        id="arfEnter"
      >
        ENTER WEBSITE
      </button>

    </div>

    <button
      class="arf-opening-skip"
      type="button"
      id="arfSkip"
    >
      SKIP INTRO →
    </button>
  `;

  document.body.prepend(opening);

  // Fungsi masuk ke halaman utama
  let closed = false;

  function closeOpening() {
    if (closed) return;

    closed = true;
    opening.classList.add("hide");

    setTimeout(() => {
      opening.remove();
    }, reducedMotion ? 0 : 1100);
  }

  // Tombol masuk
  document
    .getElementById("arfEnter")
    .addEventListener("click", closeOpening);

  // Tombol skip
  document
    .getElementById("arfSkip")
    .addEventListener("click", closeOpening);

  // Otomatis masuk setelah beberapa detik
  setTimeout(
    closeOpening,
    reducedMotion ? 1000 : 5500
  );

})();
