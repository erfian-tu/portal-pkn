var globalData = [];
var currentTab = { public: 'ALL', kaprodi: 'ALL', tu: 'ALL' };
var loginModalInstance = null;

var CATS = ['ALL', 'BELUM_FORM', 'BELUM_TEMPAT', 'BELUM_DAFTAR', 'DAFTAR_UJIAN', 'SUDAH_UJIAN'];
var VIEWS = {
  public:  { tbody: 'tbodyPublic',  search: 'searchPublic',  tabs: 'statusTabsPublic',  cols: 8 },
  kaprodi: { tbody: 'tbodyKaprodi', search: 'searchKaprodi', tabs: 'statusTabsKaprodi', cols: 9 },
  tu:      { tbody: 'tbodyTU',      search: 'searchTU',      tabs: 'statusTabsTU',      cols: 9 }
};

/* ---------- Helper keamanan ---------- */
function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function safeUrl(u) {
  u = String(u || '').trim();
  return /^https?:\/\//i.test(u) ? u : '';
}
function errMsg(err) { return (err && err.message) ? err.message : String(err); }

document.addEventListener('DOMContentLoaded', loadHomeSummary);

/* ---------- Beranda ---------- */
function loadHomeSummary() {
  document.getElementById('stat-total').innerText = 'memuat...';
  google.script.run
    .withSuccessHandler(function (data) {
      globalData = Array.isArray(data) ? data : [];
      updateHomeSummaryCards(globalData);
    })
    .withFailureHandler(function (err) {
      document.getElementById('stat-total').innerText = 'gagal memuat';
      console.error(err);
    })
    .getAllMahasiswa();
}

function updateHomeSummaryCards(list) {
  var belumDaftar = 0, daftarUjian = 0, sudahUjian = 0, berkasLengkap = 0;
  list.forEach(function (row) {
    var stUjian = String(row.statusUjian || '').toUpperCase().trim();
    var stBerkas = String(row.statusBerkas || '').toLowerCase().trim();
    if (stUjian.indexOf('SUDAH UJIAN') !== -1) sudahUjian++;
    else if (stUjian === 'DAFTAR UJIAN') daftarUjian++;
    else belumDaftar++;
    if (stBerkas === '1' || stBerkas.indexOf('lengkap') !== -1) berkasLengkap++;
  });
  document.getElementById('stat-total').innerText = list.length;
  document.getElementById('stat-belum-daftar').innerText = belumDaftar;
  document.getElementById('stat-daftar-ujian').innerText = daftarUjian;
  document.getElementById('stat-sudah-ujian').innerText = sudahUjian;
  document.getElementById('stat-berkas-lengkap').innerText = berkasLengkap;
}

function switchView(role) {
  document.getElementById('roleSelectionView').style.display = 'none';
  document.getElementById('backMenuBtn').style.display = 'block';
  document.querySelectorAll('.section-view').forEach(function (el) { el.style.display = 'none'; });
  document.getElementById('view-' + role).style.display = 'block';
}

function showRoleSelection() {
  if (window.apiLogout) window.apiLogout();
  document.getElementById('roleSelectionView').style.display = 'flex';
  document.getElementById('backMenuBtn').style.display = 'none';
  document.querySelectorAll('.section-view').forEach(function (el) { el.style.display = 'none'; });
  loadHomeSummary();
}

/* ---------- Login ---------- */
function openLoginModal(role, roleLabel) {
  document.getElementById('loginTargetRole').value = role;
  document.getElementById('loginRoleTitle').innerText = roleLabel;
  document.getElementById('loginUsername').value = '';
  document.getElementById('loginPassword').value = '';
  document.getElementById('loginError').style.display = 'none';
  loginModalInstance = new bootstrap.Modal(document.getElementById('modalLogin'));
  loginModalInstance.show();
}

function loginResetBtn(btn) {
  btn.disabled = false;
  btn.innerHTML = '<i class="fa-solid fa-right-to-bracket me-1"></i> Masuk';
}
function showLoginError(msg) {
  var el = document.getElementById('loginError');
  el.innerText = msg;
  el.style.display = 'block';
}

