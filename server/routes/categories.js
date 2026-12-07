'use strict';

const express = require('express');
const router = express.Router();
const { Category } = require('../db/models');

router.get('/', async (req, res) => {
  try {
    const categories = await Category.findAll({
      order: [['id', 'ASC']],
    });

    return res.status(200).json(categories);
  } catch (error) {
    console.error('Ошибка в GET /api/categories:', error);
    return res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  }
});

module.exports = router;