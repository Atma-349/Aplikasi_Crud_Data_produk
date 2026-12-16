(function () {
  const API_BASE = window.APP_API_BASE || '';
  const THEME_KEY = 'catatan-toko-tema';
  const rupiah = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  });

  let csrfToken = '';
  let toastTimer = 0;

  class ApiError extends Error {
    constructor(message, errors = {}, status = 0) {
      super(message);
      this.name = 'ApiError';
      this.errors = errors;
      this.status = status;
    }
  }

  async function bacaJson(response) {
    const teks = await response.text();

    try {
      return teks ? JSON.parse(teks) : {};
    } catch (error) {
      throw new ApiError('Respons server tidak bisa dibaca. Periksa log PHP.', {}, response.status);
    }
  }

  async function siapkanSesi() {
    const response = await fetch(API_BASE + 'api/session.php', {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    const data = await bacaJson(response);

    if (!response.ok) {
      throw new ApiError(data.message || 'Sesi tidak bisa dimulai.', {}, response.status);
    }

    csrfToken = data.csrf;
  }

  async function minta(path, params = {}) {
    const url = new URL(API_BASE + path, window.location.href);

    Object.entries(params).forEach(([kunci, nilai]) => {
      if (nilai !== '' && nilai !== null && nilai !== undefined) {
        url.searchParams.set(kunci, nilai);
      }
    });

    const response = await fetch(url, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
    const data = await bacaJson(response);

    if (!response.ok) {
      throw new ApiError(data.message || 'Permintaan gagal.', data.errors || {}, response.status);
    }

    return data;
  }

  async function kirim(path, isian) {
    const body = new URLSearchParams();

    Object.entries(isian).forEach(([kunci, nilai]) => {
      body.append(kunci, nilai === null || nilai === undefined ? '' : String(nilai));
    });

    const response = await fetch(API_BASE + path, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'X-CSRF-Token': csrfToken,
        Accept: 'application/json',
      },
      body,
    });
    const data = await bacaJson(response);

    if (!response.ok) {
      throw new ApiError(data.message || 'Perubahan gagal disimpan.', data.errors || {}, response.status);
    }

    return data;
  }

  function formatRupiah(nilai) {
    return rupiah.format(Number(nilai) || 0);
  }

  function tampilkanPesan(teks, jenis = 'sukses') {
    const toast = document.getElementById('toast');
    if (!toast) return;

    clearTimeout(toastTimer);
    toast.textContent = teks;
    toast.dataset.jenis = jenis;
    toast.hidden = false;

    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 6000);
  }

  function konfirmasiHapus(nama) {
    const dialog = document.getElementById('dialog-hapus');
    const batal = document.getElementById('btn-hapus-batal');
    const ya = document.getElementById('btn-hapus-ya');

    if (!dialog || !batal || !ya) {
      return Promise.resolve(window.confirm(`Hapus "${nama}"?`));
    }

    document.getElementById('hapus-nama').textContent = nama;
    dialog.showModal();
    batal.focus();

    return new Promise((resolve) => {
      let jawaban = false;

      function selesai(hasil) {
        jawaban = hasil;
        dialog.close();
      }

      function onClickYa() {
        selesai(true);
      }

      function onClickBatal() {
        selesai(false);
      }

      function onClose() {
        ya.removeEventListener('click', onClickYa);
        batal.removeEventListener('click', onClickBatal);
        dialog.removeEventListener('close', onClose);
        resolve(jawaban);
      }

      ya.addEventListener('click', onClickYa);
      batal.addEventListener('click', onClickBatal);
      dialog.addEventListener('close', onClose);
    });
  }

  function bersihkanError(form) {
    form.querySelectorAll('.field-error').forEach((pesan) => {
      pesan.textContent = '';
      pesan.hidden = true;
    });
    form.querySelectorAll('[aria-invalid]').forEach((field) => {
      field.removeAttribute('aria-invalid');
    });

    const umum = form.querySelector('.form-error');
    if (umum) {
      umum.textContent = '';
      umum.hidden = true;
    }
  }

  function tampilkanError(form, errors) {
    bersihkanError(form);
    let pertama = null;

    Object.entries(errors).forEach(([kunci, pesan]) => {
      const wadah = form.querySelector(`#err-${kunci}`);

      if (wadah) {
        wadah.textContent = pesan;
        wadah.hidden = false;

        const field = form.querySelector(`[name="${kunci}"]`);
        if (field) {
          field.setAttribute('aria-invalid', 'true');
          if (!pertama) pertama = field;
        }
        return;
      }

      const umum = form.querySelector('.form-error');
      if (umum) {
        umum.textContent = pesan;
        umum.hidden = false;
      }
    });

    if (pertama) pertama.focus();
  }

  function sinkronTema(tema) {
    const tombol = document.getElementById('theme-toggle');
    if (!tombol) return;
    const gelap = tema === 'dark';
    tombol.textContent = gelap ? 'Mode terang' : 'Mode gelap';
    tombol.setAttribute('aria-label', gelap ? 'Ganti ke mode terang' : 'Ganti ke mode gelap');
  }

  sinkronTema(document.documentElement.dataset.theme || 'light');

  const tombolTema = document.getElementById('theme-toggle');
  if (tombolTema) {
    tombolTema.addEventListener('click', () => {
      const berikutnya = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = berikutnya;
      sinkronTema(berikutnya);

      try {
        localStorage.setItem(THEME_KEY, berikutnya);
      } catch (error) {
        // localStorage bisa diblokir; tema tetap berlaku untuk halaman ini.
      }
    });
  }

  window.APP = {
    siapkanSesi,
    minta,
    kirim,
    formatRupiah,
    tampilkanPesan,
    konfirmasiHapus,
    bersihkanError,
    tampilkanError,
  };
})();