function submitLogin() {
  var role = document.getElementById('loginTargetRole').value;
  var user = document.getElementById('loginUsername').value;
  var pass = document.getElementById('loginPassword').value;
  var btn = document.getElementById('btnSubmitLogin');

  if (!user || !pass) { showLoginError('Isi username dan password!'); return; }

  btn.disabled = true;
  btn.innerText = 'Memeriksa...';

  google.script.run
    .withSuccessHandler(function (res) {
      loginResetBtn(btn);
      if (res && res.success) {
        loginModalInstance.hide();
        switchView(role);
        if (role === 'kaprodi' || role === 'tu') loadRekapData();
        else if (role === 'dosen') initDropdownDosen();
      } else {
        showLoginError((res && res.message) ? res.message : 'Login gagal.');
      }
    })
    .withFailureHandler(function (err) {
      loginResetBtn(btn);
      showLoginError('Gagal terhubung ke server: ' + errMsg(err));
    })
    .verifyLogin(role, user, pass);
}

/* ---------- Kategori & badge ---------- */
function checkCategoryUniversal(row, category) {
  var status = String(row.statusUjian || '').toUpperCase().trim();
  var tempat = String(row.tempatMagang || '').toUpperCase().trim();
  if (category === 'ALL') return true;
  if (category === 'BELUM_FORM') return status.indexOf('BELUM MENGISI FORM') !== -1;
  if (category === 'BELUM_TEMPAT') return status.indexOf('BELUM MENGISI FORM') !== -1 || tempat === '' || tempat.indexOf('BELUM MENGISI FORM') !== -1;
  if (category === 'BELUM_DAFTAR') return status === 'BELUM DAFTAR UJIAN';
  if (category === 'DAFTAR_UJIAN') return status === 'DAFTAR UJIAN';
  if (category === 'SUDAH_UJIAN') return status.indexOf('SUDAH UJIAN') !== -1;
  return true;
}

function getBadgeColor(status) {
  var s = String(status || '').toUpperCase();
  if (s.indexOf('SUDAH UJIAN') !== -1) return 'bg-success';
  if (s.indexOf('DAFTAR UJIAN') !== -1) return 'bg-warning text-dark';
  if (s.indexOf('BELUM DAFTAR') !== -1) return 'bg-secondary';
  return 'bg-danger';
}

function getBadgeBerkas(statusBerkas) {
  var s = String(statusBerkas || '').toLowerCase().trim();
  if (s === '1' || s.indexOf('lengkap') !== -1) return '<span class="badge bg-success">berkas lengkap</span>';
  if (s.indexOf('revisi') !== -1 || s.indexOf('kurang') !== -1) return '<span class="badge bg-warning text-dark">berkas Kurang (revisi)</span>';
  if (s.indexOf('belum di cek') !== -1 || s.indexOf('baru masuk') !== -1) return '<span class="badge bg-info text-dark">berkas baru masuk (belum di cek)</span>';
  return '<span class="badge bg-secondary">belum mengumpulkan berkas</span>';
}

function getStatusPriority(status) {
  if (!status) return 4;
  var s = String(status).toUpperCase();
  if (s.indexOf('SUDAH UJIAN') !== -1) return 1;
  if (s.indexOf('DAFTAR UJIAN') !== -1) return 2;
  if (s.indexOf('BELUM DAFTAR') !== -1) return 3;
  return 4;
}

/* ---------- Tabel (public / kaprodi / tu) ---------- */
function updateTabCounters() {
  var prefix = { pub: 1, k: 1, tu: 1 };
  CATS.forEach(function (cat) {
    var count = globalData.filter(function (r) { return checkCategoryUniversal(r, cat); }).length;
    Object.keys(prefix).forEach(function (p) {
      var el = document.getElementById(p + '-count-' + cat);
      if (el) el.innerText = count;
    });
  });
}

function setTabFilter(view, tabName, btn) {
  currentTab[view] = tabName;
  document.querySelectorAll('#' + VIEWS[view].tabs + ' .nav-link').forEach(function (b) { b.classList.remove('active'); });
  btn.classList.add('active');
  renderTable(view);
}
function setTabFilterPublic(t, b) { setTabFilter('public', t, b); }
function setTabFilterKaprodi(t, b) { setTabFilter('kaprodi', t, b); }
function setTabFilterTU(t, b) { setTabFilter('tu', t, b); }

