function ProductCard({ product, onSelect }) {
  const imgSrc = product.image ? product.image : "/picture.png"
  const cardClass = product.isLowStock
    ? "product-card low-stock"
    : "product-card"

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
        <h3 className="product-title">
          {product.manufacturer_name} | {product.name}
        </h3>
        <p className="product-meta">
          Категория: {product.categoryName || product.category_name}
        </p>
        <p
          className="product-meta"
          style={product.isLowStock ? { color: "var(--danger)", fontWeight: 600 } : undefined}
        >
          Количество: {product.stockLabel}
        </p>
        <p className="product-meta">Состав: {product.composition}</p>
      </div>
      <div className="price-box">
        {product.discountPercent > 0 && (
          <span className="price-old">{product.base_price} ₽</span>
        )}
        <span className="price-current"> {product.discountedPrice} ₽</span>
        {product.discountPercent > 0 && (
          <span className="price-discount discount-badge"> Скидка -{product.discountPercent}%</span>
        )}
      </div>
    </article>
  )
}

export default ProductCard