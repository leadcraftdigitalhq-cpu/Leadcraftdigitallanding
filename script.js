(() => {
  const cfg = window.LEADCRAFT_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  document.documentElement.classList.add("js");

  // Mobile menu
  const menu = $(".menu-btn"), nav = $("#nav");
  const setMenu = (open) => {
    if (!menu) return;
    nav.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", open);
    menu.textContent = open ? "Close" : "Menu";
  };
  menu?.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
  nav?.addEventListener("click", (e) => e.target.closest("a") && setMenu(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav?.classList.contains("open")) { setMenu(false); menu.focus(); }
  });

  // Tracking: nothing loads until the visitor accepts
  const configured = Boolean(cfg.GTM_ID || cfg.GA4_ID || cfg.ADS_ID);
  let tracking = false;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  const load = (src) => {
    const s = document.createElement("script");
    s.async = true; s.src = src; document.head.appendChild(s);
  };
  function startTracking() {
    if (tracking || !configured) return;
    tracking = true;
    if (cfg.GTM_ID) {
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      load("https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(cfg.GTM_ID));
    } else {
      load("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.GA4_ID || cfg.ADS_ID));
      gtag("js", new Date());
      if (cfg.GA4_ID) gtag("config", cfg.GA4_ID);
      if (cfg.ADS_ID) gtag("config", cfg.ADS_ID);
    }
  }
  // Never pass names, emails or messages into events
  function track(name, data = {}) {
    if (!tracking) return;
    if (cfg.GTM_ID) return window.dataLayer.push({ event: name, ...data });
    gtag("event", name, data);
    if (name === "lead_success") {
      if (cfg.GA4_ID) gtag("event", "generate_lead", { ...data, send_to: cfg.GA4_ID });
      if (cfg.ADS_ID && cfg.ADS_LEAD_LABEL) gtag("event", "conversion", { send_to: cfg.ADS_ID + "/" + cfg.ADS_LEAD_LABEL });
    }
  }
  const banner = $("#consent"), settings = $("#cookie-settings");
  if (configured) {
    const choice = (document.cookie.match(/(?:^|; )lc_consent=(yes|no)/) || [])[1];
    if (settings) { settings.hidden = false; settings.addEventListener("click", () => (banner.hidden = false)); }
    if (choice === "yes") startTracking();
    else if (!choice) banner.hidden = false;
    $$("[data-consent]").forEach((b) => b.addEventListener("click", () => {
      const v = b.dataset.consent;
      document.cookie = `lc_consent=${v}; max-age=15552000; path=/; SameSite=Lax`;
      banner.hidden = true;
      if (v === "yes") startTracking();
      else if (tracking) location.reload();
    }));
  }

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-track]");
    if (el) track(el.dataset.track, { label: el.textContent.trim() });
    if (el?.dataset.service) {
      const s = $("#service");
      s.value = el.dataset.service;
      s.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });

  // Enquiry form
  const form = $("#lead-form");
  if (!form) return;
  const status = $("#form-status"), button = form.querySelector("[type=submit]");
  const label = button.textContent;
  let sending = false, sent = false;

  // Show only the budget questions that match the chosen service
  const service = form.elements.service;
  service.addEventListener("change", () => {
    const v = service.value;
    [["web_budget", v.includes("Website") || v === ""], ["ads_budget", v.includes("Google Ads") || v === ""]]
      .forEach(([id, show]) => {
        const el = form.elements[id];
        el.closest(".field").hidden = !show && v !== "Not Sure Yet";
        el.required = show && v !== "";
        el.disabled = el.closest(".field").hidden;
        if (el.disabled || !el.required) setError(el, "");
      });
  });

  function setError(el, msg) {
    const box = document.getElementById(el.getAttribute("aria-describedby"));
    if (box) box.textContent = msg;
    if (msg) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
  }
  function check(el) {
    if (!el.willValidate || !el.getAttribute("aria-describedby")) return true;
    const v = el.value.trim();
    let msg = "";
    if (el.required && (el.type === "checkbox" ? !el.checked : !v))
      msg = el.type === "checkbox" ? "Tick the box so we can reply to you." : el.tagName === "SELECT" ? "Choose an option." : "Fill in this field.";
    else if (el.name === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = "Enter an email like name@company.com.";
    else if (el.name === "website" && v && !/^(https?:\/\/)?[^\s\/]+\.[^\s]{2,}$/i.test(v)) msg = "Enter a web address like company.com, or leave this empty.";
    else if (el.name === "message" && v.length < 10) msg = "Add a little more detail (at least 10 characters).";
    setError(el, msg);
    return !msg;
  }
  form.addEventListener("input", (e) => e.target.getAttribute("aria-invalid") && check(e.target));
  form.addEventListener("change", (e) => e.target.getAttribute("aria-invalid") && check(e.target));

  function fail(message, data) {
    const body = [...data].filter(([k]) => !k.startsWith("_") && k !== "consent").map(([k, v]) => `${k}: ${v}`).join("\n");
    const a = document.createElement("a");
    a.href = "mailto:leadcraftdigitalhq@gmail.com?subject=Website%20enquiry&body=" + encodeURIComponent(body.slice(0, 1500));
    a.textContent = "Email your enquiry instead";
    a.addEventListener("click", () => track("contact_click", { label: "form_fallback" }));
    status.replaceChildren(message + " ", a, ".");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sending || sent) return;
    status.textContent = "";
    const bad = [...form.elements].filter((el) => !check(el));
    if (bad.length) { bad[0].focus(); return; }
    const data = new FormData(form);
    if (data.get("_gotcha")) return; // bot
    data.set("_subject", "New Leadcraft enquiry: " + data.get("business"));
    track("form_submit");
    if (!cfg.FORMSPREE_ID) return fail("Your enquiry was not sent. Online sending isn't set up yet.", data);

    sending = true; button.disabled = true; button.textContent = "Sending your enquiry";
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 20000);
    try {
      const res = await fetch("https://formspree.io/f/" + encodeURIComponent(cfg.FORMSPREE_ID), {
        method: "POST", body: data, headers: { Accept: "application/json" }, signal: abort.signal
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      sent = true;
      track("lead_success", { service: data.get("service"), country: data.get("country") });
      form.hidden = true;
      $("#success").hidden = false;
      $("#success").focus();
    } catch (err) {
      fail(err.name === "AbortError" ? "We couldn't confirm your enquiry was sent." : "Your enquiry was not sent. Check your connection and try again.", data);
    } finally {
      clearTimeout(timer);
      sending = false; button.disabled = false; button.textContent = label;
    }
  });
})();
