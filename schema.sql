CREATE DATABASE IF NOT EXISTS box_management;
USE box_management;

-- 1. Boxes Table (General Record)
CREATE TABLE IF NOT EXISTS boxes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    box_no VARCHAR(50) NOT NULL,
    dept VARCHAR(100),
    box_date DATE,
    note TEXT,
    
    -- New Fields
    org_id VARCHAR(50),
    org_name VARCHAR(255),
    doc_year VARCHAR(10),
    retention VARCHAR(10),
    destroy_year VARCHAR(10),

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Pending Shipments Table (Active Items)
CREATE TABLE IF NOT EXISTS pending_shipments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    box_no VARCHAR(50) NOT NULL,
    dept VARCHAR(100),
    ship_date DATE,
    note TEXT,
    
    -- New Fields (Added in recent update)
    org_id VARCHAR(50),
    org_name VARCHAR(255),
    doc_year VARCHAR(10),
    retention VARCHAR(10),
    destroy_year VARCHAR(10),

    status VARCHAR(20) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Shipped History Table (Archived/Confirmed Items)
CREATE TABLE IF NOT EXISTS shipped_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    box_no VARCHAR(50) NOT NULL,
    dept VARCHAR(100),
    ship_date DATE,
    note TEXT,
    
    -- New Fields
    org_id VARCHAR(50),
    org_name VARCHAR(255),
    doc_year VARCHAR(10),
    retention VARCHAR(10),
    destroy_year VARCHAR(10),

    confirmed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Box Details (Sub-items)
CREATE TABLE IF NOT EXISTS box_details (
    id INT AUTO_INCREMENT PRIMARY KEY,
    box_id INT, -- logical link
    box_no VARCHAR(50),
    description TEXT,
    note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Attachments
CREATE TABLE IF NOT EXISTS attachments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    box_no VARCHAR(50),
    file_name VARCHAR(255),
    file_type VARCHAR(100),
    file_data LONGTEXT,
    description TEXT, -- Added in v2
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
