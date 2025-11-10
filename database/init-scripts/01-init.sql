-- database/init-scripts/01-init.sql
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Insert initial users
INSERT INTO users (username, password, email) 
VALUES 
    ('john', 'changeme', 'john@example.com'),
    ('maria', 'guess', 'maria@example.com')
ON CONFLICT (username) DO NOTHING;