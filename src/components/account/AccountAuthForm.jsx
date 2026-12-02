import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { isValidPhone } from '../../data/contacts.js';

export default function AccountAuthForm({ onSuccess }) {
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState('');
  const { signIn } = useAuth();

  function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const login = data.get('login').trim().toLowerCase();
    const password = data.get('password');
    if (!/^[\p{L}\p{N}_.-]{3,32}$/u.test(login)) {
      setError('Логин должен содержать от 3 до 32 букв, цифр, точек, дефисов или подчёркиваний.');
      return;
    }

    let registration;
    if (registering) {
      const name = data.get('name').trim();
      const email = data.get('email').trim().toLowerCase();
      const phone = data.get('phone').trim();
      const address = data.get('address').trim();
      if (name.length < 2 || !isValidPhone(phone)) {
        setError('Проверьте имя и номер телефона.');
        return;
      }
      if (password.length < 8 || password !== data.get('passwordConfirmation')) {
        setError('Введите пароль от 8 символов и повторите его без изменений.');
        return;
      }
      if (!data.has('privacy')) {
        setError('Подтвердите согласие с политикой конфиденциальности.');
        return;
      }
      registration = { name, email, phone, address, privacyAcceptedAt: new Date().toISOString() };
    }

    const failure = signIn({ login, password, registration });
    if (failure) {
      setError(failure);
      return;
    }
    onSuccess(registering);
  }

  return (
    <section className="section account-auth" aria-labelledby="account-auth-title">
      <div className="account-card">
        <h1 id="account-auth-title">{registering ? 'Регистрация' : 'Вход в личный кабинет'}</h1>
        <form className="order-form" key={String(registering)} onSubmit={handleSubmit} onChange={() => setError('')}>
          {registering && (
            <>
              <div className="order-form__field">
                <label className="order-form__label" htmlFor="account-name">Имя и фамилия</label>
                <input className="order-form__input" id="account-name" name="name" autoComplete="name"
                  minLength={2} maxLength={100} required />
              </div>
              <div className="order-form__field">
                <label className="order-form__label" htmlFor="account-email">Электронная почта</label>
                <input className="order-form__input" id="account-email" name="email" type="email"
                  autoComplete="email" maxLength={254} required />
              </div>
              <div className="order-form__field">
                <label className="order-form__label" htmlFor="account-phone">Телефон</label>
                <input className="order-form__input" id="account-phone" name="phone" type="tel"
                  autoComplete="tel" placeholder="+7 (900) 000-00-00" maxLength={32} required />
              </div>
              <div className="order-form__field">
                <label className="order-form__label" htmlFor="account-address">Адрес доставки (необязательно)</label>
                <input className="order-form__input" id="account-address" name="address"
                  autoComplete="street-address" maxLength={250} />
              </div>
            </>
          )}
          <div className="order-form__field">
            <label className="order-form__label" htmlFor="account-login">Логин</label>
            <input className="order-form__input" id="account-login" name="login" autoComplete="username"
              minLength={3} maxLength={32} autoCapitalize="none" required />
          </div>
          <div className="order-form__field">
            <label className="order-form__label" htmlFor="account-password">Пароль</label>
            <input className="order-form__input" id="account-password" name="password" type="password"
              autoComplete={registering ? 'new-password' : 'current-password'}
              minLength={registering ? 8 : 4} maxLength={128} required />
            {registering && <small className="order-form__hint">Не менее 8 символов.</small>}
          </div>
          {registering && (
            <>
              <div className="order-form__field">
                <label className="order-form__label" htmlFor="account-password-confirmation">Повторите пароль</label>
                <input className="order-form__input" id="account-password-confirmation"
                  name="passwordConfirmation" type="password" autoComplete="new-password" maxLength={128} required />
              </div>
              <details className="account-auth__policy">
                <summary>Политика конфиденциальности</summary>
                <p>Имя, почта, телефон и адрес используются для личного кабинета и заполнения заказа.</p>
                <p>Профиль и история заказов хранятся в этом браузере. Их можно удалить в настройках браузера, очистив данные сайта.</p>
              </details>
              <div className="order-form__field order-form__field--checkbox">
                <label className="order-form__label">
                  <input className="order-form__input" type="checkbox" name="privacy" required />
                  Принимаю политику конфиденциальности
                </label>
              </div>
            </>
          )}
          {error && <p className="account-auth__error" role="alert">{error}</p>}
          <div className="order-form__actions">
            <button className="button button--primary" type="submit">
              {registering ? 'Создать аккаунт' : 'Войти'}
            </button>
            <button className="button button--ghost" type="button" onClick={() => {
              setRegistering(!registering);
              setError('');
            }}>
              {registering ? 'Уже есть аккаунт' : 'Зарегистрироваться'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
