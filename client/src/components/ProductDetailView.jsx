import { useEffect, useState } from "react"
import { api } from "../services/api"

export default function ProductDetailView({
  productId,
  user,
  onBack,
  onOrderCreated,
}) {
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")

  const [qty, setQty] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState("")
  const [successMsg, setSuccessMsg] = useState("")

  useEffect(() => {
    let active = true

    async function fetchProduct() {
      if (!productId) {
        setLoadError("Товар не выбран")
        setLoading(false)
        return
      }

      setLoading(true)
      setLoadError("")
      setFormError("")
      setSuccessMsg("")
      setQty(1)

      try {
        const data = await api.getProductById(productId)
        if (active) {
          setProduct(data)
        }
      } catch (err) {
        if (active) {
          setLoadError(err.message || "Не удалось загрузить товар")
          setProduct(null)
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchProduct()
    return () => {
      active = false
    }
  }, [productId])

  if (loading) {
    return (
      <div className="panel">
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
        <p>Загрузка...</p>
      </div>
    )
  }

  if (loadError || !product) {
    return (
      <div className="panel">
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
        <p className="error-text" role="alert">
          {loadError || "Товар не найден"}
        </p>
      </div>
    )
  }

  const stock = Number(product.stock ?? 0)
  const isLowStock = stock <= 3
  const stockLabel = stock > 5 ? `много (${stock})` : `мало (${stock})`

  const categoryName =
    product.Category?.name ||
    product.category?.name ||
    product.categoryName ||
    product.category_name ||
    "Без категории"

  const discountPercent = Number(product.discountPercent ?? 0)
  const oldPrice = Number(product.price ?? product.base_price ?? 0)
  const currentPrice = Number(
    product.finalPrice ?? product.discountedPrice ?? oldPrice
  )

  const imgSrc = product.image ? `/images/${product.image}` : "/picture.png"

  const handleOrderSubmit = async (e) => {
    e.preventDefault()
    setFormError("")
    setSuccessMsg("")

    const num = Number(qty)
    if (!Number.isInteger(num) || num < 1) {
      setFormError("Введите целое число от 1")
      return
    }
    if (stock <= 0) {
      setFormError("Товара нет в наличии")
      return
    }
    if (num > stock) {
      setFormError(`Недостаточно товара на складе (доступно: ${stock} шт.)`)
      return
    }

    setSubmitting(true)
    try {
      await api.createOrder({ productId: product.id, quantity: num }, user.id)
      const nextStock = Math.max(0, stock - num)
      setProduct((prev) => (prev ? { ...prev, stock: nextStock } : prev))
      setQty(1)
      setSuccessMsg(`Заказ оформлен (${num} шт.). Остаток обновлён.`)
      if (onOrderCreated) {
        await onOrderCreated()
      }
    } catch (err) {
      setFormError(err.message || "Не удалось оформить заказ")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="panel">
      <div className="page-bar">
        <h1>{product.name}</h1>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>

      <div className="detail-grid">
        <img
          className="detail-image"
          src={imgSrc}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.onerror = null
            e.currentTarget.src = "/picture.png"
          }}
        />

        <div>
          <div className="product-meta">
            <div>
              <b>Категория:</b> {categoryName}
            </div>
            <div
              style={
                isLowStock
                  ? { color: "var(--danger)", fontWeight: 600 }
                  : undefined
              }
            >
              <b>Остаток:</b> {stockLabel}
            </div>
            {product.description && (
              <div>
                <b>Описание:</b> {product.description}
              </div>
            )}
          </div>

          <div
            className="product-price-col"
            style={{ alignItems: "flex-start", margin: "14px 0" }}
          >
            {discountPercent > 0 && (
              <span className="price-old">{oldPrice} ₽</span>
            )}
            <span className="price-current">{currentPrice} ₽</span>
            {discountPercent > 0 && (
              <span className="discount-badge">Скидка -{discountPercent}%</span>
            )}
          </div>

          {user ? (
            <form onSubmit={handleOrderSubmit} noValidate>
              <label htmlFor="order-qty">
                <b>Количество:</b>
              </label>
              <div style={{ maxWidth: "220px", marginTop: 6 }}>
                <input
                  id="order-qty"
                  type="number"
                  className="input"
                  min={1}
                  max={Math.max(1, stock)}
                  value={qty}
                  disabled={submitting || stock <= 0}
                  onChange={(e) => setQty(e.target.value)}
                />
              </div>

              {formError && (
                <p className="error-text" role="alert">
                  {formError}
                </p>
              )}

              {successMsg && <p className="field-hint">{successMsg}</p>}

              <div className="hint-logins" style={{ marginTop: 12 }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting || stock <= 0}
                >
                  {submitting ? "Загрузка..." : "Оформить заказ"}
                </button>
              </div>
            </form>
          ) : (
            <p className="field-hint">
              Войдите в аккаунт, чтобы оформить заказ.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}