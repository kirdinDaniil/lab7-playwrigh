const { defineConfig } = require('@playwright/test');
const os = require('node:os');

const baseURL = process.env.BASE_URL || 'http://localhost:3000';
const viewport = { width: 1440, height: 900 };

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 4,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  globalSetup: require.resolve('./tests/support/global-setup.js'),
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    [
      'allure-playwright',
      {
        resultsDir: 'allure-results',
        globalLabels: [{ name: 'owner', value: 'Кирдин Данил' }],
        environmentInfo: {
          'Операционная система': `${os.type().replace('_NT', '')} ${os.release()}`,
          'Node.js': process.version,
          'Playwright': require('@playwright/test/package.json').version,
          'Браузер': 'Chromium',
          'Размер окна': `${viewport.width} x ${viewport.height}`,
          'Язык интерфейса': 'en-US',
          'Приложение': 'OWASP Juice Shop 20.5.0',
          'Адрес приложения': baseURL
        }
      }
    ]
  ],
  use: {
    baseURL,
    browserName: 'chromium',
    viewport,
    locale: 'en-US',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  projects: [
    {
      name: 'Гость',
      testDir: './tests/guest',
      use: { storageState: '.playwright/guest.json' }
    },
    {
      name: 'Авторизованный пользователь',
      testDir: './tests/user',
      use: { storageState: '.playwright/user.json' }
    }
  ]
});
