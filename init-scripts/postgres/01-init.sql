-- PostgreSQL Init Script for Smart Garden IoT
-- ===========================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============ USERS TABLE ============
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'viewer' CHECK (role IN ('admin', 'user', 'viewer')),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============ GARDENS TABLE ============
CREATE TABLE IF NOT EXISTS gardens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    location VARCHAR(200),
    description TEXT,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'inactive')),
    owner_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============ USER_GARDENS (Many-to-Many) ============
CREATE TABLE IF NOT EXISTS user_gardens (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    garden_id UUID REFERENCES gardens(id) ON DELETE CASCADE,
    permission VARCHAR(20) DEFAULT 'view' CHECK (permission IN ('view', 'control', 'admin')),
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, garden_id)
);

-- ============ DEVICES TABLE ============
CREATE TABLE IF NOT EXISTS devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    garden_id UUID REFERENCES gardens(id) ON DELETE CASCADE,
    device_id VARCHAR(50) NOT NULL,  -- e.g., "ESP32_P1"
    device_type VARCHAR(30) NOT NULL CHECK (device_type IN ('led', 'fan', 'door', 'pump', 'sensor')),
    name VARCHAR(100),
    mqtt_topic_data VARCHAR(200),    -- e.g., "home/ESP32_P1/data"
    mqtt_topic_cmd VARCHAR(200),     -- e.g., "home/ESP32_P1/cmd"
    current_state BOOLEAN DEFAULT FALSE,
    is_online BOOLEAN DEFAULT FALSE,
    last_seen TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============ SESSIONS TABLE ============
CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(500) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============ NOTIFICATIONS TABLE ============
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    body TEXT,
    type VARCHAR(50),  -- 'alert', 'info', 'warning'
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============ INDEXES ============
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_gardens_owner ON gardens(owner_id);
CREATE INDEX idx_devices_garden ON devices(garden_id);
CREATE INDEX idx_devices_device_id ON devices(device_id);
CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_token ON sessions(token);
CREATE INDEX idx_notifications_user ON notifications(user_id);

-- ============ INSERT DEFAULT DATA ============
-- Default admin user (password: admin123)
-- Hash generated: bcrypt.hashSync('admin123', 10)
INSERT INTO users (username, email, password_hash, role, status)
VALUES (
    'admin',
    'admin@smartgarden.local',
    '$2a$10$Pltkpzs5AoMiUeYkmJ5kvyiDe2v0H0jKWS.x8h6TpKhZ5qE6xJHxu',
    'admin',
    'approved'
) ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash;

-- Default test user (password: user123)
INSERT INTO users (username, email, password_hash, role, status)
VALUES (
    'user1',
    'user1@smartgarden.local',
    '$2a$10$Pltkpzs5AoMiUeYkmJ5kvyiDe2v0H0jKWS.x8h6TpKhZ5qE6xJHxu',
    'user',
    'approved'
) ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash;

-- Default garden
INSERT INTO gardens (name, location, status, owner_id)
SELECT 'Vườn Sân Thượng', 'Tầng 3', 'active', id
FROM users WHERE username = 'admin'
ON CONFLICT DO NOTHING;

-- Default ESP32 device
INSERT INTO devices (garden_id, device_id, device_type, name, mqtt_topic_data, mqtt_topic_cmd)
SELECT g.id, 'ESP32_P1', 'sensor', 'ESP32 Main Controller', 'home/ESP32_P1/data', 'home/ESP32_P1/cmd'
FROM gardens g
WHERE g.name = 'Vườn Sân Thượng'
ON CONFLICT DO NOTHING;

-- ============ UPDATE TRIGGER ============
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_gardens_updated_at
    BEFORE UPDATE ON gardens
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Done!
SELECT 'PostgreSQL initialized successfully!' as status;
