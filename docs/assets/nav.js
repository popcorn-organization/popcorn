// The menu button on small screens: opens and closes the page links.
// Closes again on a second tap, a tap anywhere else, or Escape.
(function () {
  document.querySelectorAll("[data-menu]").forEach(function (btn) {
    var nav = document.getElementById(btn.getAttribute("aria-controls"));
    function set(open) {
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.setAttribute("aria-label", open ? "Close menu" : "Menu");
      nav.classList.toggle("open", open);
    }
    btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("click", function (e) {
      if (!nav.contains(e.target) && !btn.contains(e.target)) set(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") { set(false); btn.focus(); }
    });
  });
})();

// Cards below the first screen rise in as they come into view. Only those
// not on screen yet, so nothing already visible blinks; without this
// script (or with reduced motion) everything simply shows.
(function () {
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      el.classList.add("rise");
      requestAnimationFrame(function () { el.classList.remove("pre"); });
      io.unobserve(el);
    });
  }, { rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll("[data-rise]").forEach(function (el) {
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add("pre");
    io.observe(el);
  });
})();

// Smooth wheel scrolling (Lenis) on every page: the page glides instead of
// jumping a notch at a time. Touch scrolling on phones stays the phone's
// own. Off with reduced motion; without it (or before it loads) the page
// simply scrolls as normal.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var s = document.createElement("script");
  s.src = "https://unpkg.com/lenis@1.1.13/dist/lenis.min.js";
  s.async = true;
  s.onload = function () {
    if (!window.Lenis) return;
    var lenis = new window.Lenis();
    window.lenis = lenis;
    function frame(t) { lenis.raf(t); requestAnimationFrame(frame); }
    requestAnimationFrame(frame);
  };
  document.head.appendChild(s);
})();

// Down (or up) to a part of the page: a glide through the smooth scrolling
// when it's on, or the browser's own; at once when smooth is false.
function glideTo(el, smooth) {
  if (window.lenis) { window.lenis.scrollTo(el, { immediate: !smooth }); return; }
  var y = el.getBoundingClientRect().top + window.scrollY;
  try { window.scrollTo({ top: y, behavior: smooth ? "smooth" : "instant" }); }
  catch (e) { window.scrollTo(0, y); }
}

// The next page fetched as soon as a link to it is hovered or touched, so
// it's ready by the click (browsers that support it; others as before).
(function () {
  if (!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules"))) return;
  var rules = document.createElement("script");
  rules.type = "speculationrules";
  rules.textContent = JSON.stringify({
    prefetch: [{ where: { selector_matches: "nav a[href], .foot a[href], a.card[href]" }, eagerness: "moderate" }]
  });
  document.head.appendChild(rules);
})();

// Questions and "How?" openers slide open and closed instead of snapping:
// the box's height glides from closed to open (and back), the words fading
// in as before. With reduced motion they simply open and close.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll("details").forEach(function (d) {
    var summary = d.querySelector("summary");
    if (!summary || !d.animate) return;
    var anim = null;
    summary.addEventListener("click", function (e) {
      e.preventDefault();
      var opening = !d.open || (anim && anim.closing);
      var from = d.offsetHeight;
      if (anim) { anim.cancel(); anim = null; }
      // Measure both sizes without showing the in-between.
      d.open = true;
      var full = d.offsetHeight;
      d.open = false;
      var closed = d.offsetHeight;
      d.open = true;
      // Hide the answer above and below while it slides, but not at the
      // sides, so the turning round button and its shadow are never cut.
      d.style.clipPath = "inset(0 -16px 0 -16px)";
      var to = opening ? full : closed;
      anim = d.animate({ height: [from + "px", to + "px"] },
        { duration: Math.min(420, 180 + Math.abs(to - from) * 0.6), easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" });
      anim.closing = !opening;
      anim.onfinish = function () {
        if (!opening) d.open = false;
        d.style.clipPath = "";
        anim = null;
      };
    });
  });
})();

// Links to a part of the same page (Help's topics) glide there instead of
// jumping; a link to a question still opens it as before.
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
  var target = document.getElementById(a.getAttribute("href").slice(1));
  if (!target || target.tagName === "DETAILS") return;
  e.preventDefault();
  var margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  if (window.lenis) window.lenis.scrollTo(target, { offset: -margin });
  else target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  try { history.replaceState(null, "", a.getAttribute("href")); } catch (err) {}
});

// The TV box is a neon sign: its tubes flicker on once as it comes into
// view (.neon-on), and after that "on your TV" stutters now and then, at a
// random moment every 8 to 20 seconds, like a loose tube (.tube-off), only
// while the box is on screen. Off with reduced motion.
(function () {
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var card = e.target;
      card.neonSeen = e.isIntersecting;
      if (e.isIntersecting && !card.neonLit) {
        card.neonLit = true;
        card.classList.add("neon-on");
        stutterLater(card);
      }
    });
  }, { threshold: 0.35 });
  // Out, on, out, on: the times (ms) at which the tube switches, then it
  // stays lit until the next time.
  var pattern = [0, 90, 170, 260, 420, 500, 760, 820];
  function stutterLater(card) {
    setTimeout(function () {
      var tube = card.querySelector(".raised");
      if (tube && card.neonSeen && !document.hidden) {
        pattern.forEach(function (t, i) {
          setTimeout(function () { tube.classList.toggle("tube-off", i % 2 === 0); }, t);
        });
      }
      stutterLater(card);
    }, 8000 + Math.random() * 12000);
  }
  document.querySelectorAll(".tvcard").forEach(function (c) { io.observe(c); });
})();
