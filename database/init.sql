CREATE DATABASE IF NOT EXISTS campusconnect_db;
USE campusconnect_db;

CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    verified BOOLEAN DEFAULT FALSE,
    firebase_uid VARCHAR(128) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE listings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2),
    campus_location VARCHAR(100),
    status ENUM('active', 'archived', 'deleted') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE listing_images (
    id INT PRIMARY KEY AUTO_INCREMENT,
    listing_id INT NOT NULL,
    image_url VARCHAR(2048) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
);

CREATE TABLE messages (
    id INT PRIMARY KEY AUTO_INCREMENT,
    listing_id INT NOT NULL,
    sender_id INT NOT NULL,
    receiver_id INT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (listing_id) REFERENCES listings(id),
    FOREIGN KEY (sender_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id)
);


 -- Example data 

INSERT INTO users (email, name, password_hash, verified)
VALUES
  ('alice@example.com', 'Alice Johnson', 'hashed_pw_1', TRUE),
  ('bob@example.com', 'Bob Smith', 'hashed_pw_2', TRUE),
  ('carol@example.com', 'Carol Martinez', 'hashed_pw_3', FALSE);


INSERT INTO listings (user_id, title, description, price, campus_location, status)
VALUES
  (1, 'Used MacBook Pro', '2019 MacBook Pro in great condition. Battery health 85%.', 750.00, 'Main Campus', 'active'),
  (2, 'Graphing Calculator', 'TI-84 Plus CE, barely used, perfect for math classes.', 90.00, 'North Campus', 'active'),
  (1, 'Dorm Mini Fridge', 'Compact fridge, works perfectly, pickup only.', 120.00, 'South Campus', 'active'),
  (3, 'Bike', 'Mountain bike, needs a new chain. Good for commuting.', 100.00, 'East Campus', 'archived');


INSERT INTO messages (listing_id, sender_id, receiver_id, message)
VALUES
  (1, 2, 1, 'Hi, is the MacBook still available?'),
  (1, 1, 2, 'Yes, it is still available!'),
  (2, 3, 2, 'Can you lower the price for the calculator?');
