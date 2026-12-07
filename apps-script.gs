/**
 * RSVP Natal Campus Connection Cell BUMI → Google Sheets
 *
 * 1. Isi SPREADSHEET_ID di bawah dengan ID Google Sheet tujuan.
 *    ID ada di URL Sheet: https://docs.google.com/spreadsheets/d/<ID_INI>/edit
 *    (Boleh dikosongkan HANYA jika skrip dibuat dari dalam Sheet: Ekstensi → Apps Script.)
 * 2. Deploy → Deployment baru → Aplikasi web (Jalankan sebagai: Saya, Akses: Siapa saja).
 *    Saat memperbarui kode: Deploy → Kelola deployment → Edit → Versi: Baru (URL tetap sama).
 * 3. Buka URL /exec di browser. Harus muncul {"ok":true,...,"sheet":"RSVP"}.
 * Langkah lengkap ada di README.md.
 */

const SPREADSHEET_ID = '';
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

// Buka URL web app di browser untuk memastikan deploy berhasil DAN Sheet bisa diakses.
function doGet() {
  try {
    const sheet = getSheet_();
    return json_({ ok: true, message: 'Endpoint RSVP aktif', sheet: sheet.getName() });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function getSheet_() {
  const ss = SPREADSHEET_ID
    ? SpreadsheetApp.openById(SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Sheet tidak ditemukan. Isi SPREADSHEET_ID di bagian atas skrip.');
  }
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
