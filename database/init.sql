CREATE DATABASE IF NOT EXISTS campusconnect_db;
USE campusconnect_db;

-- Reset existing schema so the script is repeatable in dev environments.
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS ratings;
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS listing_images;
DROP TABLE IF EXISTS listings;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    verified BOOLEAN DEFAULT FALSE,
    firebase_uid VARCHAR(128) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_users_created (created_at)
);

CREATE TABLE categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE listings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    category_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    price DECIMAL(10,2) DEFAULT 0.00,
    campus_location VARCHAR(100) NOT NULL,
    status ENUM('active', 'archived', 'deleted') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (category_id) REFERENCES categories(id),
    INDEX idx_listings_status_created (status, created_at),
    INDEX idx_listings_campus (campus_location),
    INDEX idx_listings_category (category_id),
    FULLTEXT KEY idx_listings_fulltext (title, description)
);

CREATE TABLE listing_images (
    id INT PRIMARY KEY AUTO_INCREMENT,
    listing_id INT NOT NULL,
    image_url VARCHAR(2048) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
    INDEX idx_listing_images_listing (listing_id)
);

CREATE TABLE messages (
    id INT PRIMARY KEY AUTO_INCREMENT,
    listing_id INT NOT NULL,
    sender_id INT NOT NULL,
    receiver_id INT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_messages_listing (listing_id),
    INDEX idx_messages_participants (sender_id, receiver_id)
);

CREATE TABLE ratings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    listing_id INT NOT NULL,
    rater_id INT NOT NULL,
    ratee_id INT NOT NULL,
    rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
    FOREIGN KEY (rater_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (ratee_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uniq_rating_rater_listing (listing_id, rater_id)
);

-- Seed data ---------------------------------------------------------------

INSERT INTO users (email, name, password_hash, verified)
VALUES
  ('alice@example.com', 'Alice Johnson', 'hashed_pw_1', TRUE),
  ('bob@example.com', 'Bob Smith', 'hashed_pw_2', TRUE),
  ('carol@example.com', 'Carol Martinez', 'hashed_pw_3', FALSE);

INSERT INTO categories (name, slug)
VALUES
  ('Electronics', 'electronics'),
  ('Textbooks', 'textbooks'),
  ('Furniture', 'furniture'),
  ('Dorm & Housing', 'dorm-housing'),
  ('Tickets & Events', 'tickets-events'),
  ('Services', 'services'),
  ('Clothing & Accessories', 'clothing-accessories'),
  ('Other', 'other');

INSERT INTO listings (user_id, category_id, title, description, price, campus_location, status)
VALUES
  (1, 1, 'Used MacBook Pro', '2019 MacBook Pro in great condition. Battery health 85%.', 750.00, 'Main Campus', 'active'),
  (2, 2, 'Graphing Calculator', 'TI-84 Plus CE, barely used, perfect for math classes.', 90.00, 'North Campus', 'active'),
  (1, 4, 'Dorm Mini Fridge', 'Compact fridge, works perfectly, pickup only.', 120.00, 'South Campus', 'active'),
  (3, 8, 'Bike', 'Mountain bike, needs a new chain. Good for commuting.', 100.00, 'East Campus', 'archived');

INSERT INTO messages (listing_id, sender_id, receiver_id, message)
VALUES
  (1, 2, 1, 'Hi, is the MacBook still available?'),
  (1, 1, 2, 'Yes, it is still available!'),
  (2, 3, 2, 'Can you lower the price for the calculator?');

INSERT INTO ratings (listing_id, rater_id, ratee_id, rating, review)
VALUES
  (1, 2, 1, 5, 'Great seller, quick responses.'),
  (2, 3, 2, 4, 'Item as described, friendly communication.');
