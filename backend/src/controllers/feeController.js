const pool = require('../config/db');

// @desc    Get fee items for a parent's ward
// @route   GET /api/fees
// @access  Private (Parent)
const getFees = async (req, res) => {
    try {
        const studentId = req.query.studentId || req.user.id;

        const [fees] = await pool.query(
            `SELECT * FROM fee_items WHERE studentId = ? ORDER BY createdAt DESC`,
            [studentId]
        );

        res.json(fees);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get fee transaction history
// @route   GET /api/fees/transactions
// @access  Private (Parent)
const getFeeTransactions = async (req, res) => {
    try {
        const studentId = req.query.studentId || req.user.id;

        const [transactions] = await pool.query(
            `SELECT * FROM fee_transactions WHERE studentId = ? ORDER BY date DESC`,
            [studentId]
        );

        res.json(transactions);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

module.exports = {
    getFees,
    getFeeTransactions,
};
