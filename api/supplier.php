<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$pdo = db();

if ($method === 'GET') {
    $q = trim((string)($_GET['q'] ?? ''));

    $sql = 'SELECT s.id, s.nama, s.kontak_person, s.telepon, s.email, s.alamat, s.kota, s.status,
                   (SELECT COUNT(*) FROM produk p WHERE p.supplier_id = s.id) AS jumlah_produk
            FROM supplier s';
    $params = [];

    if ($q !== '') {
        $sql .= ' WHERE s.nama LIKE ? OR s.kota LIKE ? OR s.email LIKE ? OR s.kontak_person LIKE ?';
        $like = '%' . $q . '%';
        $params = [$like, $like, $like, $like];
    }

    $sql .= ' ORDER BY s.id DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $data = array_map(static function (array $row): array {
        return [
            'id' => (int)$row['id'],
            'nama' => $row['nama'],
            'kontak_person' => $row['kontak_person'],
            'telepon' => $row['telepon'],
            'email' => $row['email'],
            'alamat' => $row['alamat'],
            'kota' => $row['kota'],
            'status' => $row['status'],
            'jumlah_produk' => (int)$row['jumlah_produk'],
        ];
    }, $stmt->fetchAll());

    $ringkas = $pdo->query("SELECT COUNT(*) AS jumlah, COALESCE(SUM(status = 'nonaktif'), 0) AS nonaktif FROM supplier")->fetch();

    json_response([
        'data' => $data,
        'meta' => [
            'total' => (int)$ringkas['jumlah'],
            'nonaktif' => (int)$ringkas['nonaktif'],
            'tampil' => count($data),
            'q' => $q,
        ],
    ]);
}

if ($method !== 'POST') {
    method_not_allowed();
}

csrf_check();

$aksi = (string)($_POST['aksi'] ?? '');

if ($aksi === 'hapus') {
    $hapusId = (int)($_POST['id'] ?? 0);
    $stmt = $pdo->prepare('SELECT nama FROM supplier WHERE id = ?');
    $stmt->execute([$hapusId]);
    $row = $stmt->fetch();

    if (!$row) {
        json_error('Supplier yang mau dihapus sudah tidak ada.', 404);
    }

    $stmt = $pdo->prepare('SELECT COUNT(*) FROM produk WHERE supplier_id = ?');
    $stmt->execute([$hapusId]);
    $dipakai = (int)$stmt->fetchColumn();

    if ($dipakai > 0) {
        json_error(
            'Supplier "' . $row['nama'] . '" masih dipakai oleh ' . $dipakai . ' produk. Pindahkan atau hapus produknya dulu.',
            409
        );
    }

    $pdo->prepare('DELETE FROM supplier WHERE id = ?')->execute([$hapusId]);
    json_response(['ok' => true, 'message' => 'Supplier "' . $row['nama'] . '" dihapus.']);
}

if ($aksi !== 'simpan') {
    json_error('Aksi tidak dikenal. Gunakan aksi=simpan atau aksi=hapus.', 400);
}

$form = [
    'id' => (int)($_POST['id'] ?? 0),
    'nama' => post('nama'),
    'kontak_person' => post('kontak_person'),
    'telepon' => post('telepon'),
    'email' => post('email'),
    'alamat' => post('alamat'),
    'kota' => post('kota'),
    'status' => post('status'),
];

$errors = [];

if ($form['nama'] === '') {
    $errors['nama'] = 'Nama supplier belum diisi.';
} elseif (mb_strlen($form['nama']) > 100) {
    $errors['nama'] = 'Nama supplier maksimal 100 karakter.';
}

if ($form['kontak_person'] === '') {
    $errors['kontak_person'] = 'Kontak person belum diisi.';
} elseif (mb_strlen($form['kontak_person']) > 100) {
    $errors['kontak_person'] = 'Kontak person maksimal 100 karakter.';
}

if ($form['telepon'] === '') {
    $errors['telepon'] = 'Telepon belum diisi.';
} elseif (!preg_match('/^[0-9+\-\s()]{6,20}$/', $form['telepon'])) {
    $errors['telepon'] = 'Telepon 6 sampai 20 karakter, hanya angka, spasi, +, -, dan tanda kurung.';
}

if ($form['email'] === '') {
    $errors['email'] = 'Email belum diisi.';
} elseif (!filter_var($form['email'], FILTER_VALIDATE_EMAIL) || mb_strlen($form['email']) > 100) {
    $errors['email'] = 'Email tidak valid.';
}

if ($form['alamat'] === '') {
    $errors['alamat'] = 'Alamat belum diisi.';
} elseif (mb_strlen($form['alamat']) > 255) {
    $errors['alamat'] = 'Alamat maksimal 255 karakter.';
}

if ($form['kota'] === '') {
    $errors['kota'] = 'Kota belum diisi.';
} elseif (mb_strlen($form['kota']) > 60) {
    $errors['kota'] = 'Kota maksimal 60 karakter.';
}

if (!in_array($form['status'], ['aktif', 'nonaktif'], true)) {
    $errors['status'] = 'Status harus aktif atau nonaktif.';
}

if ($errors) {
    json_error('Periksa kembali isian form.', 422, $errors);
}

if ($form['id'] > 0) {
    $stmt = $pdo->prepare('SELECT 1 FROM supplier WHERE id = ?');
    $stmt->execute([$form['id']]);

    if ($stmt->fetchColumn() === false) {
        json_error('Supplier yang mau diubah sudah tidak ada.', 404, ['umum' => 'Muat ulang daftar supplier lalu coba lagi.']);
    }

    $stmt = $pdo->prepare(
        'UPDATE supplier SET nama = ?, kontak_person = ?, telepon = ?, email = ?, alamat = ?, kota = ?, status = ? WHERE id = ?'
    );
    $stmt->execute([
        $form['nama'],
        $form['kontak_person'],
        $form['telepon'],
        $form['email'],
        $form['alamat'],
        $form['kota'],
        $form['status'],
        $form['id'],
    ]);

    json_response(['ok' => true, 'id' => $form['id'], 'message' => 'Supplier "' . $form['nama'] . '" diperbarui.']);
}

$stmt = $pdo->prepare(
    'INSERT INTO supplier (nama, kontak_person, telepon, email, alamat, kota, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
);
$stmt->execute([
    $form['nama'],
    $form['kontak_person'],
    $form['telepon'],
    $form['email'],
    $form['alamat'],
    $form['kota'],
    $form['status'],
]);

json_response(['ok' => true, 'id' => (int)$pdo->lastInsertId(), 'message' => 'Supplier "' . $form['nama'] . '" ditambahkan.']);
