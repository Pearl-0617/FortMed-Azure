-- FortMed Azure database (MySQL 8). For reference and for MySQL Workbench (Database > Reverse Engineer).
-- The Spring Boot app creates these tables by itself (spring.jpa.hibernate.ddl-auto=update),
-- so you only need to run this file if you want to create the tables by hand.
CREATE DATABASE IF NOT EXISTS fortmed_azure CHARACTER SET utf8mb4;
USE fortmed_azure;

CREATE TABLE users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  username VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL,
  active BIT NOT NULL DEFAULT 1
);

CREATE TABLE room_types (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  capacity INT NOT NULL,
  rate_per_night DECIMAL(10,2) NOT NULL,
  description VARCHAR(255)
);

CREATE TABLE rooms (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  room_number VARCHAR(255) NOT NULL UNIQUE,
  room_type_id BIGINT NOT NULL,
  in_service BIT NOT NULL DEFAULT 1,
  FOREIGN KEY (room_type_id) REFERENCES room_types(id)
);

CREATE TABLE reservations (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  reference VARCHAR(255) UNIQUE,
  guest_name VARCHAR(255) NOT NULL,
  contact VARCHAR(255),
  room_id BIGINT NOT NULL,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  guests INT NOT NULL,
  source VARCHAR(255),
  status VARCHAR(20) NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  created_at DATETIME,
  created_by VARCHAR(255),
  FOREIGN KEY (room_id) REFERENCES rooms(id)
);

-- A room is not available from start_date up to (not including) end_date.
CREATE TABLE availability_records (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  room_id BIGINT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason VARCHAR(20) NOT NULL,
  note VARCHAR(255),
  reservation_id BIGINT,
  created_by VARCHAR(255),
  FOREIGN KEY (room_id) REFERENCES rooms(id),
  INDEX idx_availability_room_dates (room_id, start_date, end_date)
);

CREATE TABLE inquiries (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  received_at DATETIME,
  guest VARCHAR(255) NOT NULL,
  contact VARCHAR(255),
  channel VARCHAR(255),
  topic VARCHAR(20) NOT NULL,
  message VARCHAR(2000) NOT NULL,
  status VARCHAR(20) NOT NULL,
  note VARCHAR(255),
  needs_personal BIT NOT NULL DEFAULT 0,
  reservation_ref VARCHAR(255),
  handled_by VARCHAR(255),
  version INT NOT NULL DEFAULT 0
);

CREATE TABLE response_templates (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  topic VARCHAR(20) NOT NULL,
  body VARCHAR(2000) NOT NULL,
  approved BIT NOT NULL DEFAULT 1
);

CREATE TABLE payments (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  reservation_id BIGINT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  method VARCHAR(20) NOT NULL,
  transaction_ref VARCHAR(255),
  paid_on DATE,
  status VARCHAR(30) NOT NULL,
  reviewed_by VARCHAR(255),
  review_note VARCHAR(255),
  recorded_by VARCHAR(255),
  created_at DATETIME,
  FOREIGN KEY (reservation_id) REFERENCES reservations(id)
);

CREATE TABLE change_requests (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  reservation_id BIGINT NOT NULL,
  type VARCHAR(20) NOT NULL,
  reason VARCHAR(1000),
  status VARCHAR(20) NOT NULL,
  new_check_in DATE,
  new_check_out DATE,
  new_room_id BIGINT,
  price_difference DECIMAL(10,2),
  refund_amount DECIMAL(10,2),
  refund_status VARCHAR(20),
  requested_by VARCHAR(255),
  created_at DATETIME,
  decided_by VARCHAR(255),
  decision_note VARCHAR(255),
  decided_at DATETIME,
  FOREIGN KEY (reservation_id) REFERENCES reservations(id)
);

-- entity_type + entity_id point to the changed record. There is no foreign key on purpose.
CREATE TABLE activity_log (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  entity_type VARCHAR(255) NOT NULL,
  entity_id BIGINT NOT NULL,
  action VARCHAR(255) NOT NULL,
  old_value VARCHAR(255),
  new_value VARCHAR(255),
  note VARCHAR(1000),
  changed_by VARCHAR(255),
  changed_at DATETIME,
  INDEX idx_activity_entity (entity_type, entity_id)
);
