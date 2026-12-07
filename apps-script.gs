/**
 * RSVP Natal Campus Connection Cell BUMI → Google Sheets
 *
 * Pasang dari Google Sheet: Ekstensi → Apps Script, tempel seluruh file ini,
 * lalu Deploy → Deployment baru → Aplikasi web (Jalankan sebagai: Saya, Akses: Siapa saja).
 * Langkah lengkap ada di README.md.
 */

const SHEET_NAME = 'RSVP';
// Kolom "Kiriman ulang" berisi Ya jika tamu mengubah konfirmasi dari perangkat yang sama.
// Untuk nomor WhatsApp yang sama, pakai baris dengan Timestamp terbaru.
const HEADERS = ['Timestamp', 'Nama', 'WhatsApp', 'Status', 'Jumlah', 'Alergi', 'Catatan', 'Kiriman ulang'];
const VALID_STATUS = ['Hadir', 'Tidak hadir'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000); // cegah dua kiriman menulis baris yang sama

    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // Honeypot terisi = bot. Balas "berhasil" tanpa menyimpan apa pun.
    if (data.website) return json_({ ok: true });

    const nama = text_(data.nama, 80);
    const whatsapp = String(data.whatsapp || '').replace(/\D/g, '');
    const status = String(data.status || '');
    const jumlah = status === 'Hadir' ? Math.min(Math.max(parseInt(data.jumlah, 10) || 1, 1), 10) : 0;
    const alergi = text_(data.alergi, 220) || 'Tidak ada';
    const catatan = text_(data.catatan, 300);

    if (nama.length < 2) return json_({ ok: false, error: 'Nama tidak valid' });
    if (!/^628[1-9]\d{6,11}$/.test(whatsapp)) return json_({ ok: false, error: 'Nomor WhatsApp tidak valid' });
    if (VALID_STATUS.indexOf(status) === -1) return json_({ ok: false, error: 'Status tidak valid' });

    const sheet = getSheet_();
    sheet.appendRow([
      new Date(),
      safe_(nama),
      "'" + whatsapp,   // tanda ' agar disimpan sebagai teks, bukan angka
      status,
      jumlah,
      safe_(alergi),
      safe_(catatan),
      data.ubah ? 'Ya' : '',
    ]);

    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'Gagal menyimpan data' });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

// Buka URL web app di browser untuk memastikan deploy berhasil.
function doGet() {
  return json_({ ok: true, message: 'Endpoint RSVP aktif' });
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function text_(value, max) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

// Cegah teks dibaca sebagai rumus spreadsheet (=, +, -, @).
function safe_(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
