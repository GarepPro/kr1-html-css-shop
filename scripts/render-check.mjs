// Рендер-проверка React-приложения в jsdom.
// Собирает бандл в формате IIFE, подставляет его в index.html и проверяет,
// что каждая страница действительно отрисовывает заголовок, шапку, подвал и свои блоки.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';
import { build } from 'vite';
import { CATALOG_PRODUCTS, formatPrice } from '../src/data/catalog.js';
import { DELIVERY_PRICE } from '../src/data/home.js';

// Отдельная сборка в один самовыполняющийся скрипт — jsdom исполняет его как обычный <script>.
rmSync('.render-check', { recursive: true, force: true });

// URL страницы: GitHub Pages отдаёт сайт из подкаталога репозитория.
// Базу задаём и при сборке (define), и в адресах jsdom, чтобы basename из
// src/router.jsx совпадал с путём проверяемой страницы.
const BASE = '/kr1-html-css-shop/';

await build({
  logLevel: 'silent',
  define: {
    'import.meta.env.VITE_APP_BASE': JSON.stringify(BASE),
  },
  build: {
    outDir: '.render-check',
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      input: 'src/main.jsx',
      output: { format: 'iife', entryFileNames: 'bundle.js', inlineDynamicImports: true },
    },
  },
});

const bundleCode = readFileSync('.render-check/bundle.js', 'utf8');
// Убираем тег module-скрипта: бандл исполним вручную через window.eval —
// jsdom не загружает внешние файлы скриптов.
const indexHtml = readFileSync('index.html', 'utf8').replace(
  /<script[^>]*src="[^"]*"[^>]*><\/script>/,
  '',
);

const checks = [
  {
    route: '/',
    h1: 'Предметы для рабочего стола',
    selectors: [
      '.site-header',
      '.site-header__cart',
      '.hero',
      'img.hero__photo',
      '.category-grid',
      '.products-grid .product-card',
      '.product-card__media img[src]',
      '.review-grid',
      'details.faq-item',
      'button.scroll-top',
      '.chat__toggle',
    ],
  },
  {
    route: '/catalog',
    h1: 'Каталог товаров',
    selectors: [
      '.catalog-layout',
      '.catalog-filters',
      '.filter-list__item',
      '.product-card',
      '.breadcrumbs',
      '.trust-strip',
    ],
  },
  {
    route: '/product/aurora-desk-lamp',
    signedIn: true,
    h1: 'Лампа Aurora Desk',
    selectors: ['.product-detail', '.buy-box', 'table.product-table', '.reviews-layout', '.review'],
  },
  {
    route: '/product/cable-clips',
    h1: 'Органайзер для проводов Clip Set',
    selectors: ['.buy-box__submit'],
  },
  {
    route: '/about',
    h1: 'Мы делаем вещи, которыми пользуемся сами',
    selectors: ['.about-stats', '.story-layout', '.timeline', '.team-grid', '.cta'],
  },
  {
    route: '/cart',
    signedIn: true,
    h1: 'Корзина и заявка',
    // .success-message здесь намеренно НЕ проверяется: сообщение об успешной
    // отправке должно появляться только после отправки формы, а не сразу.
    selectors: [
      'form.order-form--page',
      '#page-name',
      '#page-phone',
      '.order-form__hint',
      '.cart-empty',
      '.order-summary',
    ],
  },
  {
    route: '/cart#request',
    h1: 'Вход в личный кабинет',
    selectors: ['.account-auth form'],
  },
  {
    // Старый адрес формы открывает корзину: ссылки из поиска и чата не ломаются.
    route: '/order',
    signedIn: true,
    h1: 'Корзина и заявка',
    selectors: ['form.order-form--page', '.cart-empty'],
  },
  {
    route: '/contacts',
    h1: 'Контакты',
    selectors: [
      '.contact-grid',
      '.contact-card',
      '.showroom-map',
      'iframe.showroom-map__frame',
      '.showroom-info',
      '.showroom-point',
      'a[href^="tel:"]',
    ],
  },
  {
    route: '/account',
    h1: 'Вход в личный кабинет',
    selectors: ['.account-auth form', '#account-login', '#account-password'],
  },
  {
    route: '/nope',
    h1: 'Страница не найдена',
    selectors: ['.site-header', '.site-footer', '.not-found__code', '.button--primary'],
  },
];

