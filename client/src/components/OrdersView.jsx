import { useState } from "react"
import { api } from "../services/api"

function isAdminRole(role) {
  return ["админ", "admin"].includes(String(role || "").toLowerCase())
}

function isStaffRole(role) {
  return ["менеджер", "админ", "manager", "admin"].includes(
    String(role || "").toLowerCase()
  )
}

function formatDate(value) {
  if (!value) return "—"
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleString("ru-RU")
}

export default function OrdersView({
  orders,
  setOrders,
  user,
  onRefresh,
  onProductsChanged,
  setNotice,
}) {
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState("")

  const isAdmin = isAdminRole(user?.role)
  const isStaff = isStaffRole(user?.role)

  const handleStatusChange = async (orderId, nextStatus) => {
    if (!user?.id) return
    setActionError("")
    setBusyId(orderId)

    try {
      const updated = await api.updateOrderStatus(orderId, nextStatus, user.id)
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                ...(updated && typeof updated === "object" ? updated : {}),
                status: updated?.status || nextStatus,
              }
            : o
        )
      )

      if (nextStatus === "cancelled" && onProductsChanged) {
        await onProductsChanged()
      }
      if (onRefresh) {
        await onRefresh()
      }

      setNotice?.({
        type: "info",
        title: "Статус обновлён",
        message:
          nextStatus === "cancelled"
            ? `Заказ №${orderId} отменён, остаток возвращён на склад.`
            : `Заказ №${orderId} переведён в статус "${nextStatus}".`,
      })
    } catch (err) {
      setActionError(err.message || "Не удалось обновить статус заказа")
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (orderId) => {
    if (!user?.id || !isAdmin) return
    setActionError("")
    setBusyId(orderId)

    try {
      await api.deleteOrder(orderId, user.id)
      setOrders((prev) => prev.filter((o) => o.id !== orderId))
      setNotice?.({
        type: "info",
        title: "Заказ удалён",
        message: `Заказ №${orderId} удалён.`,
      })
    } catch (err) {
      setActionError(err.message || "Не удалось удалить заказ")
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      {busyId !== null && <p>Загрузка...</p>}

      {actionError && (
        <p className="error-text" role="alert">
          {actionError}
        </p>
      )}

      {!orders || orders.length === 0 ? (
        <p>Заказов пока нет.</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>№</th>
              <th>Дата</th>
              <th>Клиент</th>
              <th>Товар</th>
              <th>Кол-во</th>
              <th>Итого</th>
              <th>Статус</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => {
              const status = order.status || "new"
              const isCancelled = status === "cancelled"
              const isCompleted = status === "completed"
              const isRowBusy = busyId === order.id

              const clientName =
                order.User?.fullName ||
                order.user?.fullName ||
                order.User?.login ||
                order.client_full_name ||
                `ID ${order.userId ?? order.user_id ?? "—"}`

              const productName =
                order.Product?.name ||
                order.product?.name ||
                order.product_name ||
                `Товар #${order.productId ?? order.product_id ?? "—"}`

              const quantity = Number(order.quantity ?? 0)
              const totalPrice = Number(order.totalPrice ?? 0)

              return (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  <td>{formatDate(order.createdAt || order.order_date)}</td>
                  <td>{clientName}</td>
                  <td>{productName}</td>
                  <td>{quantity} шт.</td>
                  <td>
                    <strong>{totalPrice} ₽</strong>
                  </td>
                  <td>{status}</td>
                  <td>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {!isCancelled && (
                        <button
                          type="button"
                          className="btn"
                          disabled={isRowBusy}
                          onClick={() => handleStatusChange(order.id, "cancelled")}
                        >
                          {isRowBusy ? "Загрузка..." : "Отменить"}
                        </button>
                      )}

                      {isStaff && !isCancelled && !isCompleted && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={isRowBusy}
                          onClick={() => handleStatusChange(order.id, "completed")}
                        >
                          {isRowBusy ? "Загрузка..." : "Завершить"}
                        </button>
                      )}

                      {isAdmin && (
                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={isRowBusy}
                          onClick={() => handleDelete(order.id)}
                        >
                          {isRowBusy ? "Загрузка..." : "Удалить"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}