function ProductCard({ product, onSelect }) {
  const stock = Number(product.stock ?? 0)
  const isLowStock = stock <= 3
  const stockLabel = stock > 5 ? `много (${stock})` : `мало (${stock})`

  const imgSrc = product.image ? `/images/${product.image}` : "/picture.png"
  const cardClass = isLowStock ? "product-card low-stock" : "product-card"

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

  const handleImageError = (event) => {
    event.currentTarget.onerror = null
    event.currentTarget.src = "/picture.png"
  }

  return (
    <article className={cardClass} onClick={() => onSelect(product.id)}>
      <img
        className="product-thumb"
        src={imgSrc}
        alt={product.name}
        onError={handleImageError}
      />

      <div>
        <h3 className="product-title">{product.name}</h3>
        <p className="product-meta">Категория: {categoryName}</p>
        <p
          className="product-meta"
          style={
            isLowStock
              ? { color: "var(--danger)", fontWeight: 600 }
              : undefined
          }
        >
          Остаток: {stockLabel}
        </p>
        {product.description && (
          <p className="product-meta">{product.description}</p>
        )}
      </div>

      <div className="price-box">
        {discountPercent > 0 && (
          <span className="price-old">{oldPrice} ₽</span>
        )}
        <span className="price-current"> {currentPrice} ₽</span>
        {discountPercent > 0 && (
          <span className="price-discount discount-badge">
            {" "}
            Скидка -{discountPercent}%
          </span>
        )}
      </div>
    </article>
  )
}

export default ProductCard