function renderTable(view) {
  var cfg = VIEWS[view];
  var tbody = document.getElementById(cfg.tbody);
  var keyword = String(document.getElementById(cfg.search).value || '').toLowerCase();

  var filtered = globalData.filter(function (row) {
    return checkCategoryUniversal(row, currentTab[view]) &&
      (String(row.nama || '').toLowerCase().indexOf(keyword) !== -1 || String(row.nim || '').indexOf(keyword) !== -1);
  });

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="' + cfg.cols + '" class="text-center py-4 text-muted">Tidak ada data pada kategori ini.</td></tr>';
    return;
  }

  var emptyPeng = view === 'kaprodi' ? '<span class="text-danger">Belum ada</span>' : '-';
  var emptyJadwal = view === 'kaprodi' ? '<span class="text-danger">Belum dijadwalkan</span>' : '-';

  tbody.innerHTML = filtered.map(function (row, idx) {
    var st = row.statusUjian || 'BELUM MENGISI FORM';
    var aksi = '';
    if (view === 'kaprodi') {
      aksi = '<td><button class="btn btn-sm btn-outline-success fw-bold" onclick="openModalKaprodi(' + Number(row.rowIdx) + ')"><i class="fa-solid fa-calendar-plus"></i> Atur</button></td>';
    } else if (view === 'tu') {
      aksi = '<td><button class="btn btn-sm btn-outline-dark mb-1" onclick="openModalTU(' + Number(row.rowIdx) + ')"><i class="fa-solid fa-pen"></i> Edit</button> ' +
             '<button class="btn btn-sm btn-danger mb-1" onclick="cetakBeritaAcara(' + Number(row.rowIdx) + ')"><i class="fa-solid fa-print"></i> Berita Acara</button></td>';
    }
    var jadwal = row.tanggalUjian
      ? esc(row.hariUjian + ', ' + row.tanggalUjian) + '<br>' + esc(row.waktuUjian + ' | ' + row.tempatUjian)
      : emptyJadwal;
    return '<tr>' +
      '<td>' + (idx + 1) + '</td>' +
      '<td><strong>' + esc(row.nama) + '</strong><br><small class="text-muted">' + esc(row.nim) + '</small></td>' +
      '<td>' + esc(row.tempatMagang || '-') + '</td>' +
      '<td><small><strong>Pem:</strong> ' + esc(row.pembimbing || '-') + '<br><strong>Peng:</strong> ' + (row.penguji ? esc(row.penguji) : emptyPeng) + '</small></td>' +
      '<td><small>' + jadwal + '</small></td>' +
      '<td><span class="badge ' + getBadgeColor(st) + '">' + esc(st) + '</span></td>' +
      '<td>' + getBadgeBerkas(row.statusBerkas) + '</td>' +
      '<td><span class="text-danger small fw-bold">' + esc(row.ketRevisi || '-') + '</span></td>' +
      aksi + '</tr>';
  }).join('');
}

function loadGlobalDataPublic() {
  document.getElementById('tbodyPublic').innerHTML = '<tr><td colspan="8" class="text-center py-3 text-muted">Memuat rekap data...</td></tr>';
  google.script.run
    .withSuccessHandler(function (data) {
      globalData = Array.isArray(data) ? data : [];
      updateTabCounters();
      renderTable('public');
    })
    .withFailureHandler(function (err) {
      document.getElementById('tbodyPublic').innerHTML = '<tr><td colspan="8" class="text-center py-3 text-danger">Gagal memuat data: ' + esc(errMsg(err)) + '</td></tr>';
    })
    .getAllMahasiswa();
}

function loadRekapData() {
  google.script.run
    .withSuccessHandler(function (data) {
      globalData = Array.isArray(data) ? data : [];
      globalData.sort(function (a, b) { return getStatusPriority(a.statusUjian) - getStatusPriority(b.statusUjian); });
      updateTabCounters();
      renderTable('kaprodi');
      renderTable('tu');
    })
    .withFailureHandler(function (err) { alert('Gagal memuat data: ' + errMsg(err)); })
    .getAllMahasiswa();
}

