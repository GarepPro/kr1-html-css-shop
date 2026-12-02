import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AccountAuthForm from '../components/account/AccountAuthForm.jsx';
import PageMeta from '../components/layout/PageMeta.jsx';
import Breadcrumbs from '../components/layout/Breadcrumbs.jsx';
import ProductCard from '../components/product/ProductCard.jsx';
import Icon from '../components/ui/Icon.jsx';
import { Reveal } from '../components/ui/Reveal.jsx';
import { useFavorites } from '../context/FavoritesContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { DEMO_LOGIN } from '../data/account-auth.js';
import { readAccountRecords } from '../data/account-orders.js';
import { CATALOG_PRODUCTS, formatPrice } from '../data/catalog.js';
import {
  ACCOUNT_ADDRESSES,
  ACCOUNT_NOTIFICATIONS,
  ACCOUNT_ORDERS,
  ACCOUNT_POINTS_HISTORY,
  ACCOUNT_USER,
} from '../data/contacts.js';

// Вкладки личного кабинета. id совпадает с hash в адресе (#orders).
const TABS = [
  { id: 'overview', label: 'Обзор', icon: 'grid' },
  { id: 'orders', label: 'Заказы', icon: 'box' },
  { id: 'favorites', label: 'Избранное', icon: 'heart' },
  { id: 'points', label: 'Баллы', icon: 'gift' },
  { id: 'settings', label: 'Настройки', icon: 'settings' },
];

function AccountPage() {
  const { profile, signOut } = useAuth();
  const { notify } = useToast();
  const { state } = useLocation();
  const navigate = useNavigate();

  function handleSignIn(registering) {
    notify({ title: registering ? 'Аккаунт создан' : 'Вы вошли в аккаунт', tone: 'success' });
    const destination = state?.returnTo;
    if (typeof destination === 'string' && /^\/(?![\/\\])/.test(destination)) {
      navigate(destination, { replace: true });
    }
  }

  function handleSignOut() {
    try {
      signOut();
      notify({ title: 'Вы вышли из аккаунта', tone: 'success' });
    } catch {
      notify({ title: 'Не удалось завершить сеанс', text: 'Хранилище браузера недоступно.', tone: 'danger' });
    }
  }

  return (
    <>
      <PageMeta
        title="Личный кабинет — «Стол и дело»"
        description="Личный кабинет «Стол и дело»: заказы, бонусные баллы, избранное, адреса доставки и настройки профиля."
      />
      <Breadcrumbs current="Личный кабинет" />
      {profile
        ? <AccountDashboard profile={profile} onSignOut={handleSignOut} />
        : <AccountAuthForm onSuccess={handleSignIn} />}
    </>
  );
}

