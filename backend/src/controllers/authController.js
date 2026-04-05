const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// Generate JWT token
const generateToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
    const { credential, password, role } = req.body;

    try {
        if (!credential || !password || !role) {
            return res.status(400).json({ message: 'Please provide credential, password, and role' });
        }

        // Using mappedId (like EMP-002) or email
        const [users] = await pool.query(
            "SELECT * FROM users WHERE (mappedId = ? OR email = ?) AND role = ?",
            [credential, credential, role]
        );

        if (users.length === 0) {
            return res.status(401).json({ message: 'Invalid credentials or role' });
        }

        const user = users[0];

        const isMatch = await bcrypt.compare(password, user.password);

        if (isMatch) {
            res.json({
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    avatarInitials: user.avatarInitials,
                    mappedId: user.mappedId,
                },
                token: generateToken(user.id, user.role),
            });
        } else {
            res.status(401).json({ message: 'Invalid credentials' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public (for now)
const register = async (req, res) => {
    const { id, name, email, phone, password, role, avatarInitials, mappedId } = req.body;

    try {
        const [existingUsers] = await pool.query("SELECT * FROM users WHERE email = ? OR mappedId = ?", [email, mappedId]);
        
        if (existingUsers.length > 0) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        await pool.query(
            "INSERT INTO users (id, name, email, phone, password, role, avatarInitials, mappedId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [id, name, email, phone, hashedPassword, role, avatarInitials || '', mappedId]
        );

        res.status(201).json({
            message: 'User registered successfully',
            user: {
                id, name, email, role
            }
        });

    } catch (error) {
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

module.exports = {
    login,
    register
};