/* ---------- Mahasiswa: cek NIM ---------- */
function setLink(id, url) {
  var a = document.getElementById(id), u = safeUrl(url);
  if (u) { a.href = u; a.style.display = 'inline-block'; } else { a.style.display = 'none'; }
}

function searchStudent() {
  var nim = document.getElementById('inputNIM').value.trim();
  if (!nim) { alert('Masukkan NIM terlebih dahulu!'); return; }

  var btn = document.getElementById('btnSearchMhs');
  btn.disabled = true;
  btn.innerText = 'Mencari...';
  var reset = function () { btn.disabled = false; btn.innerText = 'Cek Jadwal & Status'; };

  google.script.run
    .withSuccessHandler(function (data) {
      reset();
      if (data && data.found) {
        var set = function (id, v) { document.getElementById(id).innerText = v; };
        set('resNama', data.nama); set('resNim', data.nim); set('resKelas', data.kelas);
        set('resJudul', data.judul || '-'); set('resTempat', data.tempatMagang || '-');
        set('resLamaMagang', data.lamaMagang || '-'); set('resStatusFRS', data.statusFRS || '-');
        set('resNilaiMK', data.nilaiMK || '-'); set('resKetNilaiMK', data.ketNilaiMK || '-');
        set('resPembimbing', data.pembimbing || '-'); set('resPenguji', data.penguji || 'Menunggu Penentuan');
        set('resJadwal', (data.hariUjian && data.tanggalUjian) ? (data.hariUjian + ', ' + data.tanggalUjian + ' Pukul ' + data.waktuUjian) : 'Jadwal belum ditentukan');
        set('resRuang', data.tempatUjian || '-');
        document.getElementById('resStatusBerkas').innerHTML = getBadgeBerkas(data.statusBerkas);
        set('resKetRevisi', data.ketRevisi || '-');

        var st = String(data.statusUjian || 'PROSES').toUpperCase();
        var badge = document.getElementById('resStatusBadge');
        badge.innerText = st;
        badge.className = 'badge fs-6 ' + getBadgeColor(st);

        setLink('btnST', data.linkSTPem);
        setLink('btnZoom', data.linkZoom);
        document.getElementById('resultContainer').style.display = 'block';
        document.getElementById('notFound').style.display = 'none';
      } else {
        document.getElementById('resultContainer').style.display = 'none';
        document.getElementById('notFound').style.display = 'block';
      }
    })
    .withFailureHandler(function (err) { reset(); alert('Gagal mencari data: ' + errMsg(err)); })
    .getDataByNIM(nim);
}

/* ---------- Kaprodi ---------- */
function populatePengujiDropdown(selectId, currentValue) {
  var select = document.getElementById(selectId);
  if (!select) return;
  var set = new Set();
  globalData.forEach(function (row) {
    if (String(row.pembimbing || '').trim()) set.add(String(row.pembimbing).trim());
    if (String(row.penguji || '').trim()) set.add(String(row.penguji).trim());
  });
  var cur = String(currentValue || '').trim();
  if (cur) set.add(cur);

  select.innerHTML = '<option value="">-- Pilih Dosen Penguji --</option>';
  Array.from(set).sort().forEach(function (nama) {
    var opt = document.createElement('option');
    opt.value = nama; opt.text = nama;
    if (nama === cur) opt.selected = true;
    select.appendChild(opt);
  });
}

function openModalKaprodi(rowIdx) {
  var mhs = globalData.find(function (x) { return x.rowIdx === rowIdx; });
  if (!mhs) return;
  document.getElementById('kapRowIdx').value = mhs.rowIdx;
  document.getElementById('kapNamaMhs').value = mhs.nama + ' (' + mhs.nim + ')';
  populatePengujiDropdown('kapPenguji', mhs.penguji || '');
  document.getElementById('kapHari').value = mhs.hariUjian || '';
  document.getElementById('kapTanggal').value = mhs.tanggalUjian || '';
  document.getElementById('kapWaktu').value = mhs.waktuUjian || '';
  document.getElementById('kapTempat').value = mhs.tempatUjian || '';
  new bootstrap.Modal(document.getElementById('modalJadwalKaprodi')).show();
}

