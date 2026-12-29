// Mobile menu + click-to-load map. No tracking here; analytics and ads live in tracking.js, loaded only when a center turns them on.
const toggle = document.querySelector(".nav-toggle");
const nav = document.getElementById("site-nav");
if (toggle && nav) {
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
}
document.querySelectorAll(".map-facade").forEach((el) => {
  const btn = el.querySelector("button");
  btn?.addEventListener("click", () => {
    const f = document.createElement("iframe");
    f.src = el.dataset.src;
    f.title = "Map showing our location";
    f.loading = "lazy";
    f.referrerPolicy = "no-referrer-when-downgrade";
    el.replaceWith(f);
  });
});
