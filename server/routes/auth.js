'use strict';

const express = require('express');
const router = express.Router();
const { User } = require('../db/models');

router.post('/login', async (req, res) => {
  try {
    const { login } = req.body || {};

    if (!login || typeof login !== 'string' || !login.trim()) {
      return res.status(400).json({ message: 'Поле login обязательно' });
    }

    const user = await User.findOne({
      where: { login: login.trim() },
      attributes: ['id', 'login', 'fullName', 'role'],
    });

    if (!user) {
      return res.status(404).json({ message: 'Пользователь не найден' });
    }

    return res.status(200).json({
      id: user.id,
      login: user.login,
      fullName: user.fullName,
      role: user.role,
    });
  } catch (error) {
    console.error('Ошибка в POST /api/auth/login:', error);
    return res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  }
});

module.exports = router;