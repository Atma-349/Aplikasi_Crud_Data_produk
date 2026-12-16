(function () {
  const params = new URLSearchParams(window.location.search);
  const q = (params.get('q') || '').trim();

  const panel = document.getElementById('panel-form');
  const form = document.getElementById('form-produk');
  const formTitle = document.getElementById('form-title');
  const btnSimpan = document.getElementById('btn-simpan');
  const btnBatal = document.getElementById('btn-batal');
  const selectSupplier = document.getElementById('supplier_id');
  const stateNoSupplier = document.getElementById('state-nosupplier');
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
  let suppliers = [];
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

  function isiPilihanSupplier(terpilih) {
    const nilai = terpilih || selectSupplier.value;
    selectSupplier.textContent = '';

    const kosong = el('option', '', 'Pilih supplier');
    kosong.value = '';
    selectSupplier.append(kosong);

    suppliers.forEach((supplier) => {
      const opsi = el('option', '', supplier.status === 'nonaktif' ? supplier.nama + ' (nonaktif)' : supplier.nama);
      opsi.value = String(supplier.id);
      selectSupplier.append(opsi);
    });

    if (nilai) selectSupplier.value = String(nilai);
  }

  function bukaPanel(judul, labelTombol) {
    formTitle.textContent = judul;
    btnSimpan.textContent = labelTombol;
    panel.hidden = false;

    const adaSupplier = suppliers.length > 0;
    stateNoSupplier.hidden = adaSupplier;
    form.hidden = !adaSupplier;

    if (adaSupplier) {
      isiPilihanSupplier();
    }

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
    bukaPanel('Tambah produk', 'Simpan produk');
    if (suppliers.length > 0) selectSupplier.focus();
  }

  function bukaUbah(id) {
    const produk = daftar.find((item) => item.id === id);
    if (!produk) return;

    APP.bersihkanError(form);
    form.elements.id.value = String(produk.id);
    form.elements.supplier_id.value = String(produk.supplier_id);
    form.elements.kode_sku.value = produk.kode_sku;
    form.elements.nama.value = produk.nama;
    form.elements.kategori.value = produk.kategori;
    form.elements.satuan.value = produk.satuan;
    form.elements.harga.value = String(produk.harga);
    form.elements.stok.value = String(produk.stok);
    form.elements.deskripsi.value = produk.deskripsi;

    bukaPanel('Ubah produk', 'Simpan perubahan');
    isiPilihanSupplier(produk.supplier_id);
    form.elements.nama.focus();
  }

  function barisProduk(produk) {
    const tr = document.createElement('tr');

    const utama = el('td', 'cell-main');
    utama.append(el('span', 'cell-title', produk.nama));
    utama.append(el('span', 'cell-sub', 'SKU ' + produk.kode_sku));
    if (produk.deskripsi) utama.append(el('span', 'cell-sub', produk.deskripsi));
    tr.append(utama);

    const kategori = el('td', '', produk.kategori);
    kategori.dataset.label = 'Kategori';
    tr.append(kategori);

    const supplier = el('td', '', produk.supplier_nama);
    supplier.dataset.label = 'Supplier';
    tr.append(supplier);

    const harga = el('td', 'num', APP.formatRupiah(produk.harga));
    harga.dataset.label = 'Harga';
    tr.append(harga);

    const stok = el('td', 'num', produk.stok + ' ' + produk.satuan);
    stok.dataset.label = 'Stok';
    tr.append(stok);

    const aksi = el('td', 'cell-actions');
    const ubah = el('button', 'btn btn-small', 'Ubah');
    ubah.type = 'button';
    ubah.dataset.ubah = String(produk.id);
    ubah.setAttribute('aria-label', 'Ubah ' + produk.nama);
    const hapus = el('button', 'btn btn-small btn-danger', 'Hapus');
    hapus.type = 'button';
    hapus.dataset.hapus = String(produk.id);
    hapus.setAttribute('aria-label', 'Hapus produk ' + produk.nama);
    aksi.append(ubah, hapus);
    tr.append(aksi);

    return tr;
  }

  function gambar(data, meta) {
    daftar = data;
    metaEl.textContent = meta.total + ' produk, nilai stok ' + APP.formatRupiah(meta.nilai_stok);
    countEl.textContent = meta.tampil === meta.total
      ? meta.total + ' produk'
      : meta.tampil + ' dari ' + meta.total + ' produk';

    if (meta.total === 0) {
      status('empty');
      return;
    }

    if (data.length === 0) {
      status('nomatch');
      return;
    }

    rows.textContent = '';
    data.forEach((produk) => rows.append(barisProduk(produk)));
    status('table');
  }

  async function muat() {
    status('loading');
    metaEl.textContent = 'Memuat ringkasan...';
    countEl.textContent = '';

    try {
      await sesi;
      const hasil = q === '' ? await APP.minta('api/produk.php') : await APP.minta('api/produk.php', { q });
      suppliers = hasil.suppliers;
      if (panel.hidden) isiPilihanSupplier();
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
      const produk = daftar.find((item) => item.id === Number(hapus.dataset.hapus));
      if (!produk) return;

      APP.konfirmasiHapus(produk.nama).then(async (ya) => {
        if (!ya) return;

        try {
          const hasil = await APP.kirim('api/produk.php', { aksi: 'hapus', id: produk.id });
          APP.tampilkanPesan(hasil.message);
          await muat();
        } catch (error) {
          APP.tampilkanPesan(error.message || 'Produk gagal dihapus.', 'gagal');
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
      const hasil = await APP.kirim('api/produk.php', Object.assign({}, isian, { aksi: 'simpan' }));
      APP.tampilkanPesan(hasil.message);
      tutupPanel();
      fokusTambah();
      await muat();
    } catch (error) {
      if (error.errors && Object.keys(error.errors).length > 0) {
        APP.tampilkanError(form, error.errors);
      }
      APP.tampilkanPesan(error.message || 'Produk gagal disimpan.', 'gagal');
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