function saveJadwalKaprodi() {
  var btn = document.getElementById('btnSaveKaprodi');
  btn.disabled = true; btn.innerText = 'Menyimpan...';
  var reset = function () { btn.disabled = false; btn.innerText = 'Simpan Jadwal'; };

  google.script.run
    .withSuccessHandler(function (msg) {
      reset();
      alert(msg);
      bootstrap.Modal.getInstance(document.getElementById('modalJadwalKaprodi')).hide();
      loadRekapData();
    })
    .withFailureHandler(function (err) { reset(); alert('Gagal menyimpan jadwal: ' + errMsg(err)); })
    .updateJadwalUjian(
      parseInt(document.getElementById('kapRowIdx').value, 10),
      document.getElementById('kapHari').value,
      document.getElementById('kapTanggal').value,
      document.getElementById('kapWaktu').value,
      document.getElementById('kapTempat').value,
      document.getElementById('kapPenguji').value
    );
}

function openRekapDosenModal() {
  var map = {};
  globalData.forEach(function (row) {
    if (row.pembimbing) { (map[row.pembimbing] = map[row.pembimbing] || { pem: 0, peng: 0 }).pem++; }
    if (row.penguji) { (map[row.penguji] = map[row.penguji] || { pem: 0, peng: 0 }).peng++; }
  });
  var i = 1;
  document.getElementById('tbodyRekapDosen').innerHTML = Object.keys(map).map(function (d) {
    return '<tr><td>' + (i++) + '</td><td>' + esc(d) + '</td><td class="text-center fw-bold">' + map[d].pem + '</td><td class="text-center fw-bold">' + map[d].peng + '</td></tr>';
  }).join('');
  new bootstrap.Modal(document.getElementById('modalRekapDosen')).show();
}

/* ---------- Dosen ---------- */
function initDropdownDosen() {
  var select = document.getElementById('selectDosen');
  select.innerHTML = '<option value="">-- Memuat daftar nama dosen... --</option>';

  google.script.run
    .withSuccessHandler(function (data) {
      globalData = Array.isArray(data) ? data : [];
      var set = new Set();
      globalData.forEach(function (row) {
        if (String(row.pembimbing || '').trim()) set.add(String(row.pembimbing).trim());
        if (String(row.penguji || '').trim()) set.add(String(row.penguji).trim());
      });
      select.innerHTML = '<option value="">-- Pilih Nama Dosen --</option>';
      Array.from(set).sort().forEach(function (nama) {
        var opt = document.createElement('option');
        opt.value = nama; opt.text = nama;
        select.appendChild(opt);
      });
    })
    .withFailureHandler(function (err) {
      select.innerHTML = '<option value="">Gagal memuat: ' + esc(errMsg(err)) + '</option>';
    })
    .getAllMahasiswa();
}

function filterDosen() {
  var selected = document.getElementById('selectDosen').value;
  var tbody = document.getElementById('tbodyDosen');

  if (!selected) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">Silakan pilih nama dosen pada pilihan di atas.</td></tr>';
    return;
  }
  var filtered = globalData.filter(function (row) {
    return String(row.pembimbing || '').trim() === selected || String(row.penguji || '').trim() === selected;
  });
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">Tidak ada data mahasiswa untuk dosen tersebut.</td></tr>';
    return;
  }
  tbody.innerHTML = filtered.map(function (row) {
    var peran = [];
    if (String(row.pembimbing || '').trim() === selected) peran.push('Pembimbing');
    if (String(row.penguji || '').trim() === selected) peran.push('Penguji');
    var st = row.statusUjian || 'PROSES';
    var st_url = safeUrl(row.linkSTPem);
    return '<tr>' +
      '<td class="fw-bold">' + esc(row.nama) + '</td>' +
      '<td>' + esc(row.nim) + '</td>' +
      '<td><span class="badge bg-info text-dark">' + peran.join(' &amp; ') + '</span></td>' +
      '<td>' + esc(row.judul || '-') + '</td>' +
      '<td>' + (row.tanggalUjian ? esc(row.hariUjian + ', ' + row.tanggalUjian + ' (' + row.waktuUjian + ') - ' + row.tempatUjian) : 'Belum dijadwalkan') + '</td>' +
      '<td><span class="badge ' + getBadgeColor(st) + '">' + esc(st) + '</span></td>' +
      '<td>' + (st_url ? '<a href="' + esc(st_url) + '" target="_blank" rel="noopener" class="btn btn-sm btn-danger"><i class="fa-solid fa-file-pdf"></i> ST</a>' : '-') + '</td>' +
      '</tr>';
  }).join('');
}

