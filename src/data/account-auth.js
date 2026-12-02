import { ACCOUNT_ADDRESSES, ACCOUNT_USER } from './contacts.js';

const STORAGE_KEY = 'shopproject-auth';

export const DEMO_LOGIN = 'test';
const DEMO_ACCOUNT = {
  login: DEMO_LOGIN,
  password: 'test',
  name: ACCOUNT_USER.name,
  email: ACCOUNT_USER.email,
  phone: ACCOUNT_USER.phone,
  address: ACCOUNT_ADDRESSES[0].text,
};

function readAuth() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved?.accounts)) return saved;
  } catch {
    // Повреждённые данные не мешают открыть форму входа.
  }
  return { accounts: [], activeLogin: null };
}

export function readActiveProfile() {
  const { accounts, activeLogin } = readAuth();
  if (typeof activeLogin !== 'string') return null;
  const account = activeLogin === DEMO_LOGIN
    ? DEMO_ACCOUNT
    : accounts.find((entry) => entry?.login === activeLogin);
  if (!account) return null;
  const { login, name, email = '', phone = '', address = '' } = account;
  return { login, name: name || login, email, phone, address };
}

export function authenticate({ login, password, registration }) {
  const { accounts } = readAuth();
  const account = login === DEMO_LOGIN
    ? DEMO_ACCOUNT
    : accounts.find((entry) => entry?.login === login);

  if (registration && account) return 'Этот логин уже занят.';
  if (registration && [DEMO_ACCOUNT, ...accounts].some((entry) => entry?.email === registration.email)) {
    return 'Аккаунт с этой почтой уже существует.';
  }
  if (!registration && (!account || account.password !== password)) {
    return 'Неверный логин или пароль.';
  }

  try {
    const nextAccounts = registration ? [...accounts, { login, password, ...registration }] : accounts;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ accounts: nextAccounts, activeLogin: login }));
    return '';
  } catch {
    return 'Хранилище браузера недоступно.';
  }
}

export function endSession() {
  const { accounts } = readAuth();
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ accounts, activeLogin: null }));
}
