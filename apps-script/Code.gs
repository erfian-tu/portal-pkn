/**
 * BACKEND API Portal PKN (Google Apps Script)
 * Deploy: Deploy > New deployment > Web app
 *   Execute as: Me | Who has access: Anyone
 * Akun login disimpan di Script Properties (bukan di kode / GitHub).
 */
var SHEET_NAME = 'Mahasiswa PKN 2026/2027';
var SPREADSHEET_ID = ''; // Isi ID spreadsheet jika script ini standalone (bukan dibuat dari dalam Sheet)

// Jalankan SEKALI dari editor, lalu ganti password sesuai keinginan.
function setupAccounts() {
  PropertiesService.getScriptProperties().setProperties({
    KAPRODI_USER: 'kaprodi_ab', KAPRODI_PASS: 'GANTI_PASSWORD_KAPRODI',
    DOSEN_USER:   'dosen_ab',   DOSEN_PASS:   'GANTI_PASSWORD_DOSEN',
    TU_USER:      'admin_ab',   TU_PASS:      'GANTI_PASSWORD_TU'
  });
}

function getAccounts_() {
  var p = PropertiesService.getScriptProperties();
  return {
    kaprodi: { user: p.getProperty('KAPRODI_USER'), pass: p.getProperty('KAPRODI_PASS') },
    dosen:   { user: p.getProperty('DOSEN_USER'),   pass: p.getProperty('DOSEN_PASS') },
    tu:      { user: p.getProperty('TU_USER'),      pass: p.getProperty('TU_PASS') }
  };
}

function checkAuth_(auth, allowedRoles) {
  if (!auth || allowedRoles.indexOf(auth.role) === -1) throw new Error('Akses ditolak.');
  var t = getAccounts_()[auth.role];
  if (!t || !t.user || String(auth.username).trim() !== t.user || String(auth.password).trim() !== t.pass) {
    throw new Error('Akses ditolak.');
  }
}

function doGet() {
  return json_({ ok: true, result: 'Portal PKN API aktif' });
}

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var a = req.args || [];
    var result;
    switch (req.fn) {
      case 'verifyLogin':        result = verifyLogin(a[0], a[1], a[2]); break;
      case 'getDataByNIM':       result = getDataByNIM(a[0]); break;
      case 'getAllMahasiswa':    result = getAllMahasiswa(); break;
      case 'updateJadwalUjian':
        checkAuth_(req.auth, ['kaprodi', 'tu']);
        result = updateJadwalUjian(a[0], a[1], a[2], a[3], a[4], a[5]); break;
      case 'updateDataAdminTU':
        checkAuth_(req.auth, ['tu']);
        result = updateDataAdminTU(a[0], a[1]); break;
      default: throw new Error('Fungsi tidak dikenal.');
    }
    return json_({ ok: true, result: result });
  } catch (err) {
    return json_({ ok: false, error: err.message });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function getTargetSheet_() {
  var ss = SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('Sheet "' + SHEET_NAME + '" tidak ditemukan.');
  return sheet;
}

function verifyLogin(role, username, password) {
  var t = getAccounts_()[role];
  if (!t) return { success: false, message: 'Peran tidak valid.' };
  if (String(username).trim() === t.user && String(password).trim() === t.pass) return { success: true };
  return { success: false, message: 'Username atau Password salah!' };
}

function mapRow_(r, i) {
  return {
    rowIdx: i + 1,
    no: cleanVal(r[0]), nama: cleanVal(r[1]), nim: cleanVal(r[2]), kelas: cleanVal(r[3]),
    judul: cleanVal(r[4]), tempatMagang: cleanVal(r[8]), lamaMagang: cleanVal(r[10]),
    statusFRS: cleanVal(r[13]), nilaiMK: cleanVal(r[14]), ketNilaiMK: cleanVal(r[15]),
    pembimbing: cleanVal(r[16]), linkSTPem: cleanVal(r[18]), penguji: cleanVal(r[19]),
    hariUjian: cleanVal(r[23]), tanggalUjian: cleanVal(r[24]), waktuUjian: cleanVal(r[25]),
    tempatUjian: cleanVal(r[26]), drivePKN: cleanVal(r[33]), statusUjian: cleanVal(r[35]),
    statusBerkas: cleanVal(r[37]), ketRevisi: cleanVal(r[39]), linkZoom: cleanVal(r[41])
  };
}

function getDataByNIM(nim) {
  var data = getTargetSheet_().getDataRange().getValues();
  var target = String(nim || '').trim();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][2] || '').trim() === target) {
      var o = mapRow_(data[i], i); o.found = true; return o;
    }
  }
  return { found: false };
}

function getAllMahasiswa() {
  var rows = getTargetSheet_().getDataRange().getValues();
  var result = [];
  for (var i = 1; i < rows.length; i++) {
    if (cleanVal(rows[i][1]) !== '') result.push(mapRow_(rows[i], i));
  }
  return result;
}

function validRow_(rowIdx) {
  var r = parseInt(rowIdx, 10);
  var sheet = getTargetSheet_();
  if (!r || r < 2 || r > sheet.getMaxRows()) throw new Error('Baris data mahasiswa tidak valid.');
  return { r: r, sheet: sheet };
}

function updateJadwalUjian(rowIdx, hari, tanggal, waktu, tempat, penguji) {
  var v = validRow_(rowIdx);
  v.sheet.getRange(v.r, 20).setValue(cleanInput(penguji));
  v.sheet.getRange(v.r, 24).setValue(cleanInput(hari));
  v.sheet.getRange(v.r, 25).setValue(cleanInput(tanggal));
  v.sheet.getRange(v.r, 26).setValue(cleanInput(waktu));
  v.sheet.getRange(v.r, 27).setValue(cleanInput(tempat));
  SpreadsheetApp.flush();
  return 'Jadwal ujian dan dosen penguji berhasil disimpan!';
}

function updateDataAdminTU(rowIdx, o) {
  var v = validRow_(rowIdx);
  o = o || {};
  var map = { 5: o.judul, 9: o.tempatMagang, 17: o.pembimbing, 20: o.penguji, 24: o.hari,
              25: o.tanggal, 26: o.waktu, 27: o.tempat, 34: o.drivePKN, 36: o.statusUjian,
              38: o.statusBerkas, 40: o.ketRevisi, 42: o.linkZoom };
  for (var col in map) v.sheet.getRange(v.r, Number(col)).setValue(cleanInput(map[col]));
  SpreadsheetApp.flush();
  return 'Seluruh perubahan data mahasiswa berhasil disimpan oleh TU!';
}

function cleanInput(val) { return (val === null || val === undefined) ? '' : String(val).trim(); }

function cleanVal(val) {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) return Utilities.formatDate(val, 'Asia/Jakarta', 'dd MMMM yyyy');
  return String(val).trim();
}
