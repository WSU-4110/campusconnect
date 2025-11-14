CREATE DATABASE IF NOT EXISTS campusconnect_db;
USE campusconnect_db;

CREATE TABLE users (
    id VARCHAR(255) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE listings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id VARCHAR(255) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    price DECIMAL(10,2),
    campus_location VARCHAR(100) NOT NULL,
    image_url VARCHAR(500) DEFAULT NULL,
    category_id INT NOT NULL DEFAULT 1,
    status ENUM('active', 'archived', 'deleted') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE messages (
    id INT PRIMARY KEY AUTO_INCREMENT,
    listing_id INT NOT NULL,
    sender_id VARCHAR(255) NOT NULL,
    receiver_id VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
);


 -- Example data 

-- Example users (using string IDs to match Firebase UID format)
INSERT INTO users (id, email, name, password_hash, verified)
VALUES
  ('user_alice_123', 'alice@example.com', 'Alice Johnson', 'hashed_pw_1', TRUE),
  ('user_bob_456', 'bob@example.com', 'Bob Smith', 'hashed_pw_2', TRUE),
  ('user_carol_789', 'carol@example.com', 'Carol Martinez', 'hashed_pw_3', FALSE);


INSERT INTO listings (user_id, title, description, price, campus_location, status)
VALUES
  ('user_alice_123', 'Used MacBook Pro', '2019 MacBook Pro in great condition. Battery health 85%.', 750.00, 'Main Campus', 'active'),
  ('user_bob_456', 'Graphing Calculator', 'TI-84 Plus CE, barely used, perfect for math classes.', 90.00, 'North Campus', 'active'),
  ('user_alice_123', 'Dorm Mini Fridge', 'Compact fridge, works perfectly, pickup only.', 120.00, 'South Campus', 'active'),
  ('user_carol_789', 'Bike', 'Mountain bike, needs a new chain. Good for commuting.', 100.00, 'East Campus', 'archived');


INSERT INTO messages (listing_id, sender_id, receiver_id, message)
VALUES
  (1, 'user_bob_456', 'user_alice_123', 'Hi, is the MacBook still available?'),
  (1, 'user_alice_123', 'user_bob_456', 'Yes, it is still available!'),
  (2, 'user_carol_789', 'user_bob_456', 'Can you lower the price for the calculator?');
