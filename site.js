const gallery = document.querySelector(".gallery");
const workCards = Array.from(gallery.querySelectorAll(".work-card"));
const lightbox = document.querySelector(".lightbox");
const lightboxImage = lightbox.querySelector(".lightbox-photo");
const lightboxCaption = document.querySelector("#lightbox-caption");
const hero = document.querySelector(".hero");
let activePhoto = null;
let lastPhotoLink = null;

function showPhoto(card) {
  activePhoto = card;
  const source = card.querySelector("img");
  lightboxImage.src = source.src;
  lightboxImage.alt = source.alt;
  lightboxCaption.textContent = card.querySelector("figcaption span").textContent;
}

function movePhoto(offset) {
  const position = workCards.indexOf(activePhoto);
  showPhoto(workCards[(position + offset + workCards.length) % workCards.length]);
}

if (typeof lightbox.showModal === "function") {
  gallery.addEventListener("click", (event) => {
    const link = event.target.closest(".work-image");
    if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;

    event.preventDefault();
    lastPhotoLink = link;
    showPhoto(link.closest(".work-card"));
    lightbox.showModal();
  });

  lightbox.querySelector(".lightbox-prev").addEventListener("click", () => movePhoto(-1));
  lightbox.querySelector(".lightbox-next").addEventListener("click", () => movePhoto(1));
  lightbox.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") { event.preventDefault(); movePhoto(-1); }
    if (event.key === "ArrowRight") { event.preventDefault(); movePhoto(1); }
  });
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox.addEventListener("close", () => lastPhotoLink.focus());
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const wideScreen = window.matchMedia("(min-width: 42.01rem)");
const heroVideo = hero.querySelector(".hero-video");

if (heroVideo) {
  const canObserve = "IntersectionObserver" in window;
  let inView = !canObserve;

  function syncHeroVideo() {
    if (!inView || document.hidden || reduceMotion.matches) {
      heroVideo.pause();
      if (reduceMotion.matches) heroVideo.classList.remove("is-playing");
      return;
    }

    if (!heroVideo.hasAttribute("src")) {
      heroVideo.muted = true;
      heroVideo.src = heroVideo.dataset.src;
    }
    heroVideo.play().catch(() => {});
  }

  heroVideo.addEventListener("playing", () => {
    heroVideo.classList.toggle("is-playing", !reduceMotion.matches);
  });
  heroVideo.addEventListener("error", () => heroVideo.classList.remove("is-playing"));
  document.addEventListener("visibilitychange", syncHeroVideo);
  reduceMotion.addEventListener("change", syncHeroVideo);

  if (canObserve) {
    const heroObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncHeroVideo();
    });
    heroObserver.observe(hero);
  } else {
    syncHeroVideo();
  }
}

if (!reduceMotion.matches && "IntersectionObserver" in window) {
  const reveals = document.querySelectorAll(".reveal");
  document.documentElement.classList.add("with-motion");
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("in-view");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.08 });
  for (const reveal of reveals) observer.observe(reveal);
}

let motionFrame = 0;
function updateHeroMotion() {
  motionFrame = 0;
  if (reduceMotion.matches || !wideScreen.matches) {
    hero.style.removeProperty("--camera-scale");
    hero.style.removeProperty("--camera-shift");
    return;
  }
  const rect = hero.getBoundingClientRect();
  const progress = Math.max(0, Math.min(1, -rect.top / rect.height));
  hero.style.setProperty("--camera-scale", String(1 + progress * 0.18));
  hero.style.setProperty("--camera-shift", `${progress * 28}px`);
}

function scheduleMotion() {
  if (!motionFrame) motionFrame = requestAnimationFrame(updateHeroMotion);
}

window.addEventListener("scroll", scheduleMotion, { passive: true });
window.addEventListener("resize", scheduleMotion);
reduceMotion.addEventListener("change", scheduleMotion);
scheduleMotion();
