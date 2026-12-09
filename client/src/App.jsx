import { useCallback, useEffect, useState } from "react";
import { api } from "./services/api";
import { clearSavedUser, getSavedUser, saveUser } from "./services/storage";
import ProductCard from "./components/ProductCard";
import ProductDetailView from "./components/ProductDetailView";
import OrdersView from "./components/OrdersView";

const COMPANY_NAME = "Магазин обуви";

const PAGE_TITLES = {
  catalog: `${COMPANY_NAME} — Каталог`,
  detail: `${COMPANY_NAME} — Карточка товара`,
  login: `${COMPANY_NAME} — Авторизация`,
  orders: `${COMPANY_NAME} — Заказы`,
};

export default function App() {
  
  const [user, setUser] = useState(() => getSavedUser());
  const [loginInput, setLoginInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  const [catalogLoading, setCatalogLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [pageError, setPageError] = useState("");

  const [screen, setScreen] = useState("catalog");
  const [prevScreen, setPrevScreen] = useState("catalog");
  const [selectedProductId, setSelectedProductId] = useState(null);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sortBy, setSortBy] = useState("");

  const [notice, setNotice] = useState(null);

  useEffect(() => {
    document.title = PAGE_TITLES[screen] || COMPANY_NAME;
  }, [screen]);

  const loadCategories = useCallback(async () => {
    try {
      const data = await api.getCategories();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setPageError(err.message || "Не удалось загрузить категории");
    }
  }, []);

  const loadProducts = useCallback(async (filters = {}) => {
    setCatalogLoading(true);
    setPageError("");
    try {
      const data = await api.getProducts({
        search: filters.search ?? "",
        categoryId: filters.categoryId ?? "",
        sort: filters.sort ?? "",
      });
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      setPageError(err.message || "Не удалось загрузить товары");
      setProducts([]);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const loadOrders = useCallback(async (currentUser) => {
    if (!currentUser?.id) return;
    setOrdersLoading(true);
    setPageError("");
    try {
      const data = await api.getOrders(currentUser.id);
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setPageError(err.message || "Не удалось загрузить заказы");
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    if (user) {
      loadProducts({ search, categoryId, sort: sortBy });
    } else {
      loadProducts({ search: "", categoryId: "", sort: "" });
    }
  }, [user, search, categoryId, sortBy, loadProducts]);

  useEffect(() => {
    if (screen === "orders" && user?.id) {
      loadOrders(user);
    }
  }, [screen, user, loadOrders]);

  const navigateTo = (nextScreen) => {
    setPageError("");
    if (nextScreen === "login") {
      setLoginError("");
    }
    setPrevScreen(screen);
    setScreen(nextScreen);
  };

  const handleBack = () => {
    setPageError("");
    if (prevScreen && prevScreen !== screen) {
      setScreen(prevScreen);
    } else {
      setScreen("catalog");
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    const cleanedLogin = loginInput.trim();

    if (!cleanedLogin) {
      setLoginError("Введите логин пользователя.");
      return;
    }

    setLoginError("");
    setLoginLoading(true);

    try {
      const loggedUser = await api.login(cleanedLogin);
      saveUser(loggedUser);
      setUser(loggedUser);
      setLoginInput("");
      setScreen("catalog");
      setNotice({
        type: "info",
        title: "Вход выполнен",
        message: `Добро пожаловать, ${loggedUser.fullName} (${loggedUser.role}).`,
      });
    } catch (err) {
      setLoginError(err.message || "Неверный логин");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    clearSavedUser();
    setUser(null);
    setOrders([]);
    setSearch("");
    setCategoryId("");
    setSortBy("");
    setScreen("catalog");
  };

  const handleOrderCreated = async () => {
    setNotice({
      type: "info",
      title: "Заказ оформлен",
      message: "Заказ успешно создан, остаток на складе обновлён.",
    });
    await loadProducts(
      user ? { search, categoryId, sort: sortBy } : { search: "", categoryId: "", sort: "" }
    );
  };

  return (
    <div>
      <header className="app-header">
        <div className="brand" onClick={() => navigateTo("catalog")}>
          <img src="/logo.png" alt="Логотип" />
          <div>
            <div className="brand-title">{COMPANY_NAME}</div>
            <div className="brand-subtitle">Каталог и заказы</div>
          </div>
        </div>

        <div className="header-actions">
          {user && (
            <button
              type="button"
              className="btn"
              onClick={() => navigateTo("orders")}
            >
              Заказы
            </button>
          )}

          {user ? (
            <>
              <div className="user-badge">
                <div className="user-fio">{user.fullName}</div>
                <div className="user-role">{user.role}</div>
              </div>
              <button type="button" className="btn" onClick={handleLogout}>
                Выйти
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigateTo("login")}
            >
              Войти
            </button>
          )}
        </div>
      </header>

      <main className="container">
        {notice && (
          <div className={`notice notice-${notice.type}`}>
            <div className="notice-body">
              <strong>{notice.title}: </strong>
              <span>{notice.message}</span>
            </div>
            <button
              type="button"
              className="btn"
              onClick={() => setNotice(null)}
            >
              Закрыть
            </button>
          </div>
        )}

        {pageError && (
          <div className="notice notice-error" role="alert">
            <div className="notice-body">
              <strong>Ошибка: </strong>
              <span>{pageError}</span>
            </div>
            <button
              type="button"
              className="btn"
              onClick={() => setPageError("")}
            >
              Закрыть
            </button>
          </div>
        )}

        {/* Экран 1: Авторизация */}
        {screen === "login" && (
          <div className="panel login-box">
            <div className="page-bar">
              <h1>Авторизация</h1>
              <button type="button" className="btn" onClick={handleBack}>
                ← Назад
              </button>
            </div>

            <form onSubmit={handleLogin} noValidate>
              <label htmlFor="login-input">
                <strong>Логин пользователя:</strong>
              </label>
              <input
                id="login-input"
                className="input"
                value={loginInput}
                onChange={(event) => setLoginInput(event.target.value)}
                placeholder="Например: client1, manager1, admin1"
                disabled={loginLoading}
              />

              {loginError && (
                <p className="error-text" role="alert">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: "100%", marginTop: 12 }}
                disabled={loginLoading}
              >
                {loginLoading ? "Загрузка..." : "Войти"}
              </button>
            </form>
          </div>
        )}

        {/* Экран 2: Каталог */}
        {screen === "catalog" && (
          <div>
            <div className="page-bar">
              <h1>Каталог товаров</h1>
            </div>

            {user !== null && (
              <div className="filters-bar">
                <input
                  placeholder="Поиск по названию и описанию..."
                  className="input"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                <select
                  className="select"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">Все категории</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>

                <select
                  className="select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="">Без сортировки</option>
                  <option value="price_asc">Цена: по возрастанию</option>
                  <option value="price_desc">Цена: по убыванию</option>
                </select>
              </div>
            )}

            <div className="panel">
              {catalogLoading ? (
                <p>Загрузка...</p>
              ) : products.length > 0 ? (
                products.map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    onSelect={(id) => {
                      setSelectedProductId(id);
                      navigateTo("detail");
                    }}
                  />
                ))
              ) : (
                <span>Ничего не найдено</span>
              )}
            </div>
          </div>
        )}

        {/* Экран 3: Карточка товара */}
        {screen === "detail" && (
          <div className="panel">
            <ProductDetailView
              productId={selectedProductId}
              user={user}
              onBack={handleBack}
              onOrderCreated={handleOrderCreated}
            />
          </div>
        )}

        {/* Экран 4: Заказы */}
        {screen === "orders" && user && (
          <div className="panel">
            <div className="page-bar">
              <h1>Заказы ({user.role})</h1>
              <button type="button" className="btn" onClick={handleBack}>
                ← Назад
              </button>
            </div>

            {ordersLoading ? (
              <p>Загрузка...</p>
            ) : (
              <OrdersView
                orders={orders}
                setOrders={setOrders}
                user={user}
                onRefresh={() => loadOrders(user)}
                onProductsChanged={() =>
                  loadProducts(
                    user
                      ? { search, categoryId, sort: sortBy }
                      : { search: "", categoryId: "", sort: "" }
                  )
                }
                setNotice={setNotice}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}