(function () {
  const params = new URLSearchParams(window.location.search);
  const q = (params.get('q') || '').trim();

  const panel = document.getElementById('panel-form');
  const form = document.getElementById('form-supplier');
  const formTitle = document.getElementById('form-title');
  const btnSimpan = document.getElementById('btn-simpan');
  const btnBatal = document.getElementById('btn-batal');
  const metaEl = document.getElementById('meta');
  const countEl = document.getElementById('count');
  const stateLoading = document.getElementById('state-loading');
  const stateError = document.getElementById('state-error');
  const errorText = document.getElementById('error-text');
  const btnRetry = document.getElementById('btn-retry');
  const stateEmpty = document.getElementById('state-empty');
  const stateNomatch = document.getElementById('state-nomatch');
  const nomatchKata = document.getElementById('nomatch-kata');
  const tableWrap = document.getElementById('table-wrap');
  const rows = document.getElementById('rows');
  const inputCari = document.getElementById('q');
  const btnHapusFilter = document.getElementById('btn-hapus-filter');
  const tombolTambah = Array.from(document.querySelectorAll('[data-buka-form="tambah"]'));

  let daftar = [];
  let sesi = APP.siapkanSesi();

  inputCari.value = q;
  btnHapusFilter.hidden = q === '';
  nomatchKata.textContent = q;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function status(tampil) {
    stateLoading.hidden = tampil !== 'loading';
    stateError.hidden = tampil !== 'error';
    stateEmpty.hidden = tampil !== 'empty';
    stateNomatch.hidden = tampil !== 'nomatch';
    tableWrap.hidden = tampil !== 'table';
  }

  function bukaPanel(judul, labelTombol) {
    formTitle.textContent = judul;
    btnSimpan.textContent = labelTombol;
    panel.hidden = false;
    form.hidden = false;
    formTitle.focus();
    panel.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function tutupPanel() {
    panel.hidden = true;
    form.reset();
    form.elements.id.value = '0';
    APP.bersihkanError(form);

    const url = new URL(window.location.href);
    if (url.searchParams.has('aksi') || url.searchParams.has('id')) {
      url.searchParams.delete('aksi');
      url.searchParams.delete('id');
      history.replaceState(null, '', url.pathname + url.search);
    }
  }

  function fokusTambah() {
    const terlihat = tombolTambah.find((tombol) => !tombol.closest('[hidden]'));
    if (terlihat) terlihat.focus();
  }

  function bukaTambah() {
    APP.bersihkanError(form);
    form.reset();
    form.elements.id.value = '0';
    bukaPanel('Tambah supplier', 'Simpan supplier');
    form.elements.nama.focus();
  }

  function bukaUbah(id) {
    const supplier = daftar.find((item) => item.id === id);
    if (!supplier) return;

    APP.bersihkanError(form);
    form.elements.id.value = String(supplier.id);
    form.elements.nama.value = supplier.nama;
    form.elements.kontak_person.value = supplier.kontak_person;
    form.elements.telepon.value = supplier.telepon;
    form.elements.email.value = supplier.email;
    form.elements.alamat.value = supplier.alamat;
    form.elements.kota.value = supplier.kota;
    form.elements.status.value = supplier.status;

    bukaPanel('Ubah supplier', 'Simpan perubahan');
    form.elements.nama.focus();
  }

  function barisSupplier(supplier) {
    const tr = document.createElement('tr');

    const utama = el('td', 'cell-main');
    utama.append(el('span', 'cell-title', supplier.nama));
    utama.append(el('span', 'cell-sub', supplier.email));
    utama.append(el('span', 'cell-sub', supplier.alamat));
    tr.append(utama);

    const kontak = el('td', '', supplier.kontak_person);
    kontak.dataset.label = 'Kontak person';
    tr.append(kontak);

    const telepon = el('td', '', supplier.telepon);
    telepon.dataset.label = 'Telepon';
    tr.append(telepon);

    const kota = el('td', '', supplier.kota);
    kota.dataset.label = 'Kota';
    tr.append(kota);

    const statusSel = el('td');
    statusSel.dataset.label = 'Status';
    const aktif = supplier.status === 'aktif';
    statusSel.append(el('span', 'badge ' + (aktif ? 'badge-aktif' : 'badge-nonaktif'), aktif ? 'Aktif' : 'Nonaktif'));
    tr.append(statusSel);

    const produk = el('td', 'num');
    produk.dataset.label = 'Produk';
    if (supplier.jumlah_produk > 0) {
      const tautan = el('a', 'cell-link', supplier.jumlah_produk + ' produk');
      tautan.href = 'index.html?q=' + encodeURIComponent(supplier.nama);
      tautan.setAttribute('aria-label', 'Lihat ' + supplier.jumlah_produk + ' produk dari ' + supplier.nama);
      produk.append(tautan);
    } else {
      produk.append(el('span', 'muted', '0'));
    }
    tr.append(produk);

    const aksi = el('td', 'cell-actions');
    const ubah = el('button', 'btn btn-small', 'Ubah');
    ubah.type = 'button';
    ubah.dataset.ubah = String(supplier.id);
    ubah.setAttribute('aria-label', 'Ubah ' + supplier.nama);
    const hapus = el('button', 'btn btn-small btn-danger', 'Hapus');
    hapus.type = 'button';
    hapus.dataset.hapus = String(supplier.id);
    hapus.setAttribute('aria-label', 'Hapus supplier ' + supplier.nama);
    aksi.append(ubah, hapus);
    tr.append(aksi);

    return tr;
  }

  function gambar(data, meta) {
    daftar = data;
    metaEl.textContent = meta.total + ' supplier, ' + meta.nonaktif + ' nonaktif';
    countEl.textContent = meta.tampil === meta.total
      ? meta.total + ' supplier'
      : meta.tampil + ' dari ' + meta.total + ' supplier';

    if (meta.total === 0) {
      status('empty');
      return;
    }

    if (data.length === 0) {
      status('nomatch');
      return;
    }

    rows.textContent = '';
    data.forEach((supplier) => rows.append(barisSupplier(supplier)));
    status('table');
  }

  async function muat() {
    status('loading');
    metaEl.textContent = 'Memuat ringkasan...';
    countEl.textContent = '';

    try {
      await sesi;
      const hasil = q === '' ? await APP.minta('api/supplier.php') : await APP.minta('api/supplier.php', { q });
      gambar(hasil.data, hasil.meta);
    } catch (error) {
      status('error');
      errorText.textContent = error.message || 'Tidak bisa menghubungi server. Pastikan PHP berjalan.';
    }
  }

  function cobaUlang() {
    sesi = APP.siapkanSesi();
    muat();
  }

  tombolTambah.forEach((tombol) => tombol.addEventListener('click', bukaTambah));

  document.addEventListener('click', (event) => {
    const ubah = event.target.closest('[data-ubah]');
    if (ubah) {
      bukaUbah(Number(ubah.dataset.ubah));
      return;
    }

    const hapus = event.target.closest('[data-hapus]');
    if (hapus) {
      const supplier = daftar.find((item) => item.id === Number(hapus.dataset.hapus));
      if (!supplier) return;

      APP.konfirmasiHapus(supplier.nama).then(async (ya) => {
        if (!ya) return;

        try {
          const hasil = await APP.kirim('api/supplier.php', { aksi: 'hapus', id: supplier.id });
          APP.tampilkanPesan(hasil.message);
          await muat();
        } catch (error) {
          APP.tampilkanPesan(error.message || 'Supplier gagal dihapus.', 'gagal');
        }
      });
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    APP.bersihkanError(form);

    const isian = Object.fromEntries(new FormData(form).entries());
    const label = btnSimpan.textContent;
    btnSimpan.disabled = true;
    btnSimpan.textContent = 'Menyimpan...';

    try {
      const hasil = await APP.kirim('api/supplier.php', Object.assign({}, isian, { aksi: 'simpan' }));
      APP.tampilkanPesan(hasil.message);
      tutupPanel();
      fokusTambah();
      await muat();
    } catch (error) {
      if (error.errors && Object.keys(error.errors).length > 0) {
        APP.tampilkanError(form, error.errors);
      }
      APP.tampilkanPesan(error.message || 'Supplier gagal disimpan.', 'gagal');
    } finally {
      btnSimpan.disabled = false;
      btnSimpan.textContent = label;
    }
  });

  btnBatal.addEventListener('click', () => {
    tutupPanel();
    fokusTambah();
  });

  btnRetry.addEventListener('click', cobaUlang);
  btnHapusFilter.addEventListener('click', () => {
    inputCari.value = '';
  });

  muat().then(() => {
    const aksi = params.get('aksi');
    if (aksi === 'tambah') bukaTambah();
    if (aksi === 'ubah') bukaUbah(Number(params.get('id')));
  });
})();
