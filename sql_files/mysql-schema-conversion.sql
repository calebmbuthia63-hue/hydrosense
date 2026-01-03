-- MySQL/MariaDB Schema Conversion
-- Converted from PostgreSQL schema for XAMPP use
-- Run this in phpMyAdmin or MySQL command line

-- Create Database
CREATE DATABASE IF NOT EXISTS sewer_sense CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sewer_sense;

-- Schemes Table
CREATE TABLE IF NOT EXISTS schemes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Zones Table
CREATE TABLE IF NOT EXISTS zones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  scheme_id INT,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (scheme_id) REFERENCES schemes(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Customers Table
CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  
  -- Personal Information
  first_name VARCHAR(255) NOT NULL,
  last_name VARCHAR(255) NOT NULL,
  national_id VARCHAR(20) UNIQUE,
  
  -- Contact Information
  primary_phone VARCHAR(20) NOT NULL,
  email VARCHAR(255),
  physical_address TEXT,
  zone_id INT,
  
  -- Customer Category
  customer_type VARCHAR(50) DEFAULT 'individual',
  customer_category VARCHAR(50) DEFAULT 'domestic',
  
  -- Financial Information
  account_number VARCHAR(50) UNIQUE NOT NULL,
  discount_rate DECIMAL(5,2) DEFAULT 0.00,
  
  -- Status and Verification
  registration_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  verification_status VARCHAR(50) DEFAULT 'pending',
  verification_date DATETIME,
  verified_by INT,
  
  -- Additional fields
  language_preference VARCHAR(20) DEFAULT 'en',
  
  -- Audit trail
  created_by INT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE SET NULL,
  INDEX idx_national_id (national_id),
  INDEX idx_primary_phone (primary_phone),
  INDEX idx_account_number (account_number),
  INDEX idx_zone_id (zone_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Notes on Conversion:
-- PostgreSQL SERIAL → MySQL AUTO_INCREMENT
-- PostgreSQL TEXT → MySQL TEXT or VARCHAR(255)
-- PostgreSQL TIMESTAMP → MySQL DATETIME
-- PostgreSQL NUMERIC(5,2) → MySQL DECIMAL(5,2)
-- PostgreSQL serial() → MySQL AUTO_INCREMENT
-- PostgreSQL references() → MySQL FOREIGN KEY

-- To import data:
-- 1. Export from PostgreSQL as CSV
-- 2. Import into MySQL using:
--    LOAD DATA INFILE 'customers.csv' INTO TABLE customers
--    FIELDS TERMINATED BY ',' ENCLOSED BY '"'
--    LINES TERMINATED BY '\n'
--    IGNORE 1 ROWS;

