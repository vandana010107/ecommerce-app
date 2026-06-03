const express = require('express');
const router = express.Router();
const { Product } = require('../models');
const { authenticateJWT, requireAdmin } = require('../middleware/auth');
const { Op } = require('sequelize');

// GET /api/products - Get all products with search & filter
router.get('/', async (req, res) => {
  try {
    const { category, search, sort } = req.query;
    const whereClause = {};

    if (category && category !== 'All') {
      whereClause.category = category;
    }

    if (search) {
      whereClause.name = {
        [Op.like]: `%${search}%`
      };
    }

    let orderClause = [['createdAt', 'DESC']];
    if (sort) {
      if (sort === 'price_asc') {
        orderClause = [['price', 'ASC']];
      } else if (sort === 'price_desc') {
        orderClause = [['price', 'DESC']];
      } else if (sort === 'name_asc') {
        orderClause = [['name', 'ASC']];
      }
    }

    const products = await Product.findAll({
      where: whereClause,
      order: orderClause
    });

    res.json(products);
  } catch (error) {
    console.error('Fetch products error:', error);
    res.status(500).json({ error: 'Internal server error fetching products' });
  }
});

// GET /api/products/:id - Get specific product
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    console.error('Fetch product by ID error:', error);
    res.status(500).json({ error: 'Internal server error fetching product' });
  }
});

// POST /api/products - Create product (Admin only)
router.post('/', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    const { name, description, price, imageUrl, category, stock } = req.body;

    if (!name || price === undefined || !category) {
      return res.status(400).json({ error: 'Name, price, and category are required' });
    }

    const product = await Product.create({
      name,
      description,
      price,
      imageUrl: imageUrl || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&auto=format&fit=crop&q=60', // Fallback product image
      category,
      stock: stock !== undefined ? stock : 0
    });

    res.status(201).json({
      message: 'Product created successfully',
      product
    });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ error: 'Internal server error creating product' });
  }
});

// PUT /api/products/:id - Update product (Admin only)
router.put('/:id', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    const { name, description, price, imageUrl, category, stock } = req.body;
    const product = await Product.findByPk(req.params.id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    await product.update({
      name: name !== undefined ? name : product.name,
      description: description !== undefined ? description : product.description,
      price: price !== undefined ? price : product.price,
      imageUrl: imageUrl !== undefined ? imageUrl : product.imageUrl,
      category: category !== undefined ? category : product.category,
      stock: stock !== undefined ? stock : product.stock
    });

    res.json({
      message: 'Product updated successfully',
      product
    });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ error: 'Internal server error updating product' });
  }
});

// DELETE /api/products/:id - Delete product (Admin only)
router.delete('/:id', authenticateJWT, requireAdmin, async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    await product.destroy();
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ error: 'Internal server error deleting product' });
  }
});

module.exports = router;
