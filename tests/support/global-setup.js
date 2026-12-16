const { chromium } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const STATE_DIR = path.join(__dirname, '..', '..', '.playwright');
const GUEST_STATE = path.join(STATE_DIR, 'guest.json');
const USER_STATE = path.join(STATE_DIR, 'user.json');

// Standard demo customer of Juice Shop, see data/static/users.yml in the application repository.
const ACCOUNT = { email: 'jim@juice-sh.op', password: 'ncc-1701' };

async function acceptFirstVisitBanners(page) {
  await page.goto('/#/search');

  const welcomeBanner = page.getByRole('button', { name: 'Close Welcome Banner' });
  await welcomeBanner.waitFor();
  await welcomeBanner.click();
  await page.locator('app-welcome-banner').waitFor({ state: 'detached' });

  const cookieNotice = page.getByRole('button', { name: 'dismiss cookie message' });
  await cookieNotice.click();
  await cookieNotice.waitFor({ state: 'hidden' });
}

// A fresh browser profile sees the welcome banner and the cookie notice on every page.
// Both are dismissed once here, and the saved cookies are reused by all tests.
async function globalSetup(config) {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  const { baseURL, viewport, locale } = config.projects[0].use;
  const browser = await chromium.launch();

  try {
    const guestContext = await browser.newContext({ baseURL, viewport, locale });
    const guestPage = await guestContext.newPage();
    await acceptFirstVisitBanners(guestPage);
    await guestContext.storageState({ path: GUEST_STATE });
    await guestContext.close();

    const userContext = await browser.newContext({ baseURL, viewport, locale });
    const page = await userContext.newPage();
    await acceptFirstVisitBanners(page);

    await page.goto('/#/login');
    await page.locator('#email').fill(ACCOUNT.email);
    await page.locator('#password').fill(ACCOUNT.password);
    await page.locator('#loginButton').click();
    await page.waitForFunction(() => localStorage.getItem('token') !== null);

    await userContext.storageState({ path: USER_STATE });
    await userContext.close();
  } finally {
    await browser.close();
  }
}

module.exports = globalSetup;
