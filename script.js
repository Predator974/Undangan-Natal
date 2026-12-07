/* =========================================================
   CONFIG — ubah semua data acara di sini saja.
   Setelah diubah, commit dan push; Vercel deploy ulang otomatis.
   ========================================================= */
const CONFIG = {
  // Nama acara (dipakai di file kalender)
  eventTitle: "Campus Connection Cell BUMI Christmas Celebration",

  // Waktu mulai & selesai. Format: YYYY-MM-DDTHH:MM:SS+zona
  // +08:00 = WITA, +07:00 = WIB, +09:00 = WIT
  eventStart: "2026-12-12T11:30:00+07:00",
  eventEnd: "2026-12-12T14:00:00+07:00",

  // Zona waktu, harus cocok dengan offset di atas
  timeZone: "Asia/Jakarta", // WITA: "Asia/Makassar", WIT: "Asia/Jayapura"
  timeZoneLabel: "WIB",

  // Batas akhir konfirmasi. Setelah lewat, form ditutup otomatis.
  // Kosongkan ("") jika form boleh diisi sampai acara selesai.
  rsvpDeadline: "2026-12-11T23:59:00+07:00",

  // Lokasi
  venueName: "Student Center, lantai 4",
  venueAddress: "", // opsional, misalnya nama kampus dan kota. Kosong = disembunyikan.
  mapsUrl: "https://maps.app.goo.gl/Mvm9hp1xRZt1mEENA",

  // Info tambahan satu baris (dress code, dll.). Kosongkan ("") untuk menyembunyikan.
  extraInfo: "",

  // Kisaran harga kado. Kosongkan ("") untuk menyembunyikan.
  giftBudget: "Rp15.000–Rp25.000",

  // Toko yang direkomendasikan untuk membeli kado
  giftStores: [
    { name: "MR DIY", url: "https://maps.app.goo.gl/6jYwTzvbvYmQFNY56" },
    { name: "Miniso", url: "https://maps.app.goo.gl/zP9HJp7fwYS2CUUL6" },
    { name: "Oh Some", url: "https://maps.app.goo.gl/p1dgyDBRdpSYGiuC9" },
  ],

  // Kontak. Nomor WhatsApp format internasional tanpa + dan spasi.
  contactName: "Admin",
  contactWhatsApp: "6289526266738",

  // URL web app Google Apps Script (lihat README.md). Berakhiran /exec
  appsScriptUrl: "https://script.google.com/macros/s/AKfycbzkfsJ-JGepaxmGvC8WldMEPIzgeJla16oZWBYQhokFdSutxa9BOnmIZLwr_2vMcSk/exec",
};

/* ========================================================= */

