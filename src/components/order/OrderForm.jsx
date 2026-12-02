import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { saveAccountRecord } from '../../data/account-orders.js';
import { formatPrice } from '../../data/catalog.js';
import { isValidPhone, SHOWROOM_POINTS } from '../../data/contacts.js';
import Icon from '../ui/Icon.jsx';

// Источники данных для поля «Тема заявки», как в HTML-версии.
const ORDER_TOPICS = [
  { value: '', label: 'Выберите тему' },
  { value: 'product', label: 'Заказ товара' },
  { value: 'consultation', label: 'Консультация' },
  { value: 'delivery', label: 'Доставка' },
];

const PAYMENT_OPTIONS = [
  { value: 'terminal', label: 'Картой при получении' },
  { value: 'cash', label: 'Наличными при получении' },
];

function OrderForm({ checkout, deliveryMethod, onDeliveryChange, total, onCheckout }) {
  const { notify } = useToast();
  const { profile } = useAuth();
  const [payment, setPayment] = useState(PAYMENT_OPTIONS[0].value);
  const [address, setAddress] = useState(profile.address);
  const [pickup, setPickup] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const phone = form.elements.namedItem('phone');
    phone.setCustomValidity(isValidPhone(phone.value) ? '' : 'Введите российский номер телефона.');
    const name = form.elements.namedItem('name');
    name.setCustomValidity(name.value.trim().length >= 2 ? '' : 'Введите имя.');
    const deliveryAddress = form.elements.namedItem('address');
    deliveryAddress?.setCustomValidity(deliveryAddress.value.trim() ? '' : 'Введите адрес доставки.');
    const fields = Array.from(form.elements);

    fields.forEach((field) => {
      if (field.willValidate) field.removeAttribute('aria-invalid');
    });

    if (!form.checkValidity()) {
      fields.forEach((field) => {
        if (field.willValidate && !field.checkValidity()) {
          field.setAttribute('aria-invalid', 'true');
        }
      });
      setIsSubmitted(false);
      form.reportValidity();
      return;
    }

    const fieldsData = new FormData(form);
    const contacts = {
      name: fieldsData.get('name').trim(),
      email: fieldsData.get('email').trim(),
      phone: phone.value.trim(),
      comment: fieldsData.get('comment').trim(),
    };
    try {
      if (checkout) {
        const paymentLabel = PAYMENT_OPTIONS.find((option) => option.value === payment).label;
        const destination = deliveryMethod === 'courier'
          ? deliveryAddress.value.trim()
          : SHOWROOM_POINTS.find((point) => point.id === fieldsData.get('pickup')).address;
        onCheckout({ ...contacts, destination, paymentLabel });
      } else {
        saveAccountRecord(profile.login, 'requests', {
          ...contacts, topic: fieldsData.get('topic'), date: fieldsData.get('date'),
        });
        setIsSubmitted(true);
        notify({ title: 'Заявка сохранена', tone: 'success' });
      }
    } catch {
      notify({ title: 'Не удалось сохранить данные', text: 'Попробуйте ещё раз.', tone: 'danger' });
    }
  };

  const handleChange = (event) => {
    event.target.removeAttribute('aria-invalid');
    event.target.setCustomValidity('');
    if (isSubmitted) setIsSubmitted(false);
  };

  return (
    <form
      className="order-form order-form--page"
      noValidate
      onSubmit={handleSubmit}
      onChange={handleChange}
      onReset={(event) => {
        for (const field of event.currentTarget.elements) {
          field.removeAttribute('aria-invalid');
          field.setCustomValidity('');
        }
        setIsSubmitted(false);
      }}
    >
      <div className="order-form__field">
        <label className="order-form__label" htmlFor="page-name">
          Имя *
        </label>
        <input
          className="order-form__input"
          id="page-name"
          name="name"
          type="text"
          placeholder="Введите ваше имя"
          defaultValue={profile.name}
          minLength={2}
          autoComplete="given-name"
          required
        />
      </div>

      <div className="order-form__field">
        <label className="order-form__label" htmlFor="page-email">
          E-mail *
        </label>
        <input
          className="order-form__input"
          id="page-email"
          name="email"
          type="email"
          placeholder="example@mail.ru"
          defaultValue={profile.email}
          autoComplete="email"
          required
        />
      </div>

      <div className="order-form__field">
        <label className="order-form__label" htmlFor="page-phone">
          Телефон *
        </label>
        <input
          className="order-form__input"
          id="page-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          placeholder="+7 (900) 000-00-00"
          defaultValue={profile.phone}
          autoComplete="tel"
          aria-describedby="page-phone-hint"
          required
        />
        <small className="order-form__hint" id="page-phone-hint">Например, +7 (900) 000-00-00</small>
      </div>

      {checkout ? (
        <>
          <fieldset className="order-form__group">
            <legend>Способ получения</legend>
            <div className="order-form__choices">
              <label><input type="radio" name="delivery" value="courier"
                checked={deliveryMethod === 'courier'} onChange={() => onDeliveryChange('courier')} /> Курьером</label>
              <label><input type="radio" name="delivery" value="pickup"
                checked={deliveryMethod === 'pickup'} onChange={() => onDeliveryChange('pickup')} /> Самовывоз</label>
            </div>
            {deliveryMethod === 'courier' ? (
              <div className="order-form__field">
                <label className="order-form__label" htmlFor="page-address">Адрес доставки *</label>
                <input className="order-form__input" id="page-address" name="address" autoComplete="street-address"
                  placeholder="Город, улица, дом, квартира" value={address}
                  onChange={(event) => setAddress(event.target.value)} required />
              </div>
            ) : (
              <div className="order-form__field">
                <label className="order-form__label" htmlFor="page-pickup">Пункт самовывоза *</label>
                <select className="order-form__select" id="page-pickup" name="pickup" required value={pickup}
                  onChange={(event) => setPickup(event.target.value)}>
                  <option value="">Выберите пункт</option>
                  {SHOWROOM_POINTS.map((point) => (
                    <option key={point.id} value={point.id}>{point.address}</option>
                  ))}
                </select>
              </div>
            )}
          </fieldset>
          <fieldset className="order-form__group">
            <legend>Способ оплаты</legend>
            <div className="order-form__choices">
              {PAYMENT_OPTIONS.map((option) => (
                <label key={option.value}>
                  <input type="radio" name="payment" value={option.value}
                    checked={payment === option.value} onChange={() => setPayment(option.value)} />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>
        </>
      ) : (
        <>
          <div className="order-form__field">
            <label className="order-form__label" htmlFor="page-date">Дата связи</label>
            <input className="order-form__input" id="page-date" name="date" type="date" />
          </div>
          <div className="order-form__field">
            <label className="order-form__label" htmlFor="page-topic">Тема заявки *</label>
            <select className="order-form__select" id="page-topic" name="topic" required>
              {ORDER_TOPICS.map((topic) => <option key={topic.value} value={topic.value}>{topic.label}</option>)}
            </select>
          </div>
        </>
      )}

      <div className="order-form__field order-form__field--wide">
        <label className="order-form__label" htmlFor="page-comment">
          Комментарий
        </label>
        <textarea
          className="order-form__textarea"
          id="page-comment"
          name="comment"
          rows={3}
          placeholder="Укажите дополнительную информацию"
        />
      </div>

      <div className="order-form__field order-form__field--checkbox">
        <label className="order-form__label">
          <input
            className="order-form__input"
            name="agreement"
            type="checkbox"
            required
          />
          {checkout ? 'Подтверждаю данные заказа *' : 'Я согласен на обработку данных *'}
        </label>
      </div>

      <div className="order-form__actions">
        {!checkout && <button className="button button--secondary" type="reset">Очистить</button>}
        <button className="button button--primary" type="submit">
          {checkout ? `Оформить заказ · ${formatPrice(total)}` : 'Сохранить заявку'}
        </button>
      </div>

      {isSubmitted && (
        <p className="order-form__notice" role="status">
          <Icon name="check" size={18} />
          Заявка сохранена.
        </p>
      )}
    </form>
  );
}

export default OrderForm;
