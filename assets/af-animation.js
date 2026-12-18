
/* AF STUDIO - SCROLL REVEAL */

(() => {
  const root = document.documentElement;
  root.classList.add("js");

  // Elemen yang akan dianimasikan
  const selectors = [
    ".intro > div",
    ".section-head",
    ".work-card",
    ".admin-hint",
    ".services > .eyebrow",
    ".services > h2",
    ".service",
    ".contact > div",
    ".booking-form"
  ];

  const elements = document.querySelectorAll(
    selectors.join(",")
  );

  elements.forEach((element, index) => {
    element.classList.add("reveal");

    // Jarak animasi antar kartu
    if (
      element.matches(".work-card, .service")
    ) {
      element.style.transitionDelay =
        `${(index % 4) * 90}ms`;
    }
  });

  // Fallback untuk browser lama
  if (!("IntersectionObserver" in window)) {
    elements.forEach(element => {
      element.classList.add("is-visible");
    });
    return;
  }

  // Pantau elemen saat discroll
  const observer = new IntersectionObserver(
    (entries, observerInstance) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");

          observerInstance.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -45px 0px"
    }
  );

  elements.forEach(element => {
    observer.observe(element);
  });

})();
