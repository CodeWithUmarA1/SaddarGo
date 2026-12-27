CREATE DATABASE saddargo_demo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE saddargo_demo;
CREATE TABLE demo_users (
 id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
 role ENUM('customer','partner') NOT NULL,
 display_name VARCHAR(80) NOT NULL
) ENGINE=InnoDB;
INSERT INTO demo_users(id,role,display_name) VALUES(1,'customer','Demo Customer'),(2,'partner','Demo Partner');
CREATE TABLE shopping_requests (
 id VARCHAR(24) PRIMARY KEY, customer_id INT UNSIGNED NOT NULL, partner_id INT UNSIGNED NULL,
 area VARCHAR(100) NOT NULL, market VARCHAR(100) NOT NULL, budget INT UNSIGNED NOT NULL, offered_fee INT UNSIGNED NOT NULL,
 counter_fee INT UNSIGNED NULL, agreed_fee INT UNSIGNED NULL, receipt_total INT UNSIGNED NULL, receipt_note VARCHAR(160) NOT NULL DEFAULT '',
 stage ENUM('open','offered','matched','shopping','purchased','enroute','delivered','cancelled') NOT NULL DEFAULT 'open',
 delivery_pin CHAR(4) NOT NULL, cash_received TINYINT(1) NOT NULL DEFAULT 0,
 rating TINYINT UNSIGNED NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
 INDEX idx_requests_stage(stage), INDEX idx_requests_customer(customer_id), INDEX idx_requests_partner(partner_id),
 FOREIGN KEY(customer_id) REFERENCES demo_users(id), FOREIGN KEY(partner_id) REFERENCES demo_users(id)
) ENGINE=InnoDB;
CREATE TABLE request_items (
 id BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT, request_id VARCHAR(24) NOT NULL,
 name VARCHAR(100) NOT NULL, quantity VARCHAR(40) NOT NULL,
 INDEX idx_items_request(request_id), FOREIGN KEY(request_id) REFERENCES shopping_requests(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE order_messages (
 id CHAR(32) PRIMARY KEY, request_id VARCHAR(24) NOT NULL, sender_id INT UNSIGNED NOT NULL, message VARCHAR(500) NOT NULL,
 created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 INDEX idx_messages_request(request_id,created_at), FOREIGN KEY(request_id) REFERENCES shopping_requests(id) ON DELETE CASCADE,
 FOREIGN KEY(sender_id) REFERENCES demo_users(id)
) ENGINE=InnoDB;

