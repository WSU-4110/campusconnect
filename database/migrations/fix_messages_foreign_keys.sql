-- Migration to fix messages table foreign keys for Firebase UID support
-- This ensures users.id and messages sender_id/receiver_id support Firebase UIDs (VARCHAR)

USE campusconnect_db;

SET FOREIGN_KEY_CHECKS = 0;

-- Step 1: Drop all foreign key constraints that reference users.id
ALTER TABLE messages DROP FOREIGN KEY IF EXISTS messages_ibfk_2;
ALTER TABLE messages DROP FOREIGN KEY IF EXISTS messages_ibfk_3;
ALTER TABLE listings DROP FOREIGN KEY IF EXISTS listings_ibfk_1;

-- Step 2: Change users.id from INT to VARCHAR (if needed for messaging)
-- Check if it's already VARCHAR, if so this will be a no-op
ALTER TABLE users MODIFY id VARCHAR(255) NOT NULL;
ALTER TABLE users DROP PRIMARY KEY;
ALTER TABLE users ADD PRIMARY KEY (id);

-- Step 3: Change messages sender_id and receiver_id from INT to VARCHAR
ALTER TABLE messages MODIFY sender_id VARCHAR(255) NOT NULL;
ALTER TABLE messages MODIFY receiver_id VARCHAR(255) NOT NULL;

-- Step 4: Re-add foreign key constraints
ALTER TABLE messages ADD CONSTRAINT messages_ibfk_2 FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE messages ADD CONSTRAINT messages_ibfk_3 FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE listings ADD CONSTRAINT listings_ibfk_1 FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;

SET FOREIGN_KEY_CHECKS = 1;

SELECT 'Migration completed! Messages now support Firebase UIDs (string IDs).' AS status;

