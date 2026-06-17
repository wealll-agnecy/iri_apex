const Expense = require('../models/Expense');

// @desc    Get all expenses
// @route   GET /api/v1/admin/expenses
// @access  Private/Admin
exports.getExpenses = async (req, res, next) => {
    try {
        let query = {};
        if (req.user && req.user.role !== 'admin') {
            query.recordedBy = req.user.id;
        }
        const expenses = await Expense.find(query).sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            count: expenses.length,
            data: expenses
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

// @desc    Add a new expense
// @route   POST /api/v1/admin/expenses
// @access  Private/Admin
exports.addExpense = async (req, res, next) => {
    try {
        req.body.recordedBy = req.user.id;
        
        // Match the frontend dropdown with the backend enum
        if (req.body.category === 'Foods') {
            req.body.category = 'Food';
        }

        const expense = await Expense.create(req.body);

        res.status(201).json({
            success: true,
            data: expense
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
};

// @desc    Delete expense
// @route   DELETE /api/v1/admin/expenses/:id
// @access  Private/Admin/Organizer
exports.deleteExpense = async (req, res, next) => {
    try {
        const expense = await Expense.findById(req.params.id);

        if (!expense) {
            return res.status(404).json({ success: false, message: 'Expense not found' });
        }

        if (req.user && req.user.role !== 'admin' && expense.recordedBy.toString() !== req.user.id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to delete this expense' });
        }

        await expense.deleteOne();

        res.status(200).json({
            success: true,
            data: {}
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.updateExpense = async (req, res, next) => {
    try {
        let expense = await Expense.findById(req.params.id);
        if (!expense) {
            return res.status(404).json({ success: false, message: 'Expense not found' });
        }

        if (req.user && req.user.role !== 'admin' && expense.recordedBy.toString() !== req.user.id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized to update this expense' });
        }

        expense = await Expense.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });

        res.status(200).json({ success: true, data: expense });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.getProfitSummary = async (req, res, next) => {
    res.status(200).json({ success: true, message: 'Not implemented' });
};

exports.getProfit = async (req, res, next) => {
    res.status(200).json({ success: true, message: 'Not implemented' });
};
