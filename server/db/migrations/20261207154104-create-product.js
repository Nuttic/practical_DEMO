'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Products', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      name: {
        allowNull: false,
        type: Sequelize.STRING
      },
      description: {
        allowNull: false,
        type: Sequelize.TEXT
      },
      price: {
        allowNull: false,
        type: Sequelize.INTEGER
      },
      stock: {
        allowNull: false,
        type: Sequelize.INTEGER,
      },
      image: {
        type: Sequelize.STRING
      },
      brand: {
        allowNull: false,
        type: Sequelize.STRING
      },
      composition: {
        allowNull: false,
        type: Sequelize.STRING
      },
      categoryId: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references:{
          key: 'id',
          model: 'Categories'
        },
        onDelete: 'restrict',
        onUpdate: 'cascade'
      },
      createdAt: {
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        type: Sequelize.DATE
      }
    });

    await queryInterface.addConstraint('Products', {
      fields: ['price'],
      type: 'check',
      where: {
        price: {
          [Sequelize.Op.gte]: 0,
        },
      },
      name: 'products_price_non_negative',
    });

  await queryInterface.addConstraint('Products', {
    fields: ['stock'],
    type: 'check',
    where: {
      stock: {
        [Sequelize.Op.gte]: 0,
      },
    },
    name: 'products_stock_non_negative',
  });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('Products');
  }
};