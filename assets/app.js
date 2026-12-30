(function () {
  "use strict";

  var BOT_HANDLE = "ArefSmartAssist_bot";
  var STORAGE_KEY = "fl_utm_source_v2";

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
    var links = document.querySelectorAll(".js-bot-cta");
    links.forEach(function (el) {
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

  function wirePreviewTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll(".tg-tab"));
    var panels = Array.prototype.slice.call(document.querySelectorAll(".tg-panel"));
    if (!tabs.length) return;

    function activate(tab) {
      var targetId = tab.getAttribute("aria-controls");
      tabs.forEach(function (t) {
        var isCurrent = t === tab;
        t.setAttribute("aria-selected", isCurrent ? "true" : "false");
        t.setAttribute("tabindex", isCurrent ? "0" : "-1");
      });
      panels.forEach(function (p) {
        p.hidden = p.id !== targetId;
      });
    }

    tabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () { activate(tab); });
      tab.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
          ev.preventDefault();
          var dir = ev.key === "ArrowLeft" ? 1 : -1;
          var next = tabs[(idx + dir + tabs.length) % tabs.length];
          activate(next);
          next.focus();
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

  function wireCopyPromo() {
    var btn = document.getElementById("copyPromoBtn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var code = btn.getAttribute("data-code") || "FACTORY";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(function () {
          showToast("کد تخفیف " + code + " کپی شد! داخل بخش فروشگاه ربات بزن.");
        }).catch(function () {
          showToast("کد تخفیف: " + code);
        });
      } else {
        showToast("کد تخفیف: " + code);
      }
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

  function wireReveal() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    if (!("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("js-ready");
    var items = document.querySelectorAll(".reveal");
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { observer.observe(el); });
  }

  document.addEventListener("DOMContentLoaded", function () {
    wireBotLinks();
    wirePreviewTabs();
    wireCopyPromo();
    wireMobileNav();
    wireReveal();
  });
})();
