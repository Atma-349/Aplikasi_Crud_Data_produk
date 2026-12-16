-- Skema database aplikasi Catatan Toko
-- Dua tabel: supplier (9 kolom) dan produk (10 kolom, terhubung ke supplier).
-- Jalankan sekali: mysql -u root < schema.sql

CREATE DATABASE IF NOT EXISTS db_crud_toko
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE db_crud_toko;

CREATE TABLE IF NOT EXISTS supplier (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nama VARCHAR(100) NOT NULL,
  kontak_person VARCHAR(100) NOT NULL,
  telepon VARCHAR(20) NOT NULL,
  email VARCHAR(100) NOT NULL,
  alamat VARCHAR(255) NOT NULL,
  kota VARCHAR(60) NOT NULL,
  status ENUM('aktif', 'nonaktif') NOT NULL DEFAULT 'aktif',
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE IF NOT EXISTS produk (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  supplier_id INT UNSIGNED NOT NULL,
  kode_sku VARCHAR(20) NOT NULL,
  nama VARCHAR(120) NOT NULL,
  kategori VARCHAR(60) NOT NULL,
  satuan VARCHAR(20) NOT NULL,
  harga DECIMAL(12, 2) NOT NULL,
  stok INT UNSIGNED NOT NULL,
  deskripsi TEXT NULL,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_produk_sku (kode_sku),
  KEY idx_produk_supplier (supplier_id),
  CONSTRAINT fk_produk_supplier FOREIGN KEY (supplier_id)
    REFERENCES supplier (id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
