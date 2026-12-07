'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Order extends Model {
    static associate({ User, Product }) {
      this.belongsTo(User, { foreignKey: 'userId' });
      this.belongsTo(Product, { foreignKey: 'productId' });
    }
  }

  Order.init(
    {
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      productId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
        validate: {
          isInt: {
            msg: 'Количество должно быть целым числом',
          },
          min: {
            args: [1],
            msg: 'Количество должно быть не меньше 1',
          },
        },
      },
      totalPrice: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          min: {
            args: [0],
            msg: 'Сумма заказа не может быть меньше 0',
          },
        },
      },
      status: {
        type: DataTypes.ENUM('new', 'completed', 'cancelled'),
        allowNull: false,
        defaultValue: 'new',
      },
    },
    {
      sequelize,
      modelName: 'Order',
      updatedAt: false,
    }
  );

  return Order;
};