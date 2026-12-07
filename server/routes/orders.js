'use strict';

const express = require('express');
const { Op } = require('sequelize');
const router = express.Router();
const { sequelize, User, Product, Order } = require('../db/models');

async function requireUser(req, res, next) {
  try {
    const rawUserId = req.header('x-user-id');
    const userId = Number(rawUserId);

    if (!rawUserId || Number.isNaN(userId)) {
      return res.status(401).json({ message: 'Требуется заголовок x-user-id' });
    }

    const user = await User.findByPk(userId, {
      attributes: ['id', 'login', 'fullName', 'role'],
    });

    if (!user) {
      return res.status(401).json({ message: 'Пользователь не найден' });
    }

    req.currentUser = user;
    return next();
  } catch (error) {
    console.error('Ошибка проверки пользователя:', error);
    return res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  }
}

function isStaff(role) {
  return ['менеджер', 'админ', 'manager', 'admin'].includes(String(role).toLowerCase());
}

function isAdmin(role) {
  return ['админ', 'admin'].includes(String(role).toLowerCase());
}

async function getProductDiscountPercent(productId, transaction) {
  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

  const recentActiveOrdersCount = await Order.count({
    where: {
      productId,
      status: { [Op.ne]: 'cancelled' },
      createdAt: { [Op.gte]: oneMonthAgo },
    },
    transaction,
  });

  return recentActiveOrdersCount === 0 ? 25 : 0;
}

router.use(requireUser);

router.get('/', async (req, res) => {
  try {
    const where = isStaff(req.currentUser.role) ? {} : { userId: req.currentUser.id };

    const orders = await Order.findAll({
      where,
      include: [
        { model: Product },
        { model: User, attributes: ['id', 'login', 'fullName', 'role'] },
      ],
      order: [['id', 'DESC']],
    });

    return res.status(200).json(orders);
  } catch (error) {
    console.error('Ошибка в GET /api/orders:', error);
    return res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  }
});

router.post('/', async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { productId, quantity } = req.body || {};
    const parsedProductId = Number(productId);
    const parsedQuantity = Number(quantity);

    if (
      Number.isNaN(parsedProductId) ||
      !Number.isInteger(parsedQuantity) ||
      parsedQuantity < 1
    ) {
      await t.rollback();
      return res.status(400).json({
        message: 'Некорректные данные: укажите productId и quantity >= 1',
      });
    }

    const product = await Product.findByPk(parsedProductId, { transaction: t });
    if (!product) {
      await t.rollback();
      return res.status(400).json({ message: 'Товар не найден' });
    }

    if (product.stock < parsedQuantity) {
      await t.rollback();
      return res.status(400).json({ message: 'Недостаточно товара на складе' });
    }

    const discountPercent = await getProductDiscountPercent(product.id, t);
    const unitFinalPrice = Math.round(Number(product.price) * (1 - discountPercent / 100));
    const totalPrice = unitFinalPrice * parsedQuantity;

    await product.update(
      { stock: product.stock - parsedQuantity },
      { transaction: t }
    );

    const order = await Order.create(
      {
        userId: req.currentUser.id,
        productId: product.id,
        quantity: parsedQuantity,
        totalPrice,
        status: 'new',
      },
      { transaction: t }
    );

    await t.commit();
    return res.status(201).json(order);
  } catch (error) {
    await t.rollback();
    console.error('Ошибка в POST /api/orders:', error);
    return res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  }
});

router.patch('/:id', async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const orderId = Number(req.params.id);
    const { status } = req.body || {};

    if (Number.isNaN(orderId) || !status) {
      await t.rollback();
      return res.status(400).json({ message: 'Укажите корректный id заказа и новый status' });
    }

    const order = await Order.findByPk(orderId, { transaction: t });
    if (!order) {
      await t.rollback();
      return res.status(404).json({ message: 'Заказ не найден' });
    }

    if (!isStaff(req.currentUser.role) && order.userId !== req.currentUser.id) {
      await t.rollback();
      return res.status(403).json({ message: 'Недостаточно прав для изменения заказа' });
    }

    if (order.status === 'cancelled') {
      await t.rollback();
      return res.status(400).json({ message: 'Заказ уже отменён' });
    }

    if (status === 'cancelled') {
      const product = await Product.findByPk(order.productId, { transaction: t });
      if (product) {
        await product.update(
          { stock: product.stock + order.quantity },
          { transaction: t }
        );
      }
    }

    await order.update({ status }, { transaction: t });
    await t.commit();

    return res.status(200).json(order);
  } catch (error) {
    await t.rollback();
    console.error('Ошибка в PATCH /api/orders/:id:', error);
    return res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    if (!isAdmin(req.currentUser.role)) {
      return res.status(403).json({ message: 'Удаление доступно только администратору' });
    }

    const orderId = Number(req.params.id);
    if (Number.isNaN(orderId)) {
      return res.status(400).json({ message: 'Некорректный id заказа' });
    }

    const order = await Order.findByPk(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Заказ не найден' });
    }

    await order.destroy();
    return res.status(200).json({ message: 'Заказ удалён' });
  } catch (error) {
    console.error('Ошибка в DELETE /api/orders/:id:', error);
    return res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  }
});

module.exports = router;