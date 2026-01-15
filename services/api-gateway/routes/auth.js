/**
 * Authentication Routes
 * =====================
 * POST /api/auth/login - User login
 * POST /api/auth/register - User registration
 * GET /api/auth/me - Get current user
 * POST /api/auth/logout - Logout
 */

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'iot_jwt_secret_key_2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// ============ MIDDLEWARE: AUTH CHECK ============
const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ success: false, message: 'No token provided' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);

        // Get user from database
        const result = await req.pgPool.query(
            'SELECT id, username, email, role, status FROM users WHERE id = $1',
            [decoded.userId]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ success: false, message: 'User not found' });
        }

        req.user = result.rows[0];
        next();
    } catch (err) {
        return res.status(401).json({ success: false, message: 'Invalid token' });
    }
};

// ============ POST /login ============
router.post('/login', async (req, res) => {
    try {
        const { username, password, role } = req.body;

        if (!username || !password) {
            return res.status(400).json({ success: false, message: 'Username and password required' });
        }

        // Find user - don't filter by role, let user login with any role
        // Backend will return user's actual role from database
        const query = 'SELECT * FROM users WHERE username = $1';
        const result = await req.pgPool.query(query, [username]);

        if (result.rows.length === 0) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const user = result.rows[0];

        // Check status
        if (user.status !== 'approved') {
            return res.status(403).json({ success: false, message: 'Account pending approval' });
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password_hash);
        if (!isValidPassword) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        // Generate JWT
        const token = jwt.sign(
            { userId: user.id, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );

        // Store session in Redis
        await req.redisClient.setEx(`session:${user.id}`, 604800, token); // 7 days

        res.json({
            success: true,
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        });

    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ POST /register ============
router.post('/register', async (req, res) => {
    try {
        const { username, email, password, role = 'viewer' } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({ success: false, message: 'All fields required' });
        }

        // Check if user exists
        const existing = await req.pgPool.query(
            'SELECT id FROM users WHERE username = $1 OR email = $2',
            [username, email]
        );

        if (existing.rows.length > 0) {
            return res.status(409).json({ success: false, message: 'User already exists' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        // Insert user
        const result = await req.pgPool.query(
            `INSERT INTO users (username, email, password_hash, role, status) 
       VALUES ($1, $2, $3, $4, 'pending') 
       RETURNING id, username, email, role, status`,
            [username, email, passwordHash, role]
        );

        res.status(201).json({
            success: true,
            message: 'Registration successful. Waiting for admin approval.',
            user: result.rows[0]
        });

    } catch (err) {
        console.error('Register error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ GET /me ============
router.get('/me', authMiddleware, async (req, res) => {
    try {
        // Get user gardens
        const gardens = await req.pgPool.query(
            `SELECT g.*, ug.permission 
       FROM gardens g 
       JOIN user_gardens ug ON g.id = ug.garden_id 
       WHERE ug.user_id = $1`,
            [req.user.id]
        );

        res.json({
            success: true,
            user: req.user,
            gardens: gardens.rows
        });
    } catch (err) {
        console.error('Get me error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ POST /logout ============
router.post('/logout', authMiddleware, async (req, res) => {
    try {
        await req.redisClient.del(`session:${req.user.id}`);
        res.json({ success: true, message: 'Logged out successfully' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ GET /users (Admin only) ============
router.get('/users', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Admin access required' });
        }

        const result = await req.pgPool.query(
            'SELECT id, username, email, role, status, created_at FROM users ORDER BY created_at DESC'
        );

        res.json({ success: true, users: result.rows });
    } catch (err) {
        console.error('Get users error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ PUT /users/:id/approve (Admin only) ============
router.put('/users/:id/approve', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Admin access required' });
        }

        const { role } = req.body;

        await req.pgPool.query(
            'UPDATE users SET status = $1, role = COALESCE($2, role) WHERE id = $3',
            ['approved', role, req.params.id]
        );

        res.json({ success: true, message: 'User approved' });
    } catch (err) {
        console.error('Approve user error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ DELETE /users/:id (Admin only) ============
router.delete('/users/:id', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Admin access required' });
        }

        const { id } = req.params;

        // Prevent deleting yourself
        if (id === req.user.id) {
            return res.status(400).json({ success: false, message: 'Cannot delete your own account' });
        }

        await req.pgPool.query('DELETE FROM users WHERE id = $1', [id]);

        res.json({ success: true, message: 'User deleted' });
    } catch (err) {
        console.error('Delete user error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// Export middleware for use in other routes
router.authMiddleware = authMiddleware;

module.exports = router;
