const express = require('express');
const router = express.Router();
const { Order, Product, User, sequelize } = require('../models');
const { authenticateJWT, requireAdmin } = require('../middleware/auth');
const { Op } = require('sequelize');

// GET /api/dashboard/stats - Admin Dashboard Analytics
router.get('/stats', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    // 1. Total Revenue (exclude Cancelled orders)
    const revenueResult = await Order.sum('totalAmount', {
      where: {
        status: {
          [Op.ne]: 'Cancelled'
        }
      }
    });
    const totalRevenue = parseFloat(revenueResult || 0);

    // 2. Count metrics
    const totalOrders = await Order.count();
    const totalProducts = await Product.count();
    const totalUsers = await User.count();

    // 3. Low stock alert products (stock <= 5)
    const lowStockProducts = await Product.findAll({
      where: {
        stock: {
          [Op.lte]: 5
        }
      },
      attributes: ['id', 'name', 'stock', 'price', 'category'],
      limit: 5
    });

    // 4. Sales by product category
    const products = await Product.findAll({
      attributes: ['category', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['category']
    });

    // 5. Recent orders
    const recentOrders = await Order.findAll({
      limit: 5,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['username']
        }
      ]
    });

    res.json({
      stats: {
        totalRevenue,
        totalOrders,
        totalProducts,
        totalUsers
      },
      lowStock: lowStockProducts,
      categoryStats: products,
      recentOrders
    });
  } catch (error) {
    console.error('Fetch dashboard stats error:', error);
    res.status(500).json({ error: 'Internal server error fetching dashboard statistics' });
  }
});

module.exports = router;