(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const start = new Date(CONFIG.eventStart);
  const end = new Date(CONFIG.eventEnd);
  const deadline = CONFIG.rsvpDeadline ? new Date(CONFIG.rsvpDeadline) : end;
  const STORAGE_KEY = `rsvp:${CONFIG.eventStart}`;

  const waLink = (text) =>
    `https://wa.me/${CONFIG.contactWhatsApp}` + (text ? `?text=${encodeURIComponent(text)}` : "");

  const fmt = (opts) => new Intl.DateTimeFormat("id-ID", { timeZone: CONFIG.timeZone, ...opts });
  const dateLong = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const dateShort = fmt({ weekday: "long", day: "numeric", month: "long" });
  const timeFmt = fmt({ hour: "2-digit", minute: "2-digit", hour12: false });
  const motionOK = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

  /* ---------- Isi data dari CONFIG ---------- */
  function fillConfig() {
    const values = {
      date: dateLong.format(start),
      time: `${timeFmt.format(start)}–${timeFmt.format(end)} ${CONFIG.timeZoneLabel}`,
      venueName: CONFIG.venueName,
      venueAddress: CONFIG.venueAddress,
      extraInfo: CONFIG.extraInfo,
      // ⁠ menahan rentang harga di satu baris (tidak terpotong setelah tanda –).
      giftBudget: CONFIG.giftBudget ? `Kisaran harga kado ${CONFIG.giftBudget.replace(/–/g, "–⁠")}.` : "",
      contactName: CONFIG.contactName,
      deadline: CONFIG.rsvpDeadline ? `Konfirmasi kehadiranmu paling lambat ${dateShort.format(deadline)}.` : "",
      deadlineShort: CONFIG.rsvpDeadline ? `Paling lambat ${dateShort.format(deadline)}.` : "",
    };

    $$("[data-config]").forEach((el) => {
      const val = values[el.dataset.config];
      if (val === undefined) return;
      el.textContent = val;
      if (el.hasAttribute("hidden") && val) el.hidden = false;
    });

    const hrefs = { mapsUrl: CONFIG.mapsUrl, contactWa: waLink() };
    $$("[data-config-href]").forEach((el) => {
      const href = hrefs[el.dataset.configHref];
      if (href) el.href = href;
    });

    const list = $("#gift-stores");
    if (list) {
      CONFIG.giftStores.forEach(({ name, url }) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.className = "store";
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener";
        a.innerHTML =
          '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="10" r="2.3"/></svg>';
        const label = document.createElement("span");
        label.textContent = name;
        const hint = document.createElement("span");
        hint.className = "sr-only";
        hint.textContent = ", buka lokasi di Google Maps";
        a.append(label, hint);
        li.append(a);
        list.append(li);
      });
    }
  }

  /* ---------- Hitung mundur ---------- */
  function startCountdown() {
    const box = $("#countdown");
    const done = $("#countdown-done");
    const nums = {};
    $$("[data-unit]", box).forEach((el) => (nums[el.dataset.unit] = el));
    const pad = (n) => String(n).padStart(2, "0");
    let timer;
    let first = true;

    // angka yang berubah turun lembut ke tempatnya
    function setNum(el, value) {
      if (el.textContent === value) return;
      el.textContent = value;
      if (!motionOK || first) return;
      el.classList.remove("tick");
      void el.offsetWidth;
      el.classList.add("tick");
    }

    function tick() {
      const now = Date.now();
      const diff = start - now;

      if (diff <= 0) {
        clearInterval(timer);
        box.hidden = true;
        done.hidden = false;
        done.textContent = now < end
          ? "Acaranya sedang berlangsung. Sampai jumpa di sana!"
          : "Terima kasih sudah merayakan Natal bersama kami.";
        return;
      }

      const s = Math.floor(diff / 1000);
      const d = Math.floor(s / 86400);
      const h = Math.floor((s % 86400) / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;

      setNum(nums.days, String(d));
      setNum(nums.hours, pad(h));
      setNum(nums.minutes, pad(m));
      setNum(nums.seconds, pad(sec));
      box.setAttribute("aria-label", `${d} hari ${h} jam ${m} menit lagi menuju hari acara`);
    }

    tick();
    first = false;
    timer = setInterval(tick, 1000);
  }

  /* ---------- File kalender (.ics) ---------- */
  function icsDate(date) {
    return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  }
  function icsEscape(text) {
    return String(text).replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
  }
  // Lipat baris > 75 oktet sesuai RFC 5545
  function icsFold(line) {
    const enc = new TextEncoder();
    if (enc.encode(line).length <= 75) return line;
    const out = [];
    let current = "";
    for (const ch of line) {
      const limit = out.length === 0 ? 75 : 74;
      if (enc.encode(current + ch).length > limit) {
        out.push(current);
        current = ch;
      } else {
        current += ch;
      }
    }
    out.push(current);
    return out.join("\r\n ");
  }

  function eventText() {
    const location = [CONFIG.venueName, CONFIG.venueAddress].filter(Boolean).join(", ");
    const stores = CONFIG.giftStores.map((s) => s.name).join(", ");
    const description = [
      "Perayaan Natal Campus Connection Cell BUMI.",
      "Bawa nasi dan alat makan sendiri.",
      `Bawa kado${CONFIG.giftBudget ? ` seharga ${CONFIG.giftBudget}` : ""} (rekomendasi toko: ${stores}). Simpan struknya, biaya kado diganti saat acara.`,
      CONFIG.extraInfo,
      CONFIG.mapsUrl ? `Lokasi: ${CONFIG.mapsUrl}` : "",
      `Info: ${CONFIG.contactName}, wa.me/${CONFIG.contactWhatsApp}`,
    ].filter(Boolean).join("\n");
    return { location, description };
  }

  // iPhone, iPad, dan Mac langsung membuka file .ics di aplikasi Kalender.
  // Android dan Windows hanya mengunduhnya, jadi di sana kita buka Google Calendar.
  const isApple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);

  function addToCalendar() {
    if (isApple) downloadIcs();
    else openGoogleCalendar();
  }

  function openGoogleCalendar() {
    const { location, description } = eventText();
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: CONFIG.eventTitle,
      dates: `${icsDate(start)}/${icsDate(end)}`,
      ctz: CONFIG.timeZone,
      location,
      details: description,
    });
    window.open(`https://calendar.google.com/calendar/render?${params}`, "_blank", "noopener");
  }

  function downloadIcs() {
    const { location, description } = eventText();

    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Campus Connection Cell BUMI//Christmas Celebration//ID",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${icsDate(start)}-ccc-bumi-christmas@campusconnection`,
      `DTSTAMP:${icsDate(new Date())}`,
      `DTSTART:${icsDate(start)}`,
      `DTEND:${icsDate(end)}`,
      `SUMMARY:${icsEscape(CONFIG.eventTitle)}`,
      `LOCATION:${icsEscape(location)}`,
      `DESCRIPTION:${icsEscape(description)}`,
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsEscape("Besok Natal CCC BUMI. Siapkan kado, nasi, dan alat makan.")}`,
      "END:VALARM",
      "BEGIN:VALARM",
      "TRIGGER:-PT2H",
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsEscape(CONFIG.eventTitle)}`,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].map(icsFold);

    const blob = new Blob([lines.join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "natal-campus-connection-bumi.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ---------- Penyimpanan di perangkat (mencegah konfirmasi ganda) ---------- */
  const store = {
    read() {
      try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; }
    },
    save(data) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch { /* mode privat: abaikan */ }
    },
  };

  /* ---------- RSVP ---------- */
  // Terima 08…, 628…, +628… ; abaikan spasi, titik, tanda hubung, kurung.
  function normalizeWa(raw) {
    const cleaned = String(raw).replace(/[\s.\-()]/g, "");
    if (!/^(\+62|62|0)8[1-9]\d{6,11}$/.test(cleaned)) return null;
    return "62" + cleaned.replace(/^(\+62|62|0)/, "");
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function initRsvp() {
    const form = $("#rsvp-form");
    const f = form.elements;
    const intro = $(".rsvp__intro");
    const btn = $("#submit-btn");
    const alertBox = $("#form-alert");
    const thanks = $("#thanks");
    const closedBox = $("#rsvp-closed");
    const editBtn = $("#thanks-edit");
    const groupCount = $("#group-count");
    const groupAllergy = $("#group-allergy");
    const countInput = $("#f-count");
    const allergyInput = $("#f-allergy");
    const statusFieldset = $('input[name="status"]').closest("fieldset");
    const btnLabel = btn.textContent;
    const isClosed = () => Date.now() > deadline.getTime();
    let sending = false;
    let previous = store.read();

    function toggle(group, input, show) {
      group.hidden = !show;
      input.disabled = !show;
      if (!show) setError(input, "");
    }

    function setError(el, msg) {
      const errId = el === statusFieldset ? "f-status-err" : `${el.id}-err`;
      const errEl = document.getElementById(errId);
      if (errEl) errEl.textContent = msg;
      if (msg) el.setAttribute("aria-invalid", "true");
      else el.removeAttribute("aria-invalid");
    }

    function syncConditional() {
      toggle(groupCount, countInput, f.status.value === "Hadir");
      toggle(groupAllergy, allergyInput, f.alergi.value === "Ada");
    }

    form.addEventListener("change", (e) => {
      if (e.target.name === "status") setError(statusFieldset, "");
      if (e.target.name === "status" || e.target.name === "alergi") syncConditional();
      if (e.target.name === "alergi" && e.target.value === "Ada") allergyInput.focus();
    });

    // hapus pesan error saat pengguna mulai memperbaiki
    form.addEventListener("input", (e) => {
      if (e.target.getAttribute("aria-invalid") === "true") setError(e.target, "");
    });

    function validate() {
      const errors = [];
      const name = f.nama.value.trim();
      const status = f.status.value;

      if (name.length < 2) errors.push([f.nama, "Tulis namamu, ya."]);

      if (!f.whatsapp.value.trim()) {
        errors.push([f.whatsapp, "Nomor WhatsApp perlu diisi supaya kami bisa menghubungimu."]);
      } else if (!normalizeWa(f.whatsapp.value)) {
        errors.push([f.whatsapp, "Nomor belum sesuai. Gunakan nomor Indonesia yang diawali 08, 62, atau +62."]);
      }

      if (!status) errors.push([statusFieldset, "Pilih salah satu: hadir atau tidak hadir."]);

      if (status === "Hadir") {
        const n = Number(countInput.value);
        if (!Number.isInteger(n) || n < 1 || n > 10) {
          errors.push([countInput, "Isi angka antara 1 dan 10."]);
        }
      }

      if (f.alergi.value === "Ada" && allergyInput.value.trim().length < 2) {
        errors.push([allergyInput, "Sebutkan alergimu supaya kami bisa menyiapkan makanan yang aman."]);
      }

      [f.nama, f.whatsapp, statusFieldset, countInput, allergyInput].forEach((el) => setError(el, ""));
      errors.forEach(([el, msg]) => setError(el, msg));
      return errors;
    }

    function showOnly(panel) {
      [form, intro, thanks, closedBox].forEach((el) => (el.hidden = el !== panel && !(panel === form && el === intro)));
    }

    // fresh = baru saja dikirim; false = dibuka ulang dari perangkat yang sama
    function showThanks(data, fresh) {
      const firstName = data.nama.split(/\s+/)[0];
      const hadir = data.status === "Hadir";
      const people = data.jumlah > 1 ? ` untuk ${data.jumlah} orang` : "";

      $("#thanks-title").textContent = fresh
        ? (hadir ? `Terima kasih, ${firstName}! Sampai jumpa di sana.` : `Terima kasih sudah memberi kabar, ${firstName}.`)
        : `Kamu sudah konfirmasi, ${firstName}.`;

      $("#thanks-text").textContent = hadir
        ? (fresh
            ? `Kehadiranmu${people} sudah kami catat. Simpan tanggalnya di kalender supaya tidak terlewat.`
            : `Kamu tercatat hadir${people}. Sampai jumpa ${dateShort.format(start)}.`)
        : (fresh
            ? "Sayang sekali kamu belum bisa datang. Kami tetap mendoakanmu, dan semoga kita bertemu di pertemuan cell berikutnya."
            : "Kamu tercatat tidak hadir. Kalau rencanamu berubah, ubah konfirmasimu di bawah ini.");

      $("#thanks-calendar").hidden = !hadir;
      editBtn.hidden = isClosed();
      showOnly(thanks);
      if (fresh) {
        thanks.focus();
        setTimeout(() => burstConfetti($(".thanks__star")), 60);
      }
    }

    function prefill(data) {
      f.nama.value = data.nama || "";
      f.whatsapp.value = data.whatsappInput || data.whatsapp || "";
      $$('input[name="status"]', form).forEach((r) => (r.checked = r.value === data.status));
      countInput.value = data.jumlah > 0 ? data.jumlah : 1;
      const adaAlergi = (data.alergi || "").startsWith("Ada");
      $$('input[name="alergi"]', form).forEach((r) => (r.checked = r.value === (adaAlergi ? "Ada" : "Tidak ada")));
      allergyInput.value = adaAlergi ? data.alergi.replace(/^Ada:\s*/, "") : "";
      f.catatan.value = data.catatan || "";
      syncConditional();
    }

    editBtn.addEventListener("click", () => {
      prefill(previous);
      intro.textContent = "Ubah jawabanmu lalu kirim lagi. Kami memakai konfirmasi terbarumu.";
      showOnly(form);
      f.nama.focus();
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (sending) return;
      alertBox.hidden = true;

      const errors = validate();
      if (errors.length) {
        const first = errors[0][0];
        (first === statusFieldset ? first.querySelector("input") : first).focus();
        return;
      }

      const status = f.status.value;
      const data = {
        nama: f.nama.value.trim(),
        whatsapp: normalizeWa(f.whatsapp.value),
        status,
        jumlah: status === "Hadir" ? Number(countInput.value) : 0,
        alergi: f.alergi.value === "Ada" ? `Ada: ${allergyInput.value.trim()}` : "Tidak ada",
        catatan: f.catatan.value.trim(),
        ubah: Boolean(previous),
        website: f.website.value, // honeypot
      };

      // Bot mengisi honeypot: pura-pura berhasil, jangan kirim apa pun.
      if (data.website) {
        showThanks(data, true);
        return;
      }

      sending = true;
      btn.disabled = true;
      btn.textContent = "Mengirim…";
      form.setAttribute("aria-busy", "true");

      try {
        if (!CONFIG.appsScriptUrl) throw new Error("appsScriptUrl belum diisi di CONFIG");

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 20000);
        // text/plain menghindari preflight CORS yang tidak didukung Apps Script
        const res = await fetch(CONFIG.appsScriptUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(data),
          signal: controller.signal,
        });
        clearTimeout(timeout);

        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.ok) throw new Error(json.error || `HTTP ${res.status}`);

        const { website, ubah, ...saved } = data;
        previous = { ...saved, whatsappInput: f.whatsapp.value.trim(), sentAt: new Date().toISOString() };
        store.save(previous);
        showThanks(data, true);
      } catch (err) {
        console.error("RSVP gagal:", err);
        const msg =
          `Halo ${CONFIG.contactName}, saya mau konfirmasi kehadiran Natal CCC BUMI.\n` +
          `Nama: ${data.nama}\nStatus: ${data.status}` +
          (data.status === "Hadir" ? `\nJumlah: ${data.jumlah}` : "") +
          `\nAlergi: ${data.alergi}` +
          (data.catatan ? `\nCatatan: ${data.catatan}` : "");
        alertBox.innerHTML =
          `<p><strong>Konfirmasimu belum terkirim.</strong> Periksa koneksi internet lalu coba kirim sekali lagi.</p>` +
          `<p>Kalau masih gagal, <a href="${waLink(msg)}" target="_blank" rel="noopener">kirim konfirmasi lewat WhatsApp ke ${escapeHtml(CONFIG.contactName)}</a>. Pesannya sudah kami siapkan.</p>`;
        alertBox.hidden = false;
      } finally {
        sending = false;
        btn.disabled = false;
        btn.textContent = btnLabel;
        form.removeAttribute("aria-busy");
      }
    });

    // Keadaan awal
    if (previous) showThanks(previous, false);
    else if (isClosed()) showOnly(closedBox);
  }

  /* ---------- Gerak halus (hanya bila pengguna tidak membatasi animasi) ---------- */
  function initMotion() {
    if (!motionOK) return;
    document.documentElement.classList.add("motion");

    // Butiran emas melayang di hero
    const hero = $(".hero");
    const snow = $("#hero-snow");
    const count = window.innerWidth < 640 ? 16 : 26;
    for (let i = 0; i < count; i++) {
      const f = document.createElement("span");
      const size = 1 + Math.random() * 2.2;
      f.className = "flake";
      f.style.cssText =
        `left:${Math.random() * 100}%;width:${size}px;height:${size}px;` +
        `animation-duration:${10 + Math.random() * 10}s;animation-delay:${-Math.random() * 20}s;` +
        `--drift:${Math.round(Math.random() * 50 - 25)}px;--o:${(0.35 + Math.random() * 0.45).toFixed(2)};` +
        (Math.random() < 0.3 ? "background:var(--ivory);" : "");
      snow.append(f);
    }

    if (!("IntersectionObserver" in window)) return;

    // Hentikan animasi hero saat sudah tidak terlihat (hemat baterai)
    new IntersectionObserver(([entry]) => {
      hero.classList.toggle("is-offscreen", !entry.isIntersecting);
    }).observe(hero);

    // Isi tiap bagian muncul lembut sekali saat masuk layar
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

    $$("main > section .wrap, .footer .wrap").forEach((wrap) => {
      Array.from(wrap.children)
        .filter((el) => !el.matches("#thanks, #rsvp-closed, .hp"))
        .forEach((el, i) => {
          el.classList.add("reveal");
          el.style.transitionDelay = `${Math.min(i, 4) * 90}ms`;
          io.observe(el);
        });
    });
  }

  // Konfeti bintang emas kecil, sekali, dari bintang di pesan terima kasih
  function burstConfetti(origin) {
    if (!motionOK || !origin || !Element.prototype.animate) return;
    const r = origin.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    for (let i = 0; i < 18; i++) {
      const c = document.createElement("span");
      c.className = "confetti" + (i % 3 === 0 ? " confetti--soft" : "");
      c.style.left = `${cx}px`;
      c.style.top = `${cy}px`;
      document.body.append(c);
      const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.4;
      const dist = 60 + Math.random() * 90;
      const scale = 0.6 + Math.random() * 0.8;
      c.animate(
        [
          { transform: `translate(0, 0) scale(${scale}) rotate(0deg)`, opacity: 1 },
          { transform: `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist + 40}px) scale(${scale}) rotate(${Math.random() * 270}deg)`, opacity: 0 },
        ],
        { duration: 1100 + Math.random() * 500, easing: "cubic-bezier(.15, .7, .3, 1)", fill: "forwards" }
      ).onfinish = () => c.remove();
    }
  }

  /* ---------- Mulai ---------- */
  fillConfig();
  initMotion();
  startCountdown();
  initRsvp();
  $$('[data-action="add-calendar"]').forEach((b) => b.addEventListener("click", addToCalendar));
})();
