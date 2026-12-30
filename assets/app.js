(function () {
  "use strict";

  var BOT_HANDLE = "ArefSmartAssist_bot";
  var STORAGE_KEY = "fl_utm_source_v3";
  var prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function sanitizePayload(raw) {
    return String(raw || "")
      .replace(/[^A-Za-z0-9_]/g, "")
      .slice(0, 32);
  }

  function detectSource() {
    var params = new URLSearchParams(window.location.search);
    var src = params.get("utm_source");
    if (!src && params.get("gclid")) {
      src = "ads_google";
    } else if (!src && params.get("fbclid")) {
      src = "ads_meta";
    }
    if (src) {
      var clean = sanitizePayload("web_" + src);
      if (clean) {
        try { sessionStorage.setItem(STORAGE_KEY, clean); } catch (e) {}
        return clean;
      }
    }
    try {
      var saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) return sanitizePayload(saved);
    } catch (e) {}
    return "web_src_google";
  }

  function wireBotLinks() {
    var baseSource = detectSource();
    document.querySelectorAll(".js-bot-cta").forEach(function (el) {
      var suffix = el.getAttribute("data-utm-suffix") || "";
      var payload = suffix ? sanitizePayload(baseSource + "_" + suffix) : baseSource;
      if (!payload) payload = "src_google";
      el.setAttribute("href", "https://t.me/" + BOT_HANDLE + "?start=" + payload);

      el.addEventListener("click", function () {
        if (typeof window.gtag === "function") {
          window.gtag("event", "bot_cta_click", {
            event_category: "conversion",
            event_label: payload
          });
        }
      });
    });
  }

  function showToast(msg) {
    var toast = document.getElementById("appToast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    window.clearTimeout(toast._timer);
    toast._timer = window.setTimeout(function () {
      toast.classList.remove("show");
    }, 2800);
  }

  function wireCopyButtons() {
    document.querySelectorAll("[data-copy-text]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var text = btn.getAttribute("data-copy-text") || "";
        var msg = btn.getAttribute("data-copy-msg") || ("کپی شد: " + text);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            showToast(msg);
          }).catch(function () {
            showToast(text);
          });
        } else {
          showToast(text);
        }
      });
    });
  }

  function wirePreviewTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll(".tg-tab"));
    var panels = Array.prototype.slice.call(document.querySelectorAll(".tg-panel"));
    if (!tabs.length) return;

    function activate(tab) {
      var targetId = tab.getAttribute("aria-controls");
      tabs.forEach(function (t) {
        var active = t === tab;
        t.setAttribute("aria-selected", active ? "true" : "false");
        t.setAttribute("tabindex", active ? "0" : "-1");
      });
      panels.forEach(function (p) {
        p.hidden = p.id !== targetId;
      });
    }

    tabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () { activate(tab); });
      tab.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowDown" || ev.key === "ArrowUp" || ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
          ev.preventDefault();
          var dir = (ev.key === "ArrowDown" || ev.key === "ArrowLeft") ? 1 : -1;
          var next = tabs[(idx + dir + tabs.length) % tabs.length];
          activate(next);
          next.focus();
        }
      });
    });
  }

  function wireMobileNav() {
    var toggle = document.getElementById("navToggle");
    var menu = document.getElementById("navLinks");
    if (!toggle || !menu) return;

    function closeMenu() {
      menu.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }

    toggle.addEventListener("click", function () {
      var expanded = toggle.getAttribute("aria-expanded") === "true";
      menu.classList.toggle("open", !expanded);
      toggle.setAttribute("aria-expanded", String(!expanded));
    });

    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") closeMenu();
    });
  }

  function wireScrollProgress() {
    var bar = document.getElementById("scrollProgress");
    if (!bar) return;
    var ticking = false;
    function update() {
      ticking = false;
      var doc = document.documentElement;
      var maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      var ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      bar.style.setProperty("--scroll-p", ratio.toFixed(4));
    }
    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  function wireSpotlightAndTilt() {
    if (prefersReduced) return;

    document.querySelectorAll(".glass-card").forEach(function (card) {
      card.addEventListener("pointermove", function (ev) {
        var r = card.getBoundingClientRect();
        card.style.setProperty("--mx", (ev.clientX - r.left).toFixed(1) + "px");
        card.style.setProperty("--my", (ev.clientY - r.top).toFixed(1) + "px");
      });
    });

    var stage = document.getElementById("holoStage");
    if (stage) {
      stage.addEventListener("pointermove", function (ev) {
        var r = stage.getBoundingClientRect();
        var nx = (ev.clientX - r.left) / r.width - 0.5;
        var ny = (ev.clientY - r.top) / r.height - 0.5;
        stage.style.setProperty("--rx", (-ny * 10).toFixed(2) + "deg");
        stage.style.setProperty("--ry", (nx * 10).toFixed(2) + "deg");
      });
      stage.addEventListener("pointerleave", function () {
        stage.style.setProperty("--rx", "0deg");
        stage.style.setProperty("--ry", "0deg");
      });
    }
  }

  function wireReveal() {
    if (prefersReduced || !("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("js-ready");
    var items = document.querySelectorAll(".reveal");
    var observer = new IntersectionObserver(function (entries) {
      var delay = 0;
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var target = entry.target;
          window.setTimeout(function () {
            target.classList.add("in-view");
          }, Math.min(delay, 240));
          delay += 55;
          observer.unobserve(target);
        }
      });
    }, { threshold: 0.1 });
    items.forEach(function (el) { observer.observe(el); });
  }

  function wireAmbientCanvas() {
    if (prefersReduced) return;
    var canvas = document.getElementById("ambientCanvas");
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    var width = 0;
    var height = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var particles = [];
    var mouse = { x: -9999, y: -9999 };
    var rafId = null;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = width < 768 ? 22 : 42;
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.34,
          vy: (Math.random() - 0.5) * 0.34,
          r: 1.2 + Math.random() * 1.8,
          hue: i % 3 === 0 ? "56, 242, 255" : (i % 3 === 1 ? "139, 92, 246" : "232, 121, 249")
        });
      }
    }

    function frame() {
      ctx.clearRect(0, 0, width, height);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(" + p.hue + ", 0.52)";
        ctx.fill();

        for (var j = i + 1; j < particles.length; j++) {
          var q = particles[j];
          var dx = p.x - q.x;
          var dy = p.y - q.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 135) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = "rgba(56, 242, 255, " + ((1 - dist / 135) * 0.14).toFixed(3) + ")";
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }

        var mdx = p.x - mouse.x;
        var mdy = p.y - mouse.y;
        var mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mdist < 155) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = "rgba(232, 121, 249, " + ((1 - mdist / 155) * 0.24).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      rafId = window.requestAnimationFrame(frame);
    }

    window.addEventListener("pointermove", function (ev) {
      mouse.x = ev.clientX;
      mouse.y = ev.clientY;
    }, { passive: true });

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && !rafId) {
        rafId = window.requestAnimationFrame(frame);
      }
    });

    resize();
    rafId = window.requestAnimationFrame(frame);
  }

  document.addEventListener("DOMContentLoaded", function () {
    wireBotLinks();
    wireCopyButtons();
    wirePreviewTabs();
    wireMobileNav();
    wireScrollProgress();
    wireSpotlightAndTilt();
    wireReveal();
    wireAmbientCanvas();
  });
})();
