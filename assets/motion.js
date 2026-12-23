/* FAINT motion system. GSAP 3.15 + ScrollTrigger + SplitText (free licence) + Lenis 1.3 (MIT).
   Runs only when <html class="js-motion"> was set by the head script (JS on, reduced motion off). */
(function () {
  "use strict";
  var d = document, root = d.documentElement, W = window;
  if (!root.classList.contains("js-motion")) return;
  function fail() { root.classList.remove("js-motion", "is-loading", "is-entering"); }
  if (!W.gsap || !W.ScrollTrigger || !W.SplitText || !W.Lenis) { fail(); return; }
  try { boot(); } catch (err) { if (W.console) console.error("[faint motion]", err); fail(); }

  function boot() {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    ScrollTrigger.config({ ignoreMobileResize: true });
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";

    var $ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
    var fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
    var loading = root.classList.contains("is-loading");
    var entering = root.classList.contains("is-entering");
    var mm = gsap.matchMedia();
    var EXP = "expo.out", EASE = "power3.out";

    /* ---------- smooth scroll ---------- */
    var lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    W.faintLenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    if (loading || entering) { lenis.stop(); W.scrollTo(0, 0); }

    $('a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        var id = a.getAttribute("href"); if (id.length < 2) return;
        var t = d.querySelector(id); if (!t) return;
        e.preventDefault(); lenis.scrollTo(t, { offset: -150, duration: 1.6 });
      });
    });

    /* ---------- helpers ---------- */
    function lines(el, vars, st) {
      return SplitText.create(el, {
        type: "lines", mask: "lines", autoSplit: true,
        onSplit: function (self) {
          return gsap.from(self.lines, Object.assign({
            yPercent: 112, duration: 1.3, ease: EXP, stagger: 0.12,
            scrollTrigger: Object.assign({ trigger: el, start: "top 88%", once: true }, st || {})
          }, vars || {}));
        }
      });
    }
    function batch(sel, vars, stagger) {
      var els = $(sel); if (!els.length) return;
      gsap.set(els, { opacity: 0, y: vars && vars.y != null ? vars.y : 46 });
      ScrollTrigger.batch(els, {
        start: "top 90%", once: true,
        onEnter: function (b) {
          gsap.to(b, { opacity: 1, y: 0, duration: 1.1, ease: EASE, stagger: stagger || 0.12, overwrite: true });
        }
      });
    }

    /* ---------- top progress line, header hide/show ---------- */
    var bar = d.createElement("div"); bar.className = "scroll-progress"; bar.setAttribute("aria-hidden", "true");
    d.body.appendChild(bar);
    gsap.to(bar, { scaleX: 1, ease: "none", scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: 0.3 } });
    var header = d.querySelector("header"), menuLinks = d.querySelector(".links");
    ScrollTrigger.create({
      start: 0, end: "max",
      onUpdate: function (s) {
        var y = s.scroll(), hide = y > 260 && s.direction === 1 && !(menuLinks && menuLinks.classList.contains("open"));
        if (y < 80) hide = false;
        else if (s.direction === -1) hide = false;
        else if (!hide) return;
        if (header) { header.classList.toggle("is-hidden", hide); header.classList.toggle("scrolled", y > 60); }
        root.classList.toggle("header-hidden", hide);
      }
    });

    /* ---------- custom cursor + magnetic buttons ---------- */
    if (fine) {
      root.classList.add("has-cursor");
      var dot = d.createElement("div"), ring = d.createElement("div");
      dot.className = "cursor-dot"; ring.className = "cursor-ring"; ring.innerHTML = "<i></i>";
      dot.setAttribute("aria-hidden", "true"); ring.setAttribute("aria-hidden", "true");
      d.body.appendChild(ring); d.body.appendChild(dot);
      var dx = gsap.quickTo(dot, "x", { duration: 0.12, ease: "power3" }), dy = gsap.quickTo(dot, "y", { duration: 0.12, ease: "power3" });
      var rx = gsap.quickTo(ring, "x", { duration: 0.55, ease: "power3" }), ry = gsap.quickTo(ring, "y", { duration: 0.55, ease: "power3" });
      var HOVER = "a,button,.menu-item,.shot,.card,.contact-card,[data-cursor]";
      d.addEventListener("mousemove", function (e) {
        root.classList.add("cursor-on"); dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
        var t = e.target;
        root.classList.toggle("cursor-text", !!(t.closest && t.closest("input,textarea")));
        root.classList.toggle("cursor-hover", !!(t.closest && t.closest(HOVER)));
      }, { passive: true });
      d.documentElement.addEventListener("mouseleave", function () { root.classList.remove("cursor-on"); });
      d.documentElement.addEventListener("mouseenter", function () { root.classList.add("cursor-on"); });

      $(".btn,button.submit,.logo").forEach(function (el) {
        var xt = gsap.quickTo(el, "x", { duration: 0.7, ease: "elastic.out(1,.45)" });
        var yt = gsap.quickTo(el, "y", { duration: 0.7, ease: "elastic.out(1,.45)" });
        el.addEventListener("mousemove", function (e) {
          var r = el.getBoundingClientRect();
          xt((e.clientX - r.left - r.width / 2) * 0.3); yt((e.clientY - r.top - r.height / 2) * 0.35);
        });
        el.addEventListener("mouseleave", function () { xt(0); yt(0); });
      });
    }

    /* spotlight that follows the pointer on cards */
    $(".card,.contact-card,.menu-item").forEach(function (el) {
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", (e.clientX - r.left) + "px"); el.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });

    /* ---------- page transitions ---------- */
    var curtain = d.querySelector(".curtain");
    $('a[href]').forEach(function (a) {
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#" || /^(https?:|mailto:|tel:)/i.test(href) || a.target === "_blank" || !/^\/(?!\/)/.test(href)) return;
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
        var norm = function (p) { p = p.split("#")[0].replace(/\.html?$/i, "").replace(/\/index$/, "/"); if (p.length > 1) p = p.replace(/\/$/, ""); return p || "/"; };
        if (norm(href) === norm(location.pathname)) { e.preventDefault(); lenis.scrollTo(0, { duration: 1.4 }); return; }
        e.preventDefault();
        if (!curtain) { location.href = href; return; }
        try { sessionStorage.setItem("faintNav", "1"); } catch (x) {}
        lenis.stop();
        gsap.set(curtain, { display: "grid" });
        gsap.fromTo(curtain.firstElementChild, { opacity: 0, y: 30 }, { opacity: 0.92, y: 0, duration: 0.8, ease: EASE, delay: 0.2 });
        gsap.fromTo(curtain, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.85, ease: "expo.inOut", onComplete: function () { location.href = href; } });
      });
    });
    W.addEventListener("pageshow", function (e) {
      if (e.persisted && curtain) { gsap.set(curtain, { clipPath: "inset(100% 0% 0% 0%)" }); root.classList.remove("is-entering"); lenis.start(); }
    });

    /* ---------- gate: preloader / curtain-out, then the page's own intro ---------- */
    // the headline is split into lines once, so the brand fonts must be in first or the line breaks come out wrong
    function fontsReady() {
      if (!d.fonts || !d.fonts.load) return Promise.resolve();
      var load = Promise.all([d.fonts.load('144px "Bebas Neue"'), d.fonts.load('16px "IBM Plex Sans Arabic"'), d.fonts.ready]);
      return Promise.race([load.catch(function () {}), new Promise(function (r) { setTimeout(r, 3000); })]);
    }
    var introDone = false;
    function startIntro() { if (introDone) return; introDone = true; lenis.start(); intro(); }

    function runPreloader() {
      var pl = d.querySelector(".preloader");
      if (!pl) { root.classList.remove("is-loading"); startIntro(); return; }
      var word = pl.querySelector(".pl-word"), letters = $(".c i", word), num = pl.querySelector(".pl-num"), line = pl.querySelector(".pl-line i");
      var cnt = { v: 0 };
      var tl = gsap.timeline();
      tl.from(letters, { yPercent: 115, duration: 1.1, ease: EXP, stagger: 0.09 }, 0.1)
        .to(cnt, { v: 100, duration: 1.9, ease: "power2.inOut", onUpdate: function () { num.textContent = Math.round(cnt.v); } }, 0)
        .to(line, { scaleX: 1, duration: 1.9, ease: "power2.inOut" }, 0);
      var minDone = new Promise(function (r) { tl.eventCallback("onComplete", r); });
      var assets = Promise.all([
        fontsReady(),
        new Promise(function (res) { var im = d.querySelector(".visual img"); if (!im || im.complete) return res(); im.addEventListener("load", res); im.addEventListener("error", res); })
      ]);
      var cap = new Promise(function (r) { setTimeout(r, 5000); });
      Promise.all([minDone, Promise.race([assets, cap])]).then(function () {
        try { sessionStorage.setItem("faintSeen", "1"); } catch (x) {}
        var out = gsap.timeline();
        out.to(letters, { yPercent: -115, duration: 0.8, ease: "expo.in", stagger: 0.05 })
          .to(".pl-meta", { opacity: 0, duration: 0.4 }, 0)
          .to(pl, { clipPath: "inset(0% 0% 100% 0%)", duration: 1.1, ease: "expo.inOut" }, 0.55)
          .add(startIntro, 0.95)
          .add(function () { root.classList.remove("is-loading"); gsap.set(pl, { clearProps: "all" }); });
      });
    }
    function runCurtainOut() {
      var logo = curtain.firstElementChild;
      var cap = new Promise(function (r) { setTimeout(r, 4000); });
      Promise.race([fontsReady(), cap]).then(function () {
        gsap.timeline()
          .fromTo(logo, { opacity: 0.92, y: 0 }, { opacity: 0, y: -30, duration: 0.5, ease: "power2.in" }, 0.1)
          .fromTo(curtain, { clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 100% 0%)", duration: 1.05, ease: "expo.inOut" }, 0.2)
          .add(startIntro, 0.55)
          .add(function () { root.classList.remove("is-entering"); gsap.set(curtain, { clearProps: "all" }); });
      });
    }
    if (loading) runPreloader();
    else if (entering && curtain) runCurtainOut();
    else { fontsReady().then(startIntro); setTimeout(startIntro, 3500); }

    /* ---------- page intros ---------- */
    function intro() {
      var tl = gsap.timeline({ defaults: { ease: EXP } });
      tl.to("header .nav", { opacity: 1, duration: 1.4 }, 0.2);

      var h = d.querySelector(".display");
      if (h) {
        var sp = SplitText.create(h, { type: "lines,words,chars", mask: "lines", wordsClass: "word" });
        h.style.visibility = "visible";
        tl.from(sp.chars, { yPercent: 125, rotate: 7, duration: 1.4, stagger: { each: 0.04 } }, 0.05);
        tl.fromTo(".hero .kicker", { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 1.1 }, 0);
        tl.fromTo(".hero .lead", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.2, ease: EASE }, 0.55);
        tl.fromTo(".hero .btns", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.2, ease: EASE }, 0.7);
        tl.fromTo(".hero .visual", { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.8, ease: "expo.inOut" }, 0.1);
        tl.fromTo(".hero .visual img", { scale: 1.55 }, { scale: 1.12, duration: 2.4 }, 0.1);
        heroScroll();
      }

      var ph = d.querySelector(".page-hero");
      if (ph) {
        var h1 = ph.querySelector("h1"), sp2 = SplitText.create(h1, { type: "lines,words,chars", mask: "lines", wordsClass: "word" });
        h1.style.visibility = "visible";
        tl.from(sp2.chars, { yPercent: 125, rotate: 6, duration: 1.3, stagger: { each: 0.025 } }, 0.05);
        tl.fromTo(".page-hero .kicker", { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 1.1 }, 0);
        tl.fromTo(".page-hero p", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.2, ease: EASE }, 0.5);
      }
    }

    function heroScroll() {
      var hero = d.querySelector(".hero"); if (!hero) return;
      gsap.to(".hero-grid > div:first-child", { yPercent: -14, opacity: 0.12, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
      gsap.to(".hero .visual", { yPercent: 9, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
      if (fine) {
        var img = d.querySelector(".hero .visual img"), ttl = d.querySelector(".display");
        var ix = gsap.quickTo(img, "x", { duration: 1.2, ease: "power3" }), iy = gsap.quickTo(img, "y", { duration: 1.2, ease: "power3" });
        var tx = gsap.quickTo(ttl, "x", { duration: 1.4, ease: "power3" }), ty = gsap.quickTo(ttl, "y", { duration: 1.4, ease: "power3" });
        hero.addEventListener("mousemove", function (e) {
          var nx = e.clientX / W.innerWidth - 0.5, ny = e.clientY / W.innerHeight - 0.5;
          ix(-nx * 34); iy(-ny * 26); tx(nx * 16); ty(ny * 10);
        });
      }
    }

    /* ---------- scroll choreography ---------- */
    // brand band: drifts on its own, surges with scroll speed
    var band = d.querySelector(".band-track");
    if (band) {
      var group = band.querySelector(".band-group"), pos = 0, base = 0.55, boost = 0;
      var skew = gsap.quickTo(band, "skewX", { duration: 0.6, ease: "power3" });
      gsap.ticker.add(function (t, dt) {
        var gw = group.offsetWidth; if (!gw) return;
        var v = lenis.velocity || 0;
        boost += (Math.min(Math.abs(v), 40) * 0.12 - boost) * 0.1;
        pos -= (base + boost) * (dt / 16.67);
        if (pos <= -gw) pos += gw;
        gsap.set(band, { x: pos });
        skew(Math.max(-6, Math.min(6, -v * 0.12)));
      });
    }

    // section titles & copy
    $(".section-title:not(.gallery-head .section-title),.copy-large h2").forEach(function (el) { lines(el); });
    $(".copy-large p").forEach(function (p) {
      SplitText.create(p, {
        type: "words", autoSplit: true,
        onSplit: function (self) {
          return gsap.fromTo(self.words, { opacity: 0.14 }, { opacity: 1, ease: "none", stagger: 0.08, scrollTrigger: { trigger: p, start: "top 84%", end: "bottom 56%", scrub: true } });
        }
      });
    });
    $(".section-head p").forEach(function (p) { gsap.set(p, { opacity: 0, y: 24 }); gsap.to(p, { opacity: 1, y: 0, duration: 1.1, ease: EASE, scrollTrigger: { trigger: p, start: "top 90%", once: true } }); });
    $(".copy-large .kicker").forEach(function (k) { gsap.set(k, { opacity: 0, x: -18 }); gsap.to(k, { opacity: 1, x: 0, duration: 1, ease: EASE, scrollTrigger: { trigger: k, start: "top 92%", once: true } }); });

    // cards, contact cards, form
    batch(".grid-3 .card", { y: 60 }, 0.14);
    batch(".contact-card", { y: 60 }, 0.16);
    batch(".contact-card form > *", { y: 26 }, 0.08);
    batch("footer .sf-grid > div", { y: 30 }, 0.1);

    // photos beside copy: curtain reveal + settling zoom
    $(".philosophy-photo,.about-photo").forEach(function (box) {
      gsap.fromTo(box, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.7, ease: "expo.inOut", scrollTrigger: { trigger: box, start: "top 86%", once: true } });
      var im = box.querySelector("img");
      if (im) gsap.fromTo(im, { scale: 1.35 }, { scale: 1, ease: "none", scrollTrigger: { trigger: box, start: "top bottom", end: "bottom 25%", scrub: true } });
    });

    // menu page
    var cats = $(".menu-category");
    if (cats.length) {
      var tabs = $(".menu-tabs a");
      batch(".menu-tabs", { y: 20 });
      cats.forEach(function (cat) {
        gsap.set(cat, { "--ls": 0, opacity: 0, y: 30 });
        gsap.to(cat, { "--ls": 1, opacity: 1, y: 0, duration: 1.4, ease: EXP, scrollTrigger: { trigger: cat, start: "top 88%", once: true } });
        var tab = tabs.filter(function (a) { return a.getAttribute("href") === "#" + cat.id; })[0];
        ScrollTrigger.create({
          trigger: cat, start: "top 45%", endTrigger: cat.nextElementSibling, end: "bottom 45%",
          onToggle: function (s) { if (tab) tab.classList.toggle("is-active", s.isActive); }
        });
      });
      $(".menu-item").forEach(function (item) {
        var ph = item.querySelector(".photo-placeholder"), im = ph && ph.querySelector("img"), copy = item.querySelector(".menu-copy");
        gsap.set(item, { opacity: 0, y: 50 });
        if (ph) gsap.set(ph, { clipPath: "inset(0% 100% 0% 0%)" });
        if (im) gsap.set(im, { scale: 1.4 });
        if (copy) gsap.set(copy.children, { opacity: 0, x: 26 });
        ScrollTrigger.create({
          trigger: item, start: "top 90%", once: true,
          onEnter: function () {
            var t = gsap.timeline({ defaults: { ease: EXP } });
            t.to(item, { opacity: 1, y: 0, duration: 1.1 }, 0);
            if (ph) t.to(ph, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "expo.inOut" }, 0.05);
            if (im) t.to(im, { scale: 1, duration: 1.8 }, 0.05);
            if (copy) t.to(copy.children, { opacity: 1, x: 0, duration: 1, stagger: 0.1 }, 0.35);
          }
        });
      });
    }

    // desktop-only: pinned horizontal gallery + pinned statement
    mm.add("(min-width: 901px)", function () {
      var pin = d.querySelector(".gallery-pin");
      if (pin) {
        var shots = $(".shot", pin), n = shots.length, col = pin.querySelector(".g-col"), dots = $(".g-dots li", pin);
        var prog = pin.querySelector(".gallery-progress i"), gh = pin.querySelector(".section-title");
        if (gh) lines(gh, null, { trigger: pin, start: "top 70%" });
        shots.forEach(function (s, i) {
          s.style.zIndex = i + 1;
          if (i) gsap.set(s, { clipPath: "inset(100% 0% 0% 0%)" });
          gsap.set(s, { filter: "brightness(1)" });
          gsap.set(s.querySelector("img"), { scale: i ? 1.3 : 1.04, yPercent: i ? 9 : 0 });
        });
        var total = (n - 1) * 80;
        var tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: {
            trigger: pin, start: "top top", end: "+=" + (total + 40) + "%", pin: true, scrub: 0.7, anticipatePin: 1,
            onUpdate: function (self) {
              var k = Math.min(n - 1, Math.round(self.progress * (n - 1)));
              dots.forEach(function (li, j) { li.classList.toggle("on", j === k); });
            }
          }
        });
        dots[0] && dots[0].classList.add("on");
        for (var i = 1; i < n; i++) {
          (function (i) {
            var at = (i - 1) * 1.15;
            tl.to(shots[i], { clipPath: "inset(0% 0% 0% 0%)", duration: 1 }, at)
              .to(shots[i].querySelector("img"), { scale: 1.04, yPercent: 0, duration: 1 }, at)
              .to(shots[i - 1].querySelector("img"), { scale: 0.9, yPercent: -8, duration: 1 }, at)
              .to(shots[i - 1], { filter: "brightness(.62)", duration: 1 }, at)
              .to(col, { yPercent: -(100 / n) * i, duration: 1 }, at);
          })(i);
        }
        tl.to({}, { duration: 0.35 });
        gsap.to(prog, { scaleX: 1, ease: "none", scrollTrigger: { trigger: pin, start: "top top", end: "+=" + (total + 40) + "%", scrub: true } });
      }
      var q = d.querySelector(".quote");
      if (q) {
        var h2 = q.querySelector("h2"), sp = SplitText.create(h2, { type: "lines", mask: "lines", wordsClass: "word" });
        gsap.set(sp.lines, { yPercent: 118 });
        gsap.timeline({ scrollTrigger: { trigger: q, start: "top top", end: "+=140%", pin: true, scrub: 0.6, anticipatePin: 1 } })
          .to(sp.lines, { yPercent: 0, stagger: 0.6, duration: 1, ease: "power3.out" })
          .to(h2, { scale: 1.05, duration: 0.8, ease: "none" }, ">0.15");
      }
    });
    mm.add("(max-width: 900px)", function () {
      $(".gallery-head .section-title").forEach(function (el) { lines(el); });
      $(".shot").forEach(function () {});
      var q = d.querySelector(".quote h2"); if (q) lines(q, { stagger: 0.18, duration: 1.5 });
    });

    W.addEventListener("load", function () { ScrollTrigger.refresh(); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
})();