function AccountDashboard({ profile, onSignOut }) {
  const { hash } = useLocation();
  const { favorites, toggleFavorite } = useFavorites();
  const { notify } = useToast();
  const { preference, setTheme } = useTheme();
  const [tab, setTab] = useState('overview');
  const [notificationsOn, setNotificationsOn] = useState(true);

  // Вкладка синхронизирована с hash: /account#favorites открывает избранное.
  useEffect(() => {
    const next = hash.replace('#', '');
    if (TABS.some((item) => item.id === next)) setTab(next);
  }, [hash]);

  const favoriteProducts = CATALOG_PRODUCTS.filter((product) => favorites.includes(product.id));
  const isDemo = profile.login === DEMO_LOGIN;
  const [savedOrders] = useState(() => readAccountRecords(profile.login));
  const orders = isDemo ? [...savedOrders, ...ACCOUNT_ORDERS] : savedOrders;
  const notices = isDemo ? ACCOUNT_NOTIFICATIONS : [];
  const addresses = isDemo ? ACCOUNT_ADDRESSES : profile.address
    ? [{ id: 'profile', title: 'Адрес доставки', text: profile.address, isDefault: true }]
    : [];
  const pointsHistory = isDemo ? ACCOUNT_POINTS_HISTORY : [];
  const unread = notices.filter((item) => item.unread).length;

  const handleToggleFavorite = (product) => {
    const added = toggleFavorite(product.id);
    notify({
      title: added ? 'Добавлено в избранное' : 'Удалено из избранного',
      text: product.title,
      tone: 'success',
    });
  };

  return (
    <>
      <section className="account-hero">
        <Reveal className="account-profile">
          <span className="account-profile__avatar" aria-hidden="true">
            {isDemo ? ACCOUNT_USER.initials : profile.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}
          </span>
          <div className="account-profile__body">
            <h1 className="account-profile__name">{profile.name}</h1>
            <p className="account-profile__membership">
              {isDemo ? `Клиент с ${ACCOUNT_USER.memberSince}, уровень ${ACCOUNT_USER.level}` : 'Новый покупатель'}
            </p>
            {(profile.email || profile.phone) && (
                <p className="account-profile__contacts">
                  {profile.email && <span>{profile.email}</span>}
                  {profile.phone && <span>{profile.phone}</span>}
                </p>
            )}
            {isDemo && (
                <div className="level-bar">
                  <span className="level-bar__track">
                    <span
                      className="level-bar__fill"
                      style={{ width: `${ACCOUNT_USER.levelProgress}%` }}
                    />
                  </span>
                  <span className="level-bar__hint">
                    {ACCOUNT_USER.pointsToNext} баллов до уровня {ACCOUNT_USER.nextLevel}
                  </span>
                </div>
            )}
          </div>

          <button
            className="button button--ghost button--sm account-profile__edit"
            type="button"
            onClick={onSignOut}
          >
            <Icon name="logout" size={16} />
            Выйти
          </button>
        </Reveal>

        <ul className="account-metrics">
          <Reveal as="li" className="account-metric">
            <span className="account-metric__label">Баллы</span>
            <span className="account-metric__value">{isDemo ? ACCOUNT_USER.points : 0}</span>
            <span className="account-metric__note">1 балл = 1 ₽</span>
          </Reveal>
          <Reveal as="li" className="account-metric">
            <span className="account-metric__label">Заказы</span>
            <span className="account-metric__value">{savedOrders.length + (isDemo ? ACCOUNT_USER.ordersTotal : 0)}</span>
            <span className="account-metric__note">за всё время</span>
          </Reveal>
          <Reveal as="li" className="account-metric">
            <span className="account-metric__label">Избранное</span>
            <span className="account-metric__value">{favorites.length}</span>
            <span className="account-metric__note">товаров</span>
          </Reveal>
          <Reveal as="li" className="account-metric">
            <span className="account-metric__label">Уведомления</span>
            <span className="account-metric__value">{unread}</span>
            <span className="account-metric__note">новых</span>
          </Reveal>
        </ul>
      </section>

      <section className="account-layout">
        <nav className="account-tabs" aria-label="Разделы кабинета">
          <ul className="account-tabs__list">
            {TABS.map((item) => (
              <li key={item.id}>
                <button
                  className={
                    tab === item.id
                      ? 'account-tabs__item account-tabs__item--active'
                      : 'account-tabs__item'
                  }
                  type="button"
                  aria-pressed={tab === item.id}
                  onClick={() => setTab(item.id)}
                >
                  <Icon name={item.icon} size={18} />
                  {item.label}
                </button>
              </li>
            ))}
          </ul>

          <div className="account-tabs__help">
            <Icon name="chat" size={18} />
            <p>Вопросы по заказам принимаем в чате.</p>
          </div>
        </nav>

        <div className="account-content">
          {tab === 'overview' && (
            <div className="account-grid">
              <Reveal className="account-card account-card--wide">
                <header className="account-card__head">
                  <h2 className="account-card__title">Последние заказы</h2>
                  <Link className="account-card__link" to="/account#orders">
                    Все заказы
                  </Link>
                </header>

                {!orders.length && <p>У вас пока нет заказов.</p>}
                {orders.slice(0, 2).map((order) => (
                  <article className="order-row" key={order.id}>
                    <span className={`order-row__status order-row__status--${order.status}`}>
                      {order.statusLabel}
                    </span>
                    <span className="order-row__body">
                      <span className="order-row__id">{order.id}</span>
                      <span className="order-row__items">{order.items.join(', ')}</span>
                    </span>
                    <span className="order-row__meta">
                      <span>{order.date}</span>
                      <strong>{formatPrice(order.total)}</strong>
                    </span>
                  </article>
                ))}
              </Reveal>

              <Reveal className="account-card">
                <header className="account-card__head">
                  <h2 className="account-card__title">Уведомления</h2>
                </header>
                {!notices.length && <p>Новых уведомлений пока нет.</p>}
                <ul className="notice-list">
                  {notices.map((item) => (
                    <li
                      className={
                        item.unread ? 'notice-list__item notice-list__item--unread' : 'notice-list__item'
                      }
                      key={item.id}
                    >
                      <span className="notice-list__title">{item.title}</span>
                      <span className="notice-list__text">{item.text}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>

              <Reveal className="account-card">
                <header className="account-card__head">
                  <h2 className="account-card__title">Адреса доставки</h2>
                </header>
                {!addresses.length && <p>Сохранённых адресов пока нет.</p>}
                <ul className="address-list">
                  {addresses.map((address) => (
                    <li className="address-list__item" key={address.id}>
                      <span className="address-list__icon">
                        <Icon name="pin" size={16} />
                      </span>
                      <span className="address-list__body">
                        <strong>{address.title}</strong>
                        <span>{address.text}</span>
                      </span>
                      {address.isDefault && (
                        <span className="address-list__badge">по умолчанию</span>
                      )}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          )}

          {tab === 'orders' && (
            <div className="account-card">
              <header className="account-card__head">
                <h2 className="account-card__title">История заказов</h2>
                <span className="account-card__hint">Заказов в истории: {orders.length}</span>
              </header>

              {!orders.length && <p>У вас пока нет заказов.</p>}
              <ul className="orders-list">
                {orders.map((order) => (
                  <li className="orders-list__item" key={order.id}>
                    <div className="orders-list__head">
                      <span className="order-row__id">{order.id}</span>
                      <span className={`order-row__status order-row__status--${order.status}`}>
                        {order.statusLabel}
                      </span>
                      <span className="orders-list__total">{formatPrice(order.total)}</span>
                    </div>
                    <p className="orders-list__items">{order.items.join(', ')}</p>
                    <div className="orders-list__footer">
                      <span className="orders-list__date">{order.date}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === 'favorites' && (
            <div className="account-card" id="favorites-panel">
              <header className="account-card__head">
                <h2 className="account-card__title">Избранное</h2>
                <span className="account-card__hint">{favoriteProducts.length} товаров</span>
              </header>

              {favoriteProducts.length > 0 ? (
                <div className="products-grid products-grid--compact">
                  {favoriteProducts.map((product) => (
                    <div className="account-favorite" key={product.id}>
                      <ProductCard product={product} />
                      <button
                        className="account-favorite__remove"
                        type="button"
                        onClick={() => handleToggleFavorite(product)}
                      >
                        <Icon name="close" size={14} />
                        Убрать из избранного
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <span className="empty-state__icon">
                    <Icon name="heart" size={26} />
                  </span>
                  <h3 className="empty-state__title">Пока пусто</h3>
                  <p className="empty-state__text">
                    Нажмите на сердце в карточке товара, чтобы добавить его в избранное.
                  </p>
                  <Link className="button button--primary" to="/catalog">
                    Перейти в каталог
                  </Link>
                </div>
              )}
            </div>
          )}

          {tab === 'points' && (
            <div className="account-grid">
              <div className="account-card account-card--balance">
                <span className="account-card__label">Бонусный баланс</span>
                <span className="account-card__balance">
                  {formatPrice(isDemo ? ACCOUNT_USER.bonusBalance : 0)}
                </span>
                <p className="account-card__text">
                  Баллы начисляются за покупки и отзывы, списываются при оплате следующего заказа.
                </p>
              </div>

              <div className="account-card">
                <header className="account-card__head">
                  <h2 className="account-card__title">История баллов</h2>
                </header>
                <ul className="points-list">
                  {pointsHistory.map((item) => (
                    <li className="points-list__item" key={item.id}>
                      <span className="points-list__date">{item.date}</span>
                      <span className="points-list__title">{item.title}</span>
                      <span
                        className={
                          item.points.startsWith('+')
                            ? 'points-list__value points-list__value--plus'
                            : 'points-list__value'
                        }
                      >
                        {item.points}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="account-card">
              <header className="account-card__head">
                <h2 className="account-card__title">Настройки профиля</h2>
              </header>

              <div className="settings-list">
                <div className="settings-row">
                  <span className="settings-row__body">
                    <strong>Тема оформления</strong>
                    <span>Светлая, тёмная или как в системе</span>
                  </span>
                  <div className="segmented" role="group" aria-label="Тема оформления">
                    {[
                      { value: 'light', label: 'Светлая' },
                      { value: 'dark', label: 'Тёмная' },
                      { value: 'system', label: 'Системная' },
                    ].map((option) => (
                      <button
                        className={
                          preference === option.value
                            ? 'segmented__item segmented__item--active'
                            : 'segmented__item'
                        }
                        type="button"
                        key={option.value}
                        aria-pressed={preference === option.value}
                        onClick={() => setTheme(option.value)}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row">
                  <span className="settings-row__body">
                    <strong>Уведомления</strong>
                    <span>Напоминания о заказах и бонусах</span>
                  </span>
                  <label className="switch">
                    <input
                      className="switch__input"
                      type="checkbox"
                      checked={notificationsOn}
                      onChange={(event) => setNotificationsOn(event.target.checked)}
                    />
                    <span className="switch__track" aria-hidden="true" />
                    <span className="visually-hidden">Уведомления о заказах</span>
                  </label>
                </div>

                {profile.email && (
                  <div className="settings-row">
                    <span className="settings-row__body">
                      <strong>E-mail</strong>
                      <span>{profile.email}</span>
                    </span>
                  </div>
                )}

                <div className="settings-row">
                  <span className="settings-row__body">
                    <strong>Логин</strong>
                    <span>{profile.login}</span>
                  </span>
                </div>
              </div>

              <button
                className="button button--ghost button--block"
                type="button"
                onClick={onSignOut}
              >
                <Icon name="logout" size={16} />
                Выйти из аккаунта
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export default AccountPage;
