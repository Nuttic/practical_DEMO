'use strict';

const path = require('path');
const mockData = require(path.join(__dirname, 'mockDataServer.json'));
const db = require(path.join(__dirname, '..', 'models'));

const { sequelize, Category, User, Product, Order } = db;

async function seed() {
  try {
    await sequelize.authenticate();

    const categoryMap = new Map();
    for (const item of mockData.categories || []) {
      const [category] = await Category.findOrCreate({
        where: { name: item.name },
        defaults: { name: item.name },
      });
      categoryMap.set(item.name, category);
    }

    const userMap = new Map();
    for (const item of mockData.users || []) {
      const [user] = await User.findOrCreate({
        where: { login: item.login },
        defaults: {
          login: item.login,
          fullName: item.fullName,
          role: item.role || 'клиент',
        },
      });
      userMap.set(item.login, user);
    }

    const productMap = new Map();
    for (const item of mockData.products || []) {
      const category =
        categoryMap.get(item.categoryName) ||
        (await Category.findOne({ where: { name: item.categoryName } }));

      if (!category) {
        throw new Error(`Категория "${item.categoryName}" не найдена для товара "${item.name}"`);
      }

      const [product] = await Product.findOrCreate({
        where: { name: item.name },
        defaults: {
          name: item.name,
          description: item.description ?? '',
          price: item.price,
          stock: item.stock ?? 0,
          image: item.image ?? null,
          brand: item.brand ?? '',
          composition: item.composition ?? '',
          categoryId: category.id,
        },
      });
      productMap.set(item.name, product);
    }

    // 4. Заказы
    for (const item of mockData.orders || []) {
      const user =
        userMap.get(item.userLogin) ||
        (await User.findOne({ where: { login: item.userLogin } }));
      const product =
        productMap.get(item.productName) ||
        (await Product.findOne({ where: { name: item.productName } }));

      if (!user || !product) {
        throw new Error(
          `Не найден пользователь "${item.userLogin}" или товар "${item.productName}" для заказа`
        );
      }

      const quantity = item.quantity ?? 1;
      const totalPrice = item.totalPrice ?? product.price * quantity;
      const status = item.status || 'new';

      await Order.findOrCreate({
        where: {
          userId: user.id,
          productId: product.id,
          quantity,
          totalPrice,
          status,
        },
        defaults: {
          userId: user.id,
          productId: product.id,
          quantity,
          totalPrice,
          status,
        },
      });
    }

    console.log('Сид успешно выполнен.');
  } catch (error) {
    console.error('Ошибка при выполнении сида:', error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

seed();