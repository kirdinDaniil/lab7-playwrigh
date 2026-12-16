const { allure } = require('allure-playwright');
const { test, expect } = require('../support/test');
const { setCaseSeverity } = require('../support/cases');
const { CatalogPage } = require('../../pages/catalog.page');
const { ProductDetailsDialog } = require('../../pages/product-details.page');

const APPLE_JUICE = 'Apple Juice (1000ml)';

test.describe('Отзывы гостя', () => {
  let catalog;
  let details;

  test.beforeEach(async ({ page }, testInfo) => {
    setCaseSeverity(testInfo);
    allure.epic('Каталог и карточка товара');
    allure.feature('Отзывы на товар');
    catalog = new CatalogPage(page);
    details = new ProductDetailsDialog(page);
    await catalog.open();
  });

  test('REV-01: гость не может оставить отзыв', async ({ page }) => {
    await allure.step('Открыть окно товара без входа в аккаунт', async () => {
      await catalog.openDetails(APPLE_JUICE);
      await details.expectOpen(APPLE_JUICE);
      await details.expandReviews();
    });
    await allure.step('Проверить, что форма отзыва скрыта', async () => {
      await expect(details.container.getByRole('heading', { name: 'Write a review' })).toBeHidden();
      await expect(details.reviewTextarea).toBeHidden();
      await expect(details.submitButton).toBeHidden();
    });
    await allure.step('Проверить, что кнопки оценки чужих отзывов неактивны', async () => {
      const likeButtons = details.reviews.getByRole('button', {
        name: 'Rate a helpful review'
      });
      await expect(likeButtons).toHaveCount(2);
      await expect(likeButtons.locator('nth=0')).toBeDisabled();
      await expect(likeButtons.locator('nth=1')).toBeDisabled();
    });
    await allure.step('Убедиться, что пользователь не вошёл в аккаунт', async () => {
      expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull();
    });
  });
});
