const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const {auth} = require('../middleware/auth');
const router = express.Router();

// Create order
router.post('/', auth, async (req, res) => {
    try {
        const { items, totalAmount, shippingAddress, paymentMethod } = req.body;

        // Update product stock
        for (let item of items) {
            const product = await Product.findById(item.product);
            if (product) {
                product.stock -= item.quantity;     // why: ensure real stock decrement
                await product.save();
            }
        }

        const order = await Order.create({
            user: req.user.userId,                // why: req.user is set by auth middleware
            items,
            totalAmount,
            shippingAddress,
            paymentMethod
        });

        await order.populate('items.product', 'name price image');
        res.status(201).json(order);

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get user orders
router.get('/my-orders', auth, async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user.userId })
            .populate('items.product', 'name price image')
            .sort({ createdAt: -1 });

        res.json(orders);

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get single order
router.get('/:id', auth, async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('user', 'name email')
            .populate('items.product', 'name price image');

        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        // Validate user
        if (
            order.user._id.toString() !== req.user.userId &&
            req.user.role !== 'admin'
        ) {
            return res.status(403).json({ message: 'Access denied' });
        }

        res.json(order);

    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

module.exports = router;
