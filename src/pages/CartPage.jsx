import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageMeta from '../components/layout/PageMeta.jsx';
import Breadcrumbs from '../components/layout/Breadcrumbs.jsx';
import OrderForm from '../components/order/OrderForm.jsx';
import ProductImage from '../components/product/ProductImage.jsx';
import Icon from '../components/ui/Icon.jsx';
import { Reveal } from '../components/ui/Reveal.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatPrice } from '../data/catalog.js';
import { saveAccountRecord } from '../data/account-orders.js';
import { DELIVERY_PRICE, FREE_DELIVERY_FROM } from '../data/home.js';

function CartPage() {
  const { lines, count, subtotal, setQty, removeItem, clearCart } = useCart();
  const { profile } = useAuth();
  const { notify } = useToast();
  const [deliveryMethod, setDeliveryMethod] = useState('courier');
  const [receipt, setReceipt] = useState(null);

  const delivery = deliveryMethod === 'pickup' || subtotal >= FREE_DELIVERY_FROM || subtotal === 0
    ? 0
    : DELIVERY_PRICE;
  const total = subtotal + delivery;
  const checkoutComplete = receipt && lines.length === 0;

  function handleCheckout(details) {
    const number = `SD-${Date.now().toString(36).toUpperCase()}`;
    const deliveryLabel = deliveryMethod === 'pickup' ? 'Самовывоз' : 'Курьерская доставка';
    saveAccountRecord(profile.login, 'orders', {
      ...details,
      id: number,
      date: new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }),
      items: lines.map((line) => `${line.product.title} × ${line.qty}`),
      status: 'processing',
      statusLabel: 'Оформлен',
      deliveryLabel,
      total,
    });
    setReceipt({ number, total, deliveryLabel, ...details });
    clearCart();
    setDeliveryMethod('courier');
    notify({ title: 'Заказ оформлен', text: `${number} · ${formatPrice(total)}`, tone: 'success' });
  }

  const handleRemove = (line) => {
    removeItem(line.id);
    notify({
      title: 'Товар удалён из корзины',
      text: line.product.title,
      tone: 'success',
    });
  };

  const handleClear = () => {
    clearCart();
    notify({ title: 'Корзина очищена', text: 'Добавьте товары из каталога.', tone: 'success' });
  };

  return (
    <>
      <PageMeta
        title="Корзина и оформление — «Стол и дело»"
        description="Корзина «Стол и дело»: товары, количество, стоимость доставки и форма заявки."
      />

      <Breadcrumbs current="Корзина" />

      <section className="page-hero page-hero--compact">
        <Reveal className="page-hero__content">
          <h1 className="page-hero__title">Корзина и заявка</h1>
          <p className="page-hero__text">
            Проверьте состав заказа, выберите доставку и способ оплаты. Поля со звёздочкой обязательны.
          </p>
        </Reveal>
      </section>

      <section className="order-layout cart-layout">
        <Reveal className="order-panel">
          <div className="order-panel__head">
            <h2 className="order-panel__title">
              {checkoutComplete ? 'Заказ оформлен' : lines.length > 0 ? 'Ваш заказ' : 'Данные заявки'}
            </h2>
          </div>

          {checkoutComplete ? (
            <div className="cart-empty" id="request">
              <span className="cart-empty__icon"><Icon name="check" size={26} /></span>
              <p className="cart-empty__title" role="status">Заказ {receipt.number}</p>
              <p className="cart-empty__text">{receipt.deliveryLabel} · {receipt.destination}</p>
              <p className="cart-empty__text">К оплате при получении — {formatPrice(receipt.total)}. {receipt.paymentLabel}.</p>
              <Link className="cart-list__more" to="/account#orders">Мои заказы</Link>
              <Link className="button button--primary" to="/catalog">Продолжить покупки</Link>
            </div>
          ) : lines.length > 0 ? (
            <>
              <ul className="cart-list">
                {lines.map((line) => (
                  <Reveal as="li" className="cart-line" key={line.id}>
                    <Link className="cart-line__media" to={`/product/${line.product.id}`}>
                      <ProductImage product={line.product} sizes="96px" />
                    </Link>

                    <div className="cart-line__body">
                      <Link className="cart-line__title" to={`/product/${line.product.id}`}>
                        {line.product.title}
                      </Link>
                      <span className="cart-line__meta">
                        {formatPrice(line.product.price)}, в наличии {line.product.stock} шт.
                      </span>

                      <div className="cart-line__controls">
                        <div
                          className="quantity"
                          role="group"
                          aria-label={`Количество «${line.product.title}»`}
                        >
                          <button
                            className="quantity__button"
                            type="button"
                            onClick={() => setQty(line.id, line.qty - 1)}
                            disabled={line.qty <= 1}
                            aria-label="Уменьшить количество"
                          >
                            <Icon name="minus" size={16} />
                          </button>
                          <span className="quantity__value" aria-live="polite">
                            {line.qty}
                          </span>
                          <button
                            className="quantity__button"
                            type="button"
                            onClick={() => setQty(line.id, line.qty + 1)}
                            disabled={line.qty >= Math.min(line.product.stock, 99)}
                            aria-label="Увеличить количество"
                          >
                            <Icon name="plus" size={16} />
                          </button>
                        </div>

                        <button
                          className="cart-line__remove"
                          type="button"
                          onClick={() => handleRemove(line)}
                        >
                          <Icon name="close" size={14} />
                          Удалить
                        </button>
                      </div>
                    </div>

                    <span className="cart-line__price">{formatPrice(line.total)}</span>
                  </Reveal>
                ))}
              </ul>

              <div className="cart-list__footer">
                <Link className="cart-list__more" to="/catalog">
                  <Icon name="arrowLeft" size={16} />
                  Добавить ещё товары
                </Link>
                <button className="cart-list__clear" type="button" onClick={handleClear}>
                  Очистить корзину
                </button>
              </div>
            </>
          ) : (
            <div className="cart-empty">
              <span className="cart-empty__icon">
                <Icon name="cart" size={26} />
              </span>
              <p className="cart-empty__title">В корзине пока ничего нет</p>
              <p className="cart-empty__text">
                Добавьте товары из каталога, чтобы оформить их одной заявкой.
              </p>
              <Link className="button button--primary" to="/catalog">
                Перейти в каталог
              </Link>
            </div>
          )}

          {!checkoutComplete && (
            <>
              <h3 className="cart-form__title" id="request">
                <Icon name="edit" size={18} />
                {lines.length > 0 ? 'Оформление заказа' : 'Контактные данные'}
              </h3>

              <OrderForm
                key={lines.length > 0 ? 'checkout' : 'inquiry'}
                checkout={lines.length > 0}
                deliveryMethod={deliveryMethod}
                onDeliveryChange={setDeliveryMethod}
                total={total}
                onCheckout={handleCheckout}
              />
            </>
          )}
        </Reveal>

        {!checkoutComplete && <Reveal className="order-aside">
          <div className="order-summary">
            <h2 className="order-summary__title">Итого</h2>

            <dl className="order-summary__rows">
              <div>
                <dt>Товары ({count})</dt>
                <dd>{formatPrice(subtotal)}</dd>
              </div>
              <div>
                <dt>{deliveryMethod === 'pickup' ? 'Самовывоз' : 'Доставка'}</dt>
                <dd>{count === 0 ? '—' : delivery === 0 ? 'Бесплатно' : formatPrice(delivery)}</dd>
              </div>
              <div className="order-summary__total">
                <dt>Итого</dt>
                <dd>{formatPrice(total)}</dd>
              </div>
            </dl>

            <p className="order-summary__note">
              {count === 0
                ? 'Стоимость доставки рассчитается после добавления товаров.'
                : deliveryMethod === 'pickup'
                  ? 'Самовывоз из выбранного пункта бесплатный.'
                  : delivery === 0
                    ? 'Бесплатная доставка по Москве за один или два дня.'
                    : `До бесплатной доставки осталось ${formatPrice(FREE_DELIVERY_FROM - subtotal)}.`}
            </p>

            <Link className="order-summary__edit" to="/catalog">
              Изменить состав заказа
            </Link>
          </div>

          <div className="order-help">
            <h2 className="order-help__title">Нужна помощь?</h2>
            <p className="order-help__text">
              Позвоните или напишите в чат, если нужна помощь с заказом.
            </p>
            <a className="order-help__link" href="tel:+74951234567">
              <Icon name="phone" size={16} />
              +7 (495) 123-45-67
            </a>
            <a className="order-help__link" href="mailto:hello@shopproject.ru">
              <Icon name="mail" size={16} />
              hello@shopproject.ru
            </a>
          </div>
        </Reveal>}
      </section>
    </>
  );
}

export default CartPage;
