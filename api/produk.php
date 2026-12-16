<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$pdo = db();

if ($method === 'GET') {
    $q = trim((string)($_GET['q'] ?? ''));

    $sql = 'SELECT p.id, p.supplier_id, p.kode_sku, p.nama, p.kategori, p.satuan, p.harga, p.stok, p.deskripsi, s.nama AS supplier_nama
            FROM produk p
            INNER JOIN supplier s ON s.id = p.supplier_id';
    $params = [];

    if ($q !== '') {
        $sql .= ' WHERE p.nama LIKE ? OR p.kode_sku LIKE ? OR p.kategori LIKE ? OR s.nama LIKE ?';
        $like = '%' . $q . '%';
        $params = [$like, $like, $like, $like];
    }

    $sql .= ' ORDER BY p.id DESC';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    $data = array_map(static function (array $row): array {
        return [
            'id' => (int)$row['id'],
            'supplier_id' => (int)$row['supplier_id'],
            'kode_sku' => $row['kode_sku'],
            'nama' => $row['nama'],
            'kategori' => $row['kategori'],
            'satuan' => $row['satuan'],
            'harga' => (float)$row['harga'],
            'stok' => (int)$row['stok'],
            'deskripsi' => (string)($row['deskripsi'] ?? ''),
            'supplier_nama' => $row['supplier_nama'],
        ];
    }, $stmt->fetchAll());

    $ringkas = $pdo->query('SELECT COUNT(*) AS jumlah, COALESCE(SUM(harga * stok), 0) AS nilai FROM produk')->fetch();
    $supplierRows = $pdo->query('SELECT id, nama, status FROM supplier ORDER BY nama ASC')->fetchAll();

    json_response([
        'data' => $data,
        'suppliers' => array_map(static fn(array $supplier): array => [
            'id' => (int)$supplier['id'],
            'nama' => $supplier['nama'],
            'status' => $supplier['status'],
        ], $supplierRows),
        'meta' => [
            'total' => (int)$ringkas['jumlah'],
            'nilai_stok' => (float)$ringkas['nilai'],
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
    $stmt = $pdo->prepare('SELECT nama FROM produk WHERE id = ?');
    $stmt->execute([$hapusId]);
    $row = $stmt->fetch();

    if (!$row) {
        json_error('Produk yang mau dihapus sudah tidak ada.', 404);
    }

    $pdo->prepare('DELETE FROM produk WHERE id = ?')->execute([$hapusId]);
    json_response(['ok' => true, 'message' => 'Produk "' . $row['nama'] . '" dihapus.']);
}

if ($aksi !== 'simpan') {
    json_error('Aksi tidak dikenal. Gunakan aksi=simpan atau aksi=hapus.', 400);
}

$form = [
    'id' => (int)($_POST['id'] ?? 0),
    'supplier_id' => post('supplier_id'),
    'kode_sku' => strtoupper(post('kode_sku')),
    'nama' => post('nama'),
    'kategori' => post('kategori'),
    'satuan' => post('satuan'),
    'harga' => post('harga'),
    'stok' => post('stok'),
    'deskripsi' => post('deskripsi'),
];

$errors = [];
$supplierId = filter_var($form['supplier_id'], FILTER_VALIDATE_INT);

if ($form['supplier_id'] === '') {
    $errors['supplier_id'] = 'Pilih supplier pemasok produk ini.';
} elseif ($supplierId === false || $supplierId < 1) {
    $errors['supplier_id'] = 'Supplier yang dipilih tidak valid.';
} else {
    $stmt = $pdo->prepare('SELECT 1 FROM supplier WHERE id = ?');
    $stmt->execute([$supplierId]);

    if ($stmt->fetchColumn() === false) {
        $errors['supplier_id'] = 'Supplier yang dipilih tidak ditemukan.';
    }
}

if ($form['kode_sku'] === '') {
    $errors['kode_sku'] = 'Kode SKU belum diisi.';
} elseif (!preg_match('/^[A-Z0-9-]{3,20}$/', $form['kode_sku'])) {
    $errors['kode_sku'] = 'SKU 3 sampai 20 karakter, hanya huruf, angka, dan tanda hubung.';
} else {
    $stmt = $pdo->prepare('SELECT 1 FROM produk WHERE kode_sku = ? AND id <> ?');
    $stmt->execute([$form['kode_sku'], $form['id']]);

    if ($stmt->fetchColumn() !== false) {
        $errors['kode_sku'] = 'SKU ini sudah dipakai produk lain.';
    }
}

if ($form['nama'] === '') {
    $errors['nama'] = 'Nama produk belum diisi.';
} elseif (mb_strlen($form['nama']) > 120) {
    $errors['nama'] = 'Nama produk maksimal 120 karakter.';
}

if ($form['kategori'] === '') {
    $errors['kategori'] = 'Kategori belum diisi.';
} elseif (mb_strlen($form['kategori']) > 60) {
    $errors['kategori'] = 'Kategori maksimal 60 karakter.';
}

if ($form['satuan'] === '') {
    $errors['satuan'] = 'Satuan belum diisi.';
} elseif (mb_strlen($form['satuan']) > 20) {
    $errors['satuan'] = 'Satuan maksimal 20 karakter.';
}

if ($form['harga'] === '') {
    $errors['harga'] = 'Harga belum diisi.';
} elseif (!preg_match('/^\d{1,10}(\.\d{1,2})?$/', $form['harga'])) {
    $errors['harga'] = 'Harga berupa angka tanpa pemisah ribuan, maksimal 2 angka desimal.';
}

if ($form['stok'] === '') {
    $errors['stok'] = 'Stok belum diisi.';
} elseif (!preg_match('/^\d{1,9}$/', $form['stok'])) {
    $errors['stok'] = 'Stok berupa bilangan bulat 0 atau lebih.';
}

if (mb_strlen($form['deskripsi']) > 1000) {
    $errors['deskripsi'] = 'Deskripsi maksimal 1000 karakter.';
}

if ($errors) {
    json_error('Periksa kembali isian form.', 422, $errors);
}

try {
    if ($form['id'] > 0) {
        $stmt = $pdo->prepare('SELECT 1 FROM produk WHERE id = ?');
        $stmt->execute([$form['id']]);

        if ($stmt->fetchColumn() === false) {
            json_error('Produk yang mau diubah sudah tidak ada.', 404, ['umum' => 'Muat ulang daftar produk lalu coba lagi.']);
        }

        $stmt = $pdo->prepare(
            'UPDATE produk SET supplier_id = ?, kode_sku = ?, nama = ?, kategori = ?, satuan = ?, harga = ?, stok = ?, deskripsi = ? WHERE id = ?'
        );
        $stmt->execute([
            $supplierId,
            $form['kode_sku'],
            $form['nama'],
            $form['kategori'],
            $form['satuan'],
            $form['harga'],
            $form['stok'],
            $form['deskripsi'],
            $form['id'],
        ]);

        json_response(['ok' => true, 'id' => $form['id'], 'message' => 'Produk "' . $form['nama'] . '" diperbarui.']);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO produk (supplier_id, kode_sku, nama, kategori, satuan, harga, stok, deskripsi) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $supplierId,
        $form['kode_sku'],
        $form['nama'],
        $form['kategori'],
        $form['satuan'],
        $form['harga'],
        $form['stok'],
        $form['deskripsi'],
    ]);

    json_response(['ok' => true, 'id' => (int)$pdo->lastInsertId(), 'message' => 'Produk "' . $form['nama'] . '" ditambahkan.']);
} catch (PDOException $exception) {
    $mysqlCode = (int)($exception->errorInfo[1] ?? 0);

    if ($mysqlCode === 1062) {
        json_error('SKU ini sudah dipakai produk lain.', 422, ['kode_sku' => 'SKU ini sudah dipakai produk lain.']);
    }

    if ($mysqlCode === 1452) {
        json_error('Supplier yang dipilih sudah tidak ada.', 422, ['supplier_id' => 'Supplier yang dipilih sudah tidak ada.']);
    }

    throw $exception;
}
