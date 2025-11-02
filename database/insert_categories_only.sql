-- Quick script to insert categories if database already exists
-- Use this if you just need to add categories without resetting everything

USE campusconnect_db;

-- Check if categories table exists, if not create it
CREATE TABLE IF NOT EXISTS categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert categories (will ignore duplicates if using INSERT IGNORE)
INSERT IGNORE INTO categories (name, slug) VALUES
  ('Electronics', 'electronics'),
  ('Textbooks', 'textbooks'),
  ('Furniture', 'furniture'),
  ('Dorm & Housing', 'dorm-housing'),
  ('Tickets & Events', 'tickets-events'),
  ('Services', 'services'),
  ('Clothing & Accessories', 'clothing-accessories'),
  ('Other', 'other');

-- Verify categories were inserted
SELECT id, name, slug FROM categories ORDER BY name;





