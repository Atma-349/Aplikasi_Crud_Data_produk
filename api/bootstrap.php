<?php

declare(strict_types=1);

require __DIR__ . '/helpers.php';
require __DIR__ . '/koneksi.php';

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_set_cookie_params([
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

allow_dev_origin();
header('X-Content-Type-Options: nosniff');
