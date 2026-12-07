'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      this.hasMany(models.Order, {
        foreignKey: 'userId',
        as: 'orders',
      });
    }
  }

  User.init(
    {
      login: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: {
          msg: 'Пользователь с таким логином уже существует',
        },
      },
      fullName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      role: {
        type: DataTypes.ENUM('клиент', 'менеджер', 'админ'),
        allowNull: false,
        defaultValue: 'клиент',
      },
    },
    {
      sequelize,
      modelName: 'User',
    }
  );

  return User;
};