const errors = [];
let failed = 0;

for (const check of checks) {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (error) => errors.push(`${check.route}: ${error.message}`));

  // Главная — это сам подкаталог с завершающим слэшем, остальные — вложенные пути.
  // Путь склеиваем через снятый и добавленный слэш, иначе получается «...shopcatalog».
  const basePath = BASE.endsWith('/') ? BASE : `${BASE}/`;
  const routePath = check.route === '/' ? '' : check.route.replace(/^\//, '');
  const url = `https://gareppro.github.io${basePath}${routePath}`;

  const dom = new JSDOM(indexHtml, {
    url,
    runScripts: 'outside-only',
    virtualConsole,
    pretendToBeVisual: true,
    beforeParse(window) {
      // React Router создаёт Request при переходах между страницами.
      window.Request = Request;
      window.AbortController = AbortController;
      if (check.signedIn) {
        window.localStorage.setItem('shopproject-auth', JSON.stringify({ accounts: [], activeLogin: 'test' }));
      }
      window.scrollTo = () => {};
      window.HTMLElement.prototype.scrollIntoView = () => {};
      window.matchMedia =
        window.matchMedia ||
        ((query) => ({
          matches: false,
          media: query,
          addEventListener() {},
          removeEventListener() {},
          addListener() {},
          removeListener() {},
        }));
      window.HTMLDialogElement.prototype.showModal = function showModal() {
        this.setAttribute('open', '');
      };
      window.HTMLDialogElement.prototype.close = function close() {
        this.removeAttribute('open');
      };
    },
  });

  // Исполняем собранный бандл в контексте окна jsdom.
  const { window } = dom;
  try {
    window.eval(bundleCode);
  } catch (error) {
    errors.push(`${check.route}: ${error.message}`);
  }

  await new Promise((resolve) => setTimeout(resolve, 150));

  const root = window.document.getElementById('root');
  const h1 = root?.querySelector('h1')?.textContent.trim() ?? '';
  const missing = check.selectors.filter((selector) => !root?.querySelector(selector));
  const isOk = h1 === check.h1 && missing.length === 0;

  if (!isOk && process.env.DEBUG_RENDER) {
    console.log(`[debug ${check.route}] rootHTML:`, JSON.stringify(root?.innerHTML.slice(0, 400)));
  }

  if (!isOk) failed += 1;
  console.log(
    `${check.route} -> ${isOk ? 'OK' : 'FAIL'}; h1: "${h1}"` +
      (missing.length ? `; нет блоков: ${missing.join(', ')}` : ''),
  );

  // jsdom не загружает изображения и содержимое сторонних iframe.
  // Проверяем файлы подкаталога сборки и адрес, который передаётся Яндекс Картам.
  const afterClick = () => new Promise((resolve) => setTimeout(resolve, 20));
  const waitFor = async (selector) => {
    for (let attempt = 0; attempt < 15; attempt += 1) {
      const element = root.querySelector(selector);
      if (element) return element;
      await afterClick();
    }
    assert.fail(`Нет ${selector} на ${window.location.href}: ${root.textContent.slice(0, 200)}`);
  };
  const authForm = () => root.querySelector('.account-auth form');
  const submitAuth = async (login, password) => {
    const form = authForm();
    form.elements.login.value = login;
    form.elements.password.value = password;
    form.querySelector('[type="submit"]').click();
    await afterClick();
  };
  try {
    for (const img of root.querySelectorAll('img')) {
      const path = new URL(img.src).pathname;
      assert.ok(path.startsWith(`${BASE}images/`), path);
      assert.ok(existsSync(`.render-check/${path.slice(BASE.length)}`), path);
    }
    if (check.route === '/') {
      for (const theme of ['dark', 'light']) {
        root.querySelector('button[aria-label$="тему"]').click();
        await afterClick();
        assert.equal(window.document.documentElement.dataset.theme, theme);
        assert.equal(window.localStorage.getItem('shopproject-theme'), theme);
      }
      assert.equal(root.querySelector('.scroll-top').textContent.trim(), 'Наверх');
    }
    if (check.route === '/contacts') {
      const points = root.querySelectorAll('button.showroom-point');
      assert.equal(points.length, 3);
      for (const point of points) {
        point.click();
        await afterClick();
        const map = root.querySelector('.showroom-map__frame');
        const address = new URL(map.src).searchParams.get('text');
        assert.ok(address && point.textContent.includes(address));
        assert.equal(point.getAttribute('aria-pressed'), 'true');
        assert.equal(new URL(root.querySelector('.showroom-map__link').href).searchParams.get('text'), address);
      }
      root.querySelector('button.contact-card__value').click();
      await afterClick();
      assert.ok(root.querySelector('.chat__panel'));
    }
    if (check.route === '/product/aurora-desk-lamp') {
      const thumbs = root.querySelectorAll('button.product-detail__thumb');
      assert.ok(thumbs.length > 1);
      thumbs[1].click();
      await afterClick();
      assert.equal(root.querySelector('.product-detail__media img').src, thumbs[1].querySelector('img').src);
      const favorite = root.querySelector('.buy-box button[aria-pressed]');
      favorite.click();
      await afterClick();
      assert.equal(favorite.getAttribute('aria-pressed'), 'true');
      assert.equal(root.querySelector('.toast__title').textContent, 'Добавлено в избранное');
      favorite.click();
      await afterClick();
      assert.equal(favorite.getAttribute('aria-pressed'), 'false');
      assert.equal([...root.querySelectorAll('.toast__title')].at(-1).textContent, 'Удалено из избранного');
    }
    if (check.route === '/product/cable-clips') {
      const product = CATALOG_PRODUCTS.find((entry) => entry.id === 'cable-clips');
      root.querySelector('.buy-box__submit').click();
      await waitFor('.account-auth form');
      assert.equal(window.localStorage.getItem('shopproject-cart'), null);
      await submitAuth('test', 'test');
      await waitFor('.buy-box__submit');
      assert.ok(window.location.pathname.endsWith('/product/cable-clips'));
      root.querySelector('.buy-box__submit').click();
      await afterClick();
      root.querySelector('.toast__action').click();
      await afterClick();
      const total = () => root.querySelector('.order-summary__total dd').textContent;
      assert.equal(total(), formatPrice(product.price + DELIVERY_PRICE));
      root.querySelector('.quantity__button:last-child').click();
      await afterClick();
      assert.equal(total(), formatPrice(product.price * 2 + DELIVERY_PRICE));

      const form = root.querySelector('.order-form--page');
      assert.equal(form.elements.name.value, 'Александра Смирнова');
      assert.match(form.elements.email.value, /@/);
      assert.match(form.elements.phone.value, /^\+7/);
      assert.ok(form.elements.address.value);
      form.querySelector('[value="pickup"]').click();
      await afterClick();
      assert.equal(total(), formatPrice(product.price * 2));
      assert.ok(form.querySelector('#page-pickup'));
      assert.equal(form.querySelector('#page-address'), null);
      const submit = form.querySelector('[type="submit"]');
      submit.click();
      assert.equal(form.elements.pickup.getAttribute('aria-invalid'), 'true');
      assert.ok(root.querySelector('.cart-list'));
      form.querySelector('[value="cash"]').click();
      await afterClick();
      form.elements.pickup.selectedIndex = 1;
      form.elements.agreement.checked = true;
      submit.click();
      await afterClick();
      assert.match(root.querySelector('.cart-empty__title').textContent, /^Заказ SD-/);
      assert.match(root.querySelector('.cart-empty').textContent, /Наличными при получении/);
      assert.equal(window.localStorage.getItem('shopproject-cart'), '[]');
      assert.equal([...root.querySelectorAll('.toast__title')].at(-1).textContent, 'Заказ оформлен');
      const order = JSON.parse(window.localStorage.getItem('shopproject-orders:test'))[0];
      assert.equal(order.total, product.price * 2);
      root.querySelector('.cart-empty a[href$="#orders"]').click();
      await afterClick();
      assert.equal(root.querySelector('.orders-list__item .order-row__id').textContent, order.id);
    }
    if (check.route === '/cart#request') {
      assert.equal(root.querySelector('.order-form--page'), null);
      await submitAuth('test', 'test');
      assert.equal(window.location.hash, '#request');
      assert.ok(root.querySelector('.order-form--page'));
    }
    if (check.route === '/account') {
      window.localStorage.setItem('shopproject-cart', JSON.stringify([{ id: 'cable-clips', qty: 1 }]));
      window.localStorage.setItem('shopproject-favorites', JSON.stringify(['cable-clips']));
      await submitAuth('test', 'wrong');
      assert.equal(authForm().querySelector('[role="alert"]').textContent, 'Неверный логин или пароль.');
      await submitAuth('test', 'test');
      assert.equal(root.querySelector('h1').textContent, 'Александра Смирнова');
      assert.ok(root.querySelector('.account-tabs'));
      assert.equal(root.querySelector('.site-header__cart .icon-button__badge').textContent, '1');
      root.querySelector('.account-profile__edit').click();
      await afterClick();
      assert.equal(root.querySelector('h1').textContent, check.h1);
      assert.equal(root.querySelector('.site-header__cart .icon-button__badge'), null);

      authForm().querySelector('[type="button"]').click();
      await afterClick();
      const { elements } = authForm();
      elements.name.value = 'Анна Петрова';
      elements.email.value = 'anna@example.com';
      elements.phone.value = '+7 (900) 000-00-00';
      elements.address.value = 'Москва, улица Лесная, 8';
      elements.privacy.checked = true;
      elements.passwordConfirmation.value = 'incorrect';
      await submitAuth('test', 'password123');
      assert.match(authForm().querySelector('[role="alert"]').textContent, /повторите/);
      elements.passwordConfirmation.value = 'password123';
      await submitAuth('test', 'password123');
      assert.equal(authForm().querySelector('[role="alert"]').textContent, 'Этот логин уже занят.');
      await submitAuth('NewUser', 'password123');
      assert.equal(root.querySelector('h1').textContent, 'Анна Петрова');
      assert.equal(root.querySelectorAll('.order-row').length, 0);
      assert.equal(root.querySelector('.site-header__cart .icon-button__badge'), null);
      assert.equal(root.querySelector('.site-header__actions a[aria-label^="Избранное"]').getAttribute('aria-label'), 'Избранное: 0');
      const saved = () => JSON.parse(window.localStorage.getItem('shopproject-auth'));
      assert.equal(saved().activeLogin, 'newuser');
      assert.equal(saved().accounts[0].login, 'newuser');
      root.querySelector('.account-profile__edit').click();
      await afterClick();
      assert.equal(saved().activeLogin, null);
      await submitAuth('newuser', 'password123');
      assert.equal(root.querySelector('h1').textContent, 'Анна Петрова');
    }
  } catch (error) {
    errors.push(`${check.route}: ${error.message}`);
  }

  window.close();
}

if (errors.length) {
  failed += 1;
  console.log('Ошибки выполнения:', errors);
}

console.log(failed === 0 ? 'ИТОГ: все страницы отрисованы без ошибок' : `ИТОГ: ошибок ${failed}`);
process.exitCode = failed === 0 ? 0 : 1;