/* ---------- Admin TU ---------- */
function openModalTU(rowIdx) {
  var mhs = globalData.find(function (x) { return x.rowIdx === rowIdx; });
  if (!mhs) return;
  var v = function (id, val) { document.getElementById(id).value = val; };
  v('tuRowIdx', mhs.rowIdx);
  v('tuNamaMhs', mhs.nama + ' (' + mhs.nim + ')');
  v('tuJudul', mhs.judul || '');
  v('tuTempatMagang', mhs.tempatMagang || '');
  v('tuStatusUjian', mhs.statusUjian || 'BELUM DAFTAR UJIAN');
  v('tuStatusBerkas', mhs.statusBerkas || 'belum mengumpulkan berkas');
  v('tuKetRevisi', mhs.ketRevisi || '');
  v('tuPembimbing', mhs.pembimbing || '');
  populatePengujiDropdown('tuPenguji', mhs.penguji || '');
  v('tuHari', mhs.hariUjian || '');
  v('tuTanggal', mhs.tanggalUjian || '');
  v('tuWaktu', mhs.waktuUjian || '');
  v('tuRuang', mhs.tempatUjian || '');
  v('tuDrivePKN', mhs.drivePKN || '');
  v('tuZoom', mhs.linkZoom || '');
  new bootstrap.Modal(document.getElementById('modalEditTU')).show();
}

function saveAdminTU() {
  var btn = document.getElementById('btnSaveTU');
  btn.disabled = true; btn.innerText = 'Menyimpan...';
  var reset = function () { btn.disabled = false; btn.innerText = 'Simpan Semua Perubahan'; };
  var g = function (id) { return document.getElementById(id).value; };

  var payload = {
    judul: g('tuJudul'), tempatMagang: g('tuTempatMagang'), statusUjian: g('tuStatusUjian'),
    statusBerkas: g('tuStatusBerkas'), ketRevisi: g('tuKetRevisi'), pembimbing: g('tuPembimbing'),
    penguji: g('tuPenguji'), hari: g('tuHari'), tanggal: g('tuTanggal'), waktu: g('tuWaktu'),
    tempat: g('tuRuang'), drivePKN: g('tuDrivePKN'), linkZoom: g('tuZoom')
  };

  google.script.run
    .withSuccessHandler(function (msg) {
      reset();
      alert(msg);
      bootstrap.Modal.getInstance(document.getElementById('modalEditTU')).hide();
      loadRekapData();
    })
    .withFailureHandler(function (err) { reset(); alert('Gagal menyimpan data TU: ' + errMsg(err)); })
    .updateDataAdminTU(parseInt(g('tuRowIdx'), 10), payload);
}

function cetakBeritaAcara(rowIdx) {
  var mhs = globalData.find(function (x) { return x.rowIdx === rowIdx; });
  if (!mhs) return;
  var blank = '( .................................... )';
  var set = function (id, v) { document.getElementById(id).innerText = v; };
  var tgl = mhs.tanggalUjian || '........................';
  var judul = mhs.judul || '-', pem = mhs.pembimbing || '-', peng = mhs.penguji || '-';

  ['baTanggal', 'baTglTtd', 'baTglTtd2', 'baTglTtd3'].forEach(function (id) { set(id, tgl); });
  ['baNama', 'baNama2', 'baNama3', 'baNama4'].forEach(function (id) { set(id, mhs.nama); });
  ['baNim', 'baNim2', 'baNim4'].forEach(function (id) { set(id, mhs.nim); });
  ['baJudul', 'baJudul2', 'baJudul3', 'baJudul4'].forEach(function (id) { set(id, judul); });
  set('baPenguji', peng);
  ['baPembimbing', 'baPembimbing2'].forEach(function (id) { set(id, pem); });
  ['baTtdPembimbing', 'baTtdPembimbing2'].forEach(function (id) { set(id, mhs.pembimbing || blank); });
  set('baTtdPenguji', mhs.penguji || blank);

  window.print();
}
