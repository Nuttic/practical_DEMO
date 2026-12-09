import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const http = axios.create({
  baseURL: API_URL,
})

function normalizeAxiosError(error) {
  if (error.response) {
    const data = error.response.data
    const message =
      (data && (data.message || data.error)) ||
      `Ошибка запроса (статус ${error.response.status})`
    const err = new Error(message)
    err.status = error.response.status
    return err
  }

  return new Error('Сервер недоступен. Проверьте подключение и запуск бэкенда.')
}

async function run(promise) {
  try {
    const { data } = await promise
    return data
  } catch (error) {
    throw normalizeAxiosError(error)
  }
}

function withUserHeader(userId) {
  if (userId === undefined || userId === null) return {}
  return {
    headers: {
      'x-user-id': String(userId),
    },
  }
}

export const api = {
  login(login) {
    return run(http.post('/auth/login', { login }))
  },

  getCategories() {
    return run(http.get('/categories'))
  },

  getProducts({ search = '', categoryId = '', sort = '' } = {}) {
    const params = {}
    if (search.trim()) params.search = search.trim()
    if (categoryId !== '' && categoryId !== null && categoryId !== undefined) {
      params.categoryId = categoryId
    }
    if (sort) params.sort = sort

    return run(http.get('/products', { params }))
  },

  getProductById(id) {
    return run(http.get(`/products/${id}`))
  },

  getOrders(userId) {
    return run(http.get('/orders', withUserHeader(userId)))
  },

  createOrder({ productId, quantity }, userId) {
    return run(
      http.post('/orders', { productId, quantity }, withUserHeader(userId))
    )
  },

  updateOrderStatus(orderId, status, userId) {
    return run(
      http.patch(`/orders/${orderId}`, { status }, withUserHeader(userId))
    )
  },

  deleteOrder(orderId, userId) {
    return run(http.delete(`/orders/${orderId}`, withUserHeader(userId)))
  },
}