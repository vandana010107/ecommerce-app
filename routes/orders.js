const express = require('express');
const router = express.Router();
const { Order, OrderItem, Product, User, sequelize } = require('../models');
const { authenticateJWT, requireAdmin } = require('../middleware/auth');

// POST /api/orders - Checkout / Create order (Users)
router.post('/', authenticateJWT, async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { shippingAddress, items } = req.body;

    if (!shippingAddress || !items || !Array.isArray(items) || items.length === 0) {
      await transaction.rollback();
      return res.status(400).json({ error: 'Shipping address and items are required' });
    }

    let totalAmount = 0;
    const orderItemsToCreate = [];
    const productsToUpdate = [];

    // Validate items and check stock
    for (const item of items) {
      const { productId, quantity } = item;

      if (!productId || !quantity || quantity <= 0) {
        await transaction.rollback();
        return res.status(400).json({ error: 'Invalid product or quantity in cart' });
      }

      const product = await Product.findByPk(productId, { transaction });

      if (!product) {
        await transaction.rollback();
        return res.status(404).json({ error: `Product with ID ${productId} not found` });
      }

      if (product.stock < quantity) {
        await transaction.rollback();
        return res.status(400).json({
          error: `Insufficient stock for product '${product.name}'. Available: ${product.stock}, requested: ${quantity}`
        });
      }

      const itemPrice = parseFloat(product.price);
      totalAmount += itemPrice * quantity;

      // Track order items and stock updates
      orderItemsToCreate.push({
        productId,
        quantity,
        price: itemPrice
      });

      productsToUpdate.push({
        product,
        newStock: product.stock - quantity
      });
    }

    // Create the Order
    const order = await Order.create({
      userId: req.user.id,
      totalAmount,
      shippingAddress,
      status: 'Pending'
    }, { transaction });

    // Create Order Items and update product stock
    for (const itemToCreate of orderItemsToCreate) {
      await OrderItem.create({
        orderId: order.id,
        productId: itemToCreate.productId,
        quantity: itemToCreate.quantity,
        price: itemToCreate.price
      }, { transaction });
    }

    for (const update of productsToUpdate) {
      await update.product.update({ stock: update.newStock }, { transaction });
    }

    await transaction.commit();

    // Fetch complete order details to return
    const completeOrder = await Order.findByPk(order.id, {
      include: [
        {
          model: OrderItem,
          as: 'items',
          include: [{ model: Product, as: 'product', attributes: ['name', 'imageUrl'] }]
        }
      ]
    });

    res.status(201).json({
      message: 'Order placed successfully',
      order: completeOrder
    });
  } catch (error) {
    await transaction.rollback();
    console.error('Checkout error:', error);
    res.status(500).json({ error: 'Internal server error during checkout' });
  }
});

// GET /api/orders - Get orders (Admin gets all, User gets their own)
router.get('/', authenticateJWT, async (req, res) => {
  try {
    const isAdmin = req.user.role === 'Admin';
    const whereClause = isAdmin ? {} : { userId: req.user.id };

    const orders = await Order.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['username', 'email']
        },
        {
          model: OrderItem,
          as: 'items',
          include: [
            {
              model: Product,
              as: 'product',
              attributes: ['name', 'price', 'imageUrl']
            }
          ]
        }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json(orders);
  } catch (error) {
    console.error('Fetch orders error:', error);
    res.status(500).json({ error: 'Internal server error fetching orders' });
  }
});

// PUT /api/orders/:id/status - Update order status (Admin only)
router.put('/:id/status', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid or missing order status' });
    }

    const order = await Order.findByPk(req.params.id, {
      include: [
        {
          model: OrderItem,
          as: 'items',
          include: [{ model: Product, as: 'product' }]
        }
      ]
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // If order was cancelled, return items back to stock
    if (status === 'Cancelled' && order.status !== 'Cancelled') {
      for (const item of order.items) {
        const product = item.product;
        if (product) {
          await product.update({ stock: product.stock + item.quantity });
        }
      }
    } 
    // If order is un-cancelled, deduct stock again if available
    else if (order.status === 'Cancelled' && status !== 'Cancelled') {
      for (const item of order.items) {
        const product = item.product;
        if (product) {
          if (product.stock < item.quantity) {
            return res.status(400).json({
              error: `Cannot un-cancel order. Product '${product.name}' is out of stock.`
            });
          }
          await product.update({ stock: product.stock - item.quantity });
        }
      }
    }

    await order.update({ status });

    res.json({
      message: `Order status updated to '${status}' successfully`,
      order
    });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ error: 'Internal server error updating order status' });
  }
});

module.exports = router;
