const base = require('@playwright/test');
const { allure } = require('allure-playwright');

// Extends the standard test with a screenshot of the final page state for every passed test.
// For failed tests Playwright itself attaches a screenshot and a trace.
const test = base.test.extend({
  finalScreenshot: [
    async ({ page }, use, testInfo) => {
      await use();
      if (testInfo.status !== testInfo.expectedStatus) {
        return;
      }
      const screenshot = await page.screenshot({ type: 'jpeg', quality: 80 });
      await allure.attachment('Снимок экрана после теста', screenshot, 'image/jpeg');
    },
    { auto: true }
  ]
});

module.exports = { test, expect: base.expect };
