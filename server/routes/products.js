'use strict';

const express = require('express');
const { Op } = require('sequelize');
const router = express.Router();
const { Product, Category, Order } = require('../db/models');

async function attachDiscountInfo(productInstance) {
  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

  const recentActiveOrdersCount = await Order.count({
    where: {
      productId: productInstance.id,
      status: { [Op.ne]: 'cancelled' },
      createdAt: { [Op.gte]: oneMonthAgo },
    },
  });

  const discountPercent = recentActiveOrdersCount === 0 ? 25 : 0;
  const basePrice = Number(productInstance.price);
  const finalPrice = Math.round(basePrice * (1 - discountPercent / 100));

  return {
    ...productInstance.toJSON(),
    discountPercent,
    finalPrice,
  };
}
router.get('/', async (req, res) => {
  try {
    const { search, categoryId, sort } = req.query;
    const where = {};

    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      where[Op.or] = [
        { name: { [Op.iLike]: term } },
        { description: { [Op.iLike]: term } },
      ];
    }

    if (categoryId !== undefined && categoryId !== '') {
      const parsedCategoryId = Number(categoryId);
      if (Number.isNaN(parsedCategoryId)) {
        return res.status(400).json({ message: 'Некорректный categoryId' });
      }
      where.categoryId = parsedCategoryId;
    }

    let order = [['id', 'ASC']];
    if (sort === 'price_asc') {
      order = [['price', 'ASC'], ['id', 'ASC']];
    } else if (sort === 'price_desc') {
      order = [['price', 'DESC'], ['id', 'ASC']];
    }

    const products = await Product.findAll({
      where,
      include: [{ model: Category, as: 'category'}],
      order,
    });

    const result = await Promise.all(products.map(attachDiscountInfo));
    return res.status(200).json(result);
  } catch (error) {
    console.error('Ошибка в GET /api/products:', error);
    return res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ message: 'Некорректный id товара' });
    }

    const product = await Product.findByPk(id, {
      include: [{ model: Category, as: 'category' }],
    });

    if (!product) {
      return res.status(404).json({ message: 'Товар не найден' });
    }

    const result = await attachDiscountInfo(product);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Ошибка в GET /api/products/:id:', error);
    return res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  }
});

module.exports = router;