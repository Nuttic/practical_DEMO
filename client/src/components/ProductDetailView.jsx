import { useState } from "react"

export default function ProductDetailView({
  product,
  user,
  draftItems,
  setDraftItems,
  onConfirmOrder,
  onBack,
}) {
  const variants = product?.variants || []
  const firstFree = variants.find((v) => v.quantity > 0)

  const [variantId, setVariantId] = useState(firstFree ? firstFree.id : null)
  const [qty, setQty] = useState(1)
  const [error, setError] = useState("")

  if (!product) {
    return (
      <div className="panel">
        <button type="button" className="btn" onClick={onBack}>← Назад</button>
        <p>Товар не найден</p>
      </div>
    )
  }

  const getReservedInDraft = (vId) =>
    draftItems
      .filter(
        (item) =>
          Number(item.product_id) === Number(product.id) &&
          Number(item.variant_id) === Number(vId)
      )
      .reduce((sum, item) => sum + Number(item.quantity || 0), 0)

  const getAvailableQty = (variant) =>
    Math.max(0, Number(variant.quantity || 0) - getReservedInDraft(variant.id))

  const currentVariant = variants.find((v) => Number(v.id) === Number(variantId))
  const currentAvailable = currentVariant ? getAvailableQty(currentVariant) : 0

  const handleAdd = (e) => {
    e.preventDefault()
    const num = Number(qty)

    if (!currentVariant) {
      setError("Выберите доступный размер")
      return
    }
    if (!Number.isInteger(num) || num <= 0) {
      setError("Введите целое число больше 0")
      return
    }
    if (num > currentAvailable) {
      setError(`В наличии осталось только ${currentAvailable} шт.`)
      return
    }

    setError("")
    setDraftItems((prev) => {
      const idx = prev.findIndex(
        (item) =>
          Number(item.product_id) === Number(product.id) &&
          Number(item.variant_id) === Number(currentVariant.id)
      )

      if (idx !== -1) {
        return prev.map((item, i) =>
          i === idx
            ? { ...item, quantity: Number(item.quantity) + num }
            : item
        )
      }

      return [
        ...prev,
        {
          product_id: product.id,
          product_name: product.name,
          manufacturer_name: product.manufacturer_name,
          variant_id: currentVariant.id,
          size: currentVariant.size,
          quantity: num,
          unit_price: product.discountedPrice,
        },
      ]
    })
    setQty(1)
  }

  return (
    <div className="panel">
      <div className="page-bar">
        <h1>{product.manufacturer_name} | {product.name}</h1>
        <button type="button" className="btn" onClick={onBack}>← Назад</button>
      </div>

      <div className="detail-grid">
        <img
          className="detail-image"
          src={product.image || "/picture.png"}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.onerror = null
            e.currentTarget.src = "/picture.png"
          }}
        />

        <div>
          <div className="product-meta">
            <div><b>Категория:</b> {product.categoryName}</div>
            <div><b>Остаток:</b> {product.stockLabel} ({product.totalStock} шт.)</div>
            <div><b>Состав:</b> {product.composition}</div>
            <div><b>Описание:</b> {product.description}</div>
          </div>

          <div className="product-price-col" style={{ alignItems: "flex-start", margin: "14px 0" }}>
            {product.discountPercent > 0 && (
              <span className="price-old">{product.base_price} ₽</span>
            )}
            <span className="price-current">{product.discountedPrice} ₽</span>
            {product.discountPercent > 0 && (
              <span className="discount-badge">Скидка -{product.discountPercent}%</span>
            )}
          </div>

          <form onSubmit={handleAdd}>
            <div><b>Выберите размер:</b></div>
            <div className="size-buttons">
              {variants.map((v) => {
                const left = getAvailableQty(v)
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={left <= 0}
                    className={Number(v.id) === Number(variantId) ? "size-btn active" : "size-btn"}
                    onClick={() => {
                      setVariantId(v.id)
                      setError("")
                    }}
                  >
                    {v.size} ({left} шт.)
                  </button>
                )
              })}
            </div>

            <div style={{ maxWidth: "200px" }}>
              <input
                type="number"
                className="input"
                min={1}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
              {error && <div className="field-hint" style={{ color: "var(--danger)" }}>{error}</div>}
            </div>

            <div className="hint-logins">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!currentVariant || currentAvailable <= 0}
              >
                Добавить в черновик
              </button>
            </div>
          </form>
        </div>
      </div>

      {draftItems.length > 0 && (
        <div className="panel" style={{ marginTop: "20px" }}>
          <h3>Черновик заказа</h3>
          <table className="table">
            <thead>
              <tr>
                <th>Товар</th>
                <th>Размер</th>
                <th>Кол-во</th>
                <th>Сумма</th>
              </tr>
            </thead>
            <tbody>
              {draftItems.map((item, idx) => (
                <tr key={idx}>
                  <td>{item.product_name}</td>
                  <td>{item.size}</td>
                  <td>{item.quantity} шт.</td>
                  <td>{item.quantity * item.unit_price} ₽</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="hint-logins">
            {user ? (
              <button type="button" className="btn btn-primary" onClick={onConfirmOrder}>
                Подтвердить заказ
              </button>
            ) : (
              <span className="field-hint">Войдите в аккаунт, чтобы оформить заказ.</span>
            )}
            <button type="button" className="btn btn-danger" onClick={() => setDraftItems([])}>
              Очистить черновик
            </button>
          </div>
        </div>
      )}
    </div>
  )
}