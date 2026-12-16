// ==========================================================
// Malwina i Kuba – skrypty strony
// Całość działa w przeglądarce gościa; jedynie formularz RSVP
// rozmawia z Google Apps Script (adres w js/config.js).
// ==========================================================

const config = window.WEDDING;

// Tryb demo (bez zapisu) tylko przy podglądzie na własnym komputerze / w domowej sieci.
// Na prawdziwej stronie brak adresu skryptu to błąd: formularz pokaże komunikat,
// zamiast udawać, że zapisał odpowiedź.
const IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|)$/.test(location.hostname);
const DEMO = !config.appsScriptUrl && IS_LOCAL;

function requireBackend() {
  if (!config.appsScriptUrl) throw new Error("Brak appsScriptUrl w js/config.js – formularz nie ma gdzie zapisać odpowiedzi");
}

// ---------- Odliczanie ----------
function startCountdown() {
  const el = document.getElementById("countdown");
  const target = new Date(config.date).getTime();
  const units = {
    days: el.querySelector('[data-unit="days"]'),
    hours: el.querySelector('[data-unit="hours"]'),
    minutes: el.querySelector('[data-unit="minutes"]'),
    seconds: el.querySelector('[data-unit="seconds"]'),
  };
  const daysLabel = el.querySelector('[data-label="days"]');

  function tick() {
    const diff = target - Date.now();
    if (diff <= 0) {
      el.classList.add("countdown--done");
      el.textContent = "Już jesteśmy po słowie „tak” ♥";
      clearInterval(timer);
      return;
    }
    const s = Math.floor(diff / 1000);
    const days = Math.floor(s / 86400);
    units.days.textContent = days;
    units.hours.textContent = String(Math.floor((s % 86400) / 3600)).padStart(2, "0");
    units.minutes.textContent = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    units.seconds.textContent = String(s % 60).padStart(2, "0");
    daysLabel.textContent = days === 1 ? "dzień" : "dni";
  }

  const timer = setInterval(tick, 1000);
  tick();
}

// ---------- Dodaj do kalendarza ----------
function setupCalendar() {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Ślub Malwiny i Kuby",
    dates: "20270709T130000Z/20270710T020000Z", // 15:00–04:00 czasu polskiego
    location: "Skansen Wsi Kieleckiej, Tokarnia",
    details: "Ślub o 15:00 w kościele na terenie skansenu, potem wesele w Restauracji Wilaneska. Wszystkie informacje: https://malwinaikuba.pl",
  });
  document.getElementById("google-calendar-link").href =
    "https://calendar.google.com/calendar/render?" + params;

  const toggle = document.getElementById("calendar-toggle");
  const options = document.getElementById("calendar-options");
  const setOpen = (open) => {
    options.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(options.hidden);
  });
  document.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && setOpen(false));
}

// ---------- Linki do map (wspólne dla całej strony) ----------
// Android: geo: – telefon pokazuje listę zainstalowanych aplikacji z mapami (OsmAnd, Google Maps, Waze…)
// iPhone/iPad: Apple Maps (wbudowane). Komputer: Google Maps.
// iPadOS udaje Maca, więc rozpoznajemy go po ekranie dotykowym.
const ua = navigator.userAgent;
const isAndroid = /Android/i.test(ua);
const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);

const maps = {
  geo: (lat, lng, label) => `geo:${lat},${lng}?q=${lat},${lng}(${encodeURIComponent(label)})`,
  googlePin: (lat, lng) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
  googleRoute: (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
  applePin: (lat, lng, label) => `https://maps.apple.com/?ll=${lat},${lng}&q=${encodeURIComponent(label)}`,
  appleRoute: (lat, lng) => `https://maps.apple.com/?daddr=${lat},${lng}`,
  osmRoute: (lat, lng) => `https://www.openstreetmap.org/directions?route=%3B${lat}%2C${lng}`,
};

function makeMapLink(a, url) {
  a.href = url;
  // geo: otwiera aplikację, więc nie potrzebuje nowej karty
  if (!isAndroid) {
    a.target = "_blank";
    a.rel = "noopener";
  }
}

// ---------- Atrakcje: każda pozycja to punkt z naszej mapy (data-geo="szer,dł") ----------
function setupMapsLinks() {
  const pin = isAndroid ? maps.geo : isIOS ? maps.applePin : maps.googlePin;
  document.querySelectorAll("a[data-geo]").forEach((a) => {
    const [lat, lng] = a.dataset.geo.split(",");
    makeMapLink(a, pin(lat, lng, a.dataset.label || a.textContent.trim()));
  });
}

// ---------- Mapka: przyciski „Dojazd” + podświetlanie miejsc ----------
function setupPlaces() {
  const routes = isAndroid
    ? { "Otwórz w aplikacji z mapami": maps.geo }
    : isIOS
      ? { "Apple Maps": maps.appleRoute, "Google Maps": maps.googleRoute }
      : { Google: maps.googleRoute, Apple: maps.appleRoute, OSM: maps.osmRoute };

  document.querySelectorAll(".directions[data-lat]").forEach((row) => {
    const { lat, lng, label } = row.dataset;
    if (isAndroid) row.firstChild.remove(); // bez „Nawiguj:” przed jednym przyciskiem
    for (const [name, url] of Object.entries(routes)) {
      const a = document.createElement("a");
      makeMapLink(a, url(lat, lng, label));
      a.textContent = name;
      row.append(a);
    }
  });

  // „nr 4 na mapce” → przewija do mapki i na chwilę podświetla dane miejsce
  document.querySelectorAll("a.tag[data-place]").forEach((tag) => {
    tag.addEventListener("click", () => {
      const li = document.querySelector(`.legend li[data-place="${tag.dataset.place}"]`);
      li.classList.add("is-highlighted");
      clearTimeout(li.highlightTimer);
      li.highlightTimer = setTimeout(() => li.classList.remove("is-highlighted"), 3000);
    });
  });
}

// ---------- Jasny / ciemny motyw ----------
// Motyw ustawia już skrypt w <head> (zapamiętany wybór albo ustawienie systemu).
// Tu: przycisk w menu, zapamiętanie wyboru i reagowanie na zmianę ustawienia systemu.
function setupTheme() {
  const root = document.documentElement;
  const button = document.getElementById("theme-toggle");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const system = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;

  function apply(theme) {
    root.dataset.theme = theme;
    const label = theme === "dark" ? "Włącz jasny motyw" : "Włącz ciemny motyw";
    button.setAttribute("aria-label", label);
    button.title = label;
    // kolor paska przeglądarki na telefonie = tło strony
    if (themeColor) themeColor.content = getComputedStyle(root).getPropertyValue("--cream").trim();
  }

  function saved() {
    try { return localStorage.getItem("theme"); } catch { return null; }
  }

  apply(root.dataset.theme === "dark" ? "dark" : "light");

  button.addEventListener("click", () => {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    apply(theme);
    try { localStorage.setItem("theme", theme); } catch {}
  });

  // Dopóki gość nie wybrał sam, motyw podąża za ustawieniem systemu (np. automatyczny tryb nocny)
  system?.addEventListener?.("change", (e) => {
    if (saved() !== "dark" && saved() !== "light") apply(e.matches ? "dark" : "light");
  });
}

// ---------- Podświetlanie aktywnej sekcji w menu + animacje ----------
function setupScrollEffects() {
  const nav = document.querySelector(".nav__links");
  const links = [...nav.querySelectorAll("a")];

  // Menu może zawinąć się do 2 rzędów – wtedy jest wyższe. Przy przejściu do sekcji
  // strona zostawia u góry tyle miejsca, ile menu naprawdę zajmuje (CSS: scroll-padding-top).
  const navBar = document.querySelector(".nav");
  const syncNavOffset = () =>
    document.documentElement.style.setProperty("--nav-offset", navBar.offsetHeight + "px");
  syncNavOffset();
  if ("ResizeObserver" in window) new ResizeObserver(syncNavOffset).observe(navBar);
  else window.addEventListener("resize", syncNavOffset);

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) => {
          const active = a.getAttribute("href") === "#" + entry.target.id;
          a.classList.toggle("is-active", active);
        });
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  document.querySelectorAll("main section[id]").forEach((s) => sectionObserver.observe(s));

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px" }
  );
  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));
}

// ==========================================================
// RSVP
// ==========================================================
const rsvp = {
  form: document.getElementById("rsvp-form"),
  list: document.getElementById("guest-list"),
  template: document.getElementById("guest-template"),
  addButton: document.getElementById("add-guest"),
  status: document.getElementById("rsvp-status"),
  notice: document.getElementById("rsvp-notice"),
  invitationId: "",
  counter: 0,
};

// Kod z QR: malwinaikuba.pl/?g=k7p2qx
function getInvitationId() {
  const id = new URLSearchParams(location.search).get("g") || "";
  return /^[a-z0-9]{4,16}$/i.test(id) ? id.toLowerCase() : "";
}

// „Anna Nowak”, „Piotr Nowak” → „Anna i Piotr”
function joinFirstNames(guests) {
  const names = guests.map((g) => g.name.trim().split(/\s+/)[0]);
  return names.length > 1 ? names.slice(0, -1).join(", ") + " i " + names.at(-1) : names[0];
}

function showNotice(text) {
  rsvp.notice.textContent = text;
  rsvp.notice.hidden = !text;
}

function addGuest(guest = {}, { fixedName = false } = {}) {
  const n = rsvp.counter++;
  const node = rsvp.template.content.firstElementChild.cloneNode(true);
  const nameInput = node.querySelector(".guest__name");

  // Każda osoba potrzebuje własnych nazw grup radio
  node.querySelectorAll(".guest__attending").forEach((r) => (r.name = "attending-" + n));
  node.querySelectorAll(".guest__hotel").forEach((r) => (r.name = "hotel-" + n));

  if (fixedName) {
    // Zaproszenie z QR: imię znamy, więc pokazujemy je jako nagłówek
    node.querySelector(".guest__title").textContent = guest.name;
    node.querySelector(".guest__name-field").remove();
    node.dataset.name = guest.name;
    node.querySelector(".guest__remove").remove();
  } else {
    nameInput.id = "guest-name-" + n;
    nameInput.value = guest.name || "";
    node.querySelector(".guest__remove").addEventListener("click", () => {
      node.remove();
      renumberGuests();
    });
  }

  // Wcześniejsza odpowiedź (jeśli gość już wypełniał formularz)
  if (guest.attending) node.querySelector(`.guest__attending[value="${guest.attending}"]`).checked = true;
  if (guest.hotel) node.querySelector(`.guest__hotel[value="${guest.hotel}"]`).checked = true;
  if (guest.diet) node.querySelector(".guest__diet").value = guest.diet;
  if (guest.allergies) node.querySelector(".guest__allergies").value = guest.allergies;
  node.dataset.attending = guest.attending || "";

  node.addEventListener("change", (e) => {
    if (e.target.classList.contains("guest__attending")) {
      node.dataset.attending = e.target.value;
      node.querySelector(".choice").closest(".field").classList.remove("is-invalid");
    }
  });
  nameInput.addEventListener("input", () => nameInput.classList.remove("is-invalid"));

  rsvp.list.append(node);
  renumberGuests();
  return node;
}

function renumberGuests() {
  const guests = [...rsvp.list.querySelectorAll(".guest")];
  guests.forEach((g, i) => {
    if (g.dataset.name) return;
    g.querySelector(".guest__title").textContent = i === 0 ? "Ty" : "Osoba " + (i + 1);
    // Sama jedna osoba: nagłówek „Ty” niczego nie rozróżnia, więc go nie pokazujemy
    g.querySelector(".guest__legend").hidden = guests.length === 1;
    // Pierwszej osoby w formularzu ręcznym nie da się usunąć
    const remove = g.querySelector(".guest__remove");
    if (remove) remove.hidden = i === 0;
  });
}

function collectForm() {
  let valid = true;
  const guests = [...rsvp.list.querySelectorAll(".guest")].map((node) => {
    const nameInput = node.querySelector(".guest__name");
    const name = node.dataset.name || nameInput.value.trim();
    const attending = node.querySelector(".guest__attending:checked")?.value || "";

    if (!name) {
      nameInput.classList.add("is-invalid");
      valid = false;
    }
    if (!attending) {
      node.querySelector(".choice").closest(".field").classList.add("is-invalid");
      valid = false;
    }
    const coming = attending === "yes";
    return {
      name,
      attending,
      diet: coming ? node.querySelector(".guest__diet").value : "",
      allergies: coming ? node.querySelector(".guest__allergies").value.trim() : "",
      hotel: coming ? node.querySelector(".guest__hotel:checked").value : "",
    };
  });

  return {
    valid,
    data: {
      id: rsvp.invitationId,
      guests,
      message: rsvp.form.message.value.trim(),
      website: rsvp.form.website.value, // pułapka na boty
    },
  };
}

async function callApi(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

// Pobiera dane gościa po kodzie z QR
async function fetchInvitation(id) {
  if (DEMO) {
    if (id !== "demo") return { ok: false };
    return {
      ok: true,
      greeting: "Ania i Piotrek",
      guests: [{ name: "Anna Nowak" }, { name: "Piotr Nowak" }],
    };
  }
  requireBackend();
  return callApi(config.appsScriptUrl + "?action=guest&id=" + encodeURIComponent(id));
}

async function sendRsvp(data) {
  if (DEMO) {
    console.info("[DEMO] Odpowiedź RSVP, która zostałaby wysłana:", data);
    await new Promise((r) => setTimeout(r, 700));
    return { ok: true };
  }
  requireBackend();
  // text/plain zamiast application/json – dzięki temu przeglądarka
  // nie wysyła dodatkowego zapytania CORS, którego Apps Script nie obsługuje
  return callApi(config.appsScriptUrl, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(data),
  });
}

function showThanks(data) {
  const anyoneComing = data.guests.some((g) => g.attending === "yes");
  let text = anyoneComing
    ? "Zapisaliśmy Waszą odpowiedź – nie możemy się doczekać!"
    : "Szkoda, że nie dacie rady – dziękujemy, że daliście znać.";
  text += rsvp.invitationId
    ? " Jeśli coś się zmieni, zeskanujcie ponownie kod z zaproszenia i wyślijcie formularz jeszcze raz."
    : " Jeśli coś się zmieni, po prostu dajcie nam znać.";

  rsvp.form.hidden = true;
  showNotice("");
  document.getElementById("rsvp-thanks-text").textContent = text;
  document.getElementById("rsvp-thanks").hidden = false;
}

async function handleSubmit(e) {
  e.preventDefault();
  rsvp.status.textContent = "";
  rsvp.status.classList.remove("is-error");

  const { valid, data } = collectForm();
  if (!valid) {
    rsvp.status.textContent = "Uzupełnijcie proszę zaznaczone pola.";
    rsvp.status.classList.add("is-error");
    rsvp.form.querySelector(".is-invalid")?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  const button = rsvp.form.querySelector(".submit");
  button.disabled = true;
  rsvp.status.textContent = "Wysyłamy…";

  try {
    const result = await sendRsvp(data);
    if (!result.ok) throw new Error(result.error || "unknown");
    showThanks(data);
  } catch (err) {
    console.error(err);
    rsvp.status.textContent =
      "Nie udało się wysłać odpowiedzi. Spróbujcie ponownie za chwilę albo do nas zadzwońcie – numery telefonu znajdziecie w zaproszeniu.";
    rsvp.status.classList.add("is-error");
  } finally {
    button.disabled = false;
  }
}

function startManualForm() {
  rsvp.invitationId = "";
  rsvp.addButton.hidden = false;
  addGuest();
}

async function setupRsvp() {
  rsvp.addButton.addEventListener("click", () => {
    addGuest().querySelector(".guest__name").focus();
  });
  rsvp.form.addEventListener("submit", handleSubmit);

  // Informacja o terminie
  if (Date.now() > new Date(config.rsvpDeadline).getTime()) {
    document.getElementById("rsvp-intro").innerHTML =
      "Termin potwierdzeń minął, ale jeśli jeszcze nie odpisaliście – formularz nadal działa.";
  }

  const id = getInvitationId();
  if (!id) return startManualForm();

  rsvp.addButton.hidden = true;
  showNotice("Wczytujemy Wasze zaproszenie…");

  try {
    const invitation = await fetchInvitation(id);
    if (!invitation.ok || !invitation.guests?.length) {
      showNotice("Nie znaleźliśmy zaproszenia dla tego kodu – wpiszcie proszę swoje dane poniżej.");
      return startManualForm();
    }

    rsvp.invitationId = id;
    const greeting = invitation.greeting || joinFirstNames(invitation.guests);
    const verb = invitation.guests.length === 1 ? "będziesz" : "będziecie";
    document.getElementById("greeting").textContent = `Cześć ${greeting}! Fajnie, że ${verb} z nami!`;

    invitation.guests.forEach((g) => addGuest(g, { fixedName: true }));
    if (invitation.message) rsvp.form.message.value = invitation.message;

    showNotice(
      invitation.answered
        ? "Mamy już Waszą odpowiedź – możecie ją tu zmienić i wysłać ponownie."
        : ""
    );
  } catch (err) {
    console.error(err);
    showNotice("Nie udało się wczytać zaproszenia – wpiszcie proszę swoje dane poniżej.");
    startManualForm();
  }
}

// ---------- Start ----------
startCountdown();
setupTheme();
setupCalendar();
setupMapsLinks();
setupPlaces();
setupScrollEffects();
setupRsvp();
