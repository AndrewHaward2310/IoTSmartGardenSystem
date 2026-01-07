/**
 * Garden Routes
 * =============
 * GET /api/gardens - List gardens
 * POST /api/gardens - Create garden
 * PUT /api/gardens/:id/approve - Approve garden (Admin)
 * DELETE /api/gardens/:id - Delete garden
 */

const express = require('express');
const router = express.Router();

// Auth middleware reference
const authMiddleware = require('./auth').authMiddleware;

// ============ GET / - List Gardens ============
router.get('/', async (req, res) => {
    try {
        const userId = req.query.user_id;
        const status = req.query.status;

        let query = 'SELECT * FROM gardens WHERE 1=1';
        const params = [];

        if (userId) {
            params.push(userId);
            query += ` AND owner_id = $${params.length}`;
        }

        if (status) {
            params.push(status);
            query += ` AND status = $${params.length}`;
        }

        query += ' ORDER BY created_at DESC';

        const result = await req.pgPool.query(query, params);

        res.json({
            success: true,
            gardens: result.rows
        });

    } catch (err) {
        console.error('Get gardens error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ POST / - Create Garden ============
router.post('/', async (req, res) => {
    try {
        const { name, location, description, owner_id } = req.body;

        if (!name) {
            return res.status(400).json({ success: false, message: 'Garden name required' });
        }

        // Determine if auto-approve (admin creates)
        const autoApprove = req.user?.role === 'admin';
        const status = autoApprove ? 'active' : 'pending';

        const result = await req.pgPool.query(
            `INSERT INTO gardens (name, location, description, status, owner_id) 
       VALUES ($1, $2, $3, $4, $5) 
       RETURNING *`,
            [name, location || '', description || '', status, owner_id || req.user?.id]
        );

        // Also add to user_gardens junction table
        if (result.rows[0] && (owner_id || req.user?.id)) {
            await req.pgPool.query(
                `INSERT INTO user_gardens (user_id, garden_id, permission) 
         VALUES ($1, $2, 'admin')`,
                [owner_id || req.user?.id, result.rows[0].id]
            );
        }

        res.status(201).json({
            success: true,
            message: autoApprove ? 'Garden created' : 'Garden request submitted for approval',
            garden: result.rows[0]
        });

    } catch (err) {
        console.error('Create garden error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ PUT /:id - Update Garden ============
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, location, description, status } = req.body;

        const result = await req.pgPool.query(
            `UPDATE gardens 
       SET name = COALESCE($1, name), 
           location = COALESCE($2, location),
           description = COALESCE($3, description),
           status = COALESCE($4, status)
       WHERE id = $5 
       RETURNING *`,
            [name, location, description, status, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Garden not found' });
        }

        res.json({
            success: true,
            garden: result.rows[0]
        });

    } catch (err) {
        console.error('Update garden error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ PUT /:id/approve - Approve Garden (Admin) ============
router.put('/:id/approve', async (req, res) => {
    try {
        const { id } = req.params;

        const result = await req.pgPool.query(
            `UPDATE gardens SET status = 'active' WHERE id = $1 RETURNING *`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Garden not found' });
        }

        res.json({
            success: true,
            message: 'Garden approved',
            garden: result.rows[0]
        });

    } catch (err) {
        console.error('Approve garden error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ DELETE /:id - Delete Garden ============
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        await req.pgPool.query('DELETE FROM gardens WHERE id = $1', [id]);

        res.json({
            success: true,
            message: 'Garden deleted'
        });

    } catch (err) {
        console.error('Delete garden error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ============ GET /:id/devices - Garden Devices ============
router.get('/:id/devices', async (req, res) => {
    try {
        const { id } = req.params;

        const result = await req.pgPool.query(
            'SELECT * FROM devices WHERE garden_id = $1',
            [id]
        );

        res.json({
            success: true,
            garden_id: id,
            devices: result.rows
        });

    } catch (err) {
        console.error('Get garden devices error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
