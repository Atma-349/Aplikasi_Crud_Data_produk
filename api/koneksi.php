<?php

declare(strict_types=1);

function db_config(): array
{
    $config = [
        'host' => '127.0.0.1',
        'port' => 3306,
        'nama' => 'db_crud_toko',
        'user' => 'root',
        'sandi' => '',
    ];

    // Kredensial lokal tidak ikut di-commit: buat api/koneksi.local.php bila perlu.
    $lokal = __DIR__ . '/koneksi.local.php';

    if (is_file($lokal)) {
        $tambahan = require $lokal;

        if (is_array($tambahan)) {
            $config = array_merge($config, $tambahan);
        }
    }

    return $config;
}

function db(): PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $config = db_config();
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $config['host'], $config['port'], $config['nama']);

    try {
        $pdo = new PDO($dsn, $config['user'], $config['sandi'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (PDOException $exception) {
        json_error(
            'Database tidak bisa dihubungi. Pastikan MySQL berjalan dan schema.sql sudah diimpor ke database "' . $config['nama'] . '". Detail: ' . $exception->getMessage(),
            500
        );
    }

    return $pdo;
}
