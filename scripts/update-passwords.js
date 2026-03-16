const pg = require('pg');
const bcrypt = require('bcryptjs');

const pool = new pg.Pool({
    host: 'postgres',
    port: 5432,
    user: 'iot_admin',
    password: 'iot_secret_2026',
    database: 'smartgarden'
});

async function updatePasswords() {
    try {
        const hash = bcrypt.hashSync('admin123', 10);
        console.log('Generated hash:', hash);

        // Update all users with new password
        const result = await pool.query(
            "UPDATE users SET password_hash = $1 WHERE username IN ('admin', 'testadmin', 'user1')",
            [hash]
        );
        console.log('Rows updated:', result.rowCount);

        // Verify
        const users = await pool.query('SELECT username, role, status, LEFT(password_hash, 30) as pw_preview FROM users');
        console.log('Users:', users.rows);

        await pool.end();
        console.log('Done!');
    } catch (err) {
        console.error('Error:', err.message);
        process.exit(1);
    }
}

updatePasswords();
