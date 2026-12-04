import { useState } from "react"

export default function OrdersView({
  orders,
  setOrders,
  products = [],
  setProducts,
  users,
  user,
  targetClient,
  setTargetClient,
  onDeleteOrder,
  onSelectProduct,
}) {
  const clients = users.filter((u) => u.role_code === "client")
  const isAdmin = user?.role_code === "admin"
  const canCreate = isAdmin || user?.role_code === "manager"

  const [query, setQuery] = useState("")
  const [pickedProduct, setPickedProduct] = useState(null)
  const [variantId, setVariantId] = useState("")
  const [qty, setQty] = useState(1)
  const [draft, setDraft] = useState([])

  const getAvailable = (v) => {
    const reserved = draft
      .filter((d) => Number(d.variant_id) === Number(v.id))
      .reduce((s, d) => s + Number(d.quantity), 0)
    return Math.max(0, Number(v.quantity) - reserved)
  }

  const foundProducts = products.filter((p) =>
    p.name.toLowerCase().includes(query.trim().toLowerCase())
  )
  const currentVariant = pickedProduct?.variants?.find(
    (v) => Number(v.id) === Number(variantId)
  )
  const currentAvailable = currentVariant ? getAvailable(currentVariant) : 0

  const openVariantStep = (prod) => {
    setPickedProduct(prod)
    const first = prod.variants?.find((v) => getAvailable(v) > 0)
    setVariantId(first ? String(first.id) : "")
    setQty(1)
  }

  const addToDraft = () => {
    const n = Number(qty)
    if (!pickedProduct || !currentVariant || !Number.isInteger(n) || n < 1) return
    if (n > currentAvailable) return

    setDraft((prev) => {
      const idx = prev.findIndex((d) => Number(d.variant_id) === Number(currentVariant.id))
      if (idx !== -1) {
        return prev.map((d, i) => (i === idx ? { ...d, quantity: Number(d.quantity) + n } : d))
      }
      return [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          product_id: pickedProduct.id,
          product_name: pickedProduct.name,
          manufacturer_name: pickedProduct.manufacturer_name || "",
          variant_id: currentVariant.id,
          size: currentVariant.size,
          quantity: n,
          unit_price: pickedProduct.discountedPrice ?? pickedProduct.base_price,
        },
      ]
    })
    setPickedProduct(null)
  }

  const saveOrder = () => {
    if (!draft.length) return
    const customer = targetClient || user
    const nextId = orders.length ? Math.max(...orders.map((o) => Number(o.id) || 0)) + 1 : 1

    setProducts((prev) =>
      prev.map((p) => ({
        ...p,
        variants: (p.variants || []).map((v) => {
          const used = draft
            .filter((d) => Number(d.variant_id) === Number(v.id))
            .reduce((s, d) => s + Number(d.quantity), 0)
          return used ? { ...v, quantity: Math.max(0, Number(v.quantity) - used) } : v
        }),
      }))
    )

    setOrders((prev) => [
      {
        id: nextId,
        user_id: customer.id,
        client_full_name: customer.full_name,
        order_date: new Date().toISOString().slice(0, 10),
        items: draft,
      },
      ...prev,
    ])
    setDraft([])
    setQuery("")
  }

  const removeItem = (orderId, item, idx) => {
    if (!isAdmin) return
    setProducts((prev) =>
      prev.map((p) => ({
        ...p,
        variants: (p.variants || []).map((v) =>
          Number(v.id) === Number(item.variant_id)
            ? { ...v, quantity: Number(v.quantity) + Number(item.quantity) }
            : v
        ),
      }))
    )
    setOrders((prev) =>
      prev
        .map((o) =>
          o.id === orderId
            ? {
                ...o,
                items: o.items.filter((it, i) =>
                  item.id != null && it.id != null ? it.id !== item.id : i !== idx
                ),
              }
            : o
        )
        .filter((o) => o.items.length > 0)
    )
  }

  const draftSum = draft.reduce((s, i) => s + i.quantity * i.unit_price, 0)

  return (
    <div>
      {canCreate && (
        <div className="panel" style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 10 }}>
            <label htmlFor="target-client-select">
              <strong>Клиент: </strong>
            </label>
            <select
              id="target-client-select"
              className="select"
              value={targetClient?.id || user.id}
              onChange={(e) => {
                const found = clients.find((c) => c.id === Number(e.target.value))
                setTargetClient(found || user)
              }}
            >
              <option value={user.id}>На себя ({user.full_name})</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.login})
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            className="input"
            placeholder="Поиск по каталогу..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ marginBottom: 8 }}
          />

          {foundProducts.map((p) => (
            <div key={p.id} style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
              <span>
                {p.manufacturer_name} — {p.name} ({p.discountedPrice ?? p.base_price} ₽)
              </span>
              <button type="button" className="btn" onClick={() => openVariantStep(p)}>
                Выбрать размер и кол-во
              </button>
            </div>
          ))}

          {pickedProduct && (
            <div style={{ marginTop: 8, display: "flex", gap: 8, alignItems: "center" }}>
              <strong>{pickedProduct.name}:</strong>
              <select className="select" value={variantId} onChange={(e) => setVariantId(e.target.value)}>
                {(pickedProduct.variants || []).map((v) => {
                  const left = getAvailable(v)
                  return (
                    <option key={v.id} value={v.id} disabled={left <= 0}>
                      Разм. {v.size} (ост. {left})
                    </option>
                  )
                })}
              </select>
              <input
                type="number"
                className="input"
                min={1}
                max={currentAvailable || 1}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                style={{ width: 70 }}
              />
              <button
                type="button"
                className="btn btn-primary"
                disabled={!currentVariant || currentAvailable <= 0}
                onClick={addToDraft}
              >
                Добавить
              </button>
            </div>
          )}

          {draft.length > 0 && (
            <div style={{ marginTop: 10 }}>
              {draft.map((d) => (
                <div key={d.id}>
                  {d.manufacturer_name} {d.product_name}, разм. {d.size}, {d.quantity} шт. × {d.unit_price} ₽{" "}
                  <button
                    type="button"
                    className="btn btn-danger"
                    style={{ padding: "1px 6px" }}
                    onClick={() => setDraft((prev) => prev.filter((x) => x.id !== d.id))}
                  >
                    ×
                  </button>
                </div>
              ))}
              <div style={{ marginTop: 6 }}>
                <strong>Итого: {draftSum} ₽</strong>{" "}
                <button type="button" className="btn btn-primary" onClick={saveOrder}>
                  Оформить заказ
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {orders.length === 0 ? (
        <p>Заказов пока нет.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>№</th>
              <th>Дата</th>
              <th>Клиент</th>
              <th>Состав заказа</th>
              <th>Итого</th>
              {canCreate && <th>Действия</th>}
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => {
              const total = order.items.reduce((s, i) => s + i.quantity * i.unit_price, 0)
              return (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  <td>
                    {isAdmin ? (
                      <input
                        type="date"
                        className="input"
                        style={{ width: "auto", padding: "4px 6px" }}
                        value={order.order_date}
                        onChange={(e) =>
                          setOrders((prev) =>
                            prev.map((o) => (o.id === order.id ? { ...o, order_date: e.target.value } : o))
                          )
                        }
                      />
                    ) : (
                      order.order_date
                    )}
                  </td>
                  <td>{order.client_full_name}</td>
                  <td>
                    {order.items.map((item, idx) => {
                      const prod = products.find((p) => Number(p.id) === Number(item.product_id))
                      const maker = item.manufacturer_name || prod?.manufacturer_name || ""
                      return (
                        <div key={item.id ?? idx} style={{ marginBottom: 4 }}>
                          <button
                            type="button"
                            className="btn"
                            style={{ padding: "2px 6px", marginRight: 6 }}
                            onClick={() => onSelectProduct(item.product_id)}
                          >
                            {maker ? `${maker} — ` : ""}
                            {item.product_name}
                          </button>
                          <span>
                            (разм. {item.size}, {item.quantity} шт. × {item.unit_price} ₽)
                          </span>
                          {isAdmin && (
                            <button
                              type="button"
                              className="btn btn-danger"
                              style={{ padding: "2px 6px", marginLeft: 6 }}
                              onClick={() => removeItem(order.id, item, idx)}
                            >
                              ×
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </td>
                  <td>
                    <strong>{total} ₽</strong>
                  </td>
                  {canCreate && (
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => onDeleteOrder(order.id)}
                      >
                        Удалить
                      </button>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}