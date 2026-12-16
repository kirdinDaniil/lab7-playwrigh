const { allure } = require('allure-playwright');
const { test, expect } = require('../support/test');
const { setCaseSeverity } = require('../support/cases');
const { CatalogPage } = require('../../pages/catalog.page');
const { ProductDetailsDialog } = require('../../pages/product-details.page');
const expected = require('../../data/expected-products.json');

const ACCOUNT = { email: 'jim@juice-sh.op' };
// Reviews cannot be deleted through the interface, so new reviews are written
// to one dedicated product and never to products that other tests read.
const PRODUCT_FOR_NEW_REVIEWS = expected.catalog.productForNewReviews;
const PRODUCT_WITH_FOREIGN_REVIEW = 'Eggfruit Juice (500ml)';
const FOREIGN_REVIEW_MESSAGE =
  expected.products[PRODUCT_WITH_FOREIGN_REVIEW].reviews[0].message;
const MAX_REVIEW_LENGTH = 160;

// The review text is unique for every run, because reviews stay in the application
// and no state is cleaned between runs.
function newReviewText() {
  return `Autotest review ${new Date().toISOString()}`;
}

test.describe('Отзывы авторизованного пользователя', () => {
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

  test('REV-02: после входа в аккаунт показана форма отзыва', async ({ page }) => {
    await allure.step('Убедиться, что выполнен вход', async () => {
      expect(await page.evaluate(() => localStorage.getItem('token'))).not.toBeNull();
    });
    await allure.step('Открыть окно товара и развернуть Reviews', async () => {
      await catalog.openDetails(PRODUCT_FOR_NEW_REVIEWS);
      await details.expectOpen(PRODUCT_FOR_NEW_REVIEWS);
      await details.expandReviews();
    });
    await allure.step('Проверить форму отзыва', async () => {
      await expect(
        details.container.getByRole('heading', { name: 'Write a review' })
      ).toBeVisible();
      await expect(details.reviewTextarea).toBeVisible();
      await expect(details.submitButton).toBeVisible();
      await expect(details.submitButton).toBeDisabled();
    });
  });

  test('REV-03: кнопка Submit неактивна, пока отзыв пуст', async () => {
    await allure.step('Открыть окно товара с формой отзыва', async () => {
      await catalog.openDetails(PRODUCT_FOR_NEW_REVIEWS);
      await details.expectOpen(PRODUCT_FOR_NEW_REVIEWS);
    });
    await allure.step('Проверить кнопку при пустом отзыве и при одних пробелах', async () => {
      await expect(details.submitButton).toBeDisabled();
      await details.reviewTextarea.fill('   ');
      await expect(details.submitButton).toBeDisabled();
    });
    await allure.step('Проверить кнопку после ввода текста', async () => {
      await details.reviewTextarea.fill('Tastes good');
      await expect(details.submitButton).toBeEnabled();
    });
  });

  test('REV-04: отправленный отзыв появляется в списке под именем автора', async ({ page }) => {
    const reviewText = newReviewText();
    await allure.step('Открыть окно товара и запомнить число отзывов', async () => {
      await catalog.openDetails(PRODUCT_FOR_NEW_REVIEWS);
      await details.expectOpen(PRODUCT_FOR_NEW_REVIEWS);
      await details.expandReviews();
    });
    const countBefore = await details.reviewCount();
    await allure.step('Ввести текст отзыва и нажать Submit', async () => {
      await details.reviewTextarea.fill(reviewText);
      await details.submitButton.click();
    });
    await allure.step('Проверить сообщение о сохранении', async () => {
      await expect(page.getByText('You review has been saved.')).toBeVisible();
    });
    await allure.step('Проверить список отзывов и очищенное поле', async () => {
      await details.expectReviewCount(countBefore + 1);
      const ownReview = details.review(reviewText);
      await expect(ownReview).toHaveCount(1);
      await expect(ownReview.locator('cite')).toHaveText(ACCOUNT.email);
      await expect(details.reviewTextarea).toHaveValue('');
    });
  });

  test('REV-05: у собственного отзыва есть кнопка редактирования, у чужого нет', async () => {
    const reviewText = newReviewText();
    await allure.step('Открыть товар с одним чужим отзывом', async () => {
      await catalog.openDetails(PRODUCT_WITH_FOREIGN_REVIEW);
      await details.expectOpen(PRODUCT_WITH_FOREIGN_REVIEW);
      await details.expandReviews();
    });
    await allure.step('Добавить собственный отзыв', async () => {
      await details.reviewTextarea.fill(reviewText);
      await details.submitButton.click();
      await expect(details.review(reviewText)).toHaveCount(1);
    });
    await allure.step('Сравнить кнопки у чужого и у собственного отзыва', async () => {
      const foreignReview = details.review(FOREIGN_REVIEW_MESSAGE);
      await expect(foreignReview).toHaveCount(1);
      await expect(foreignReview.getByRole('button', { name: 'Edit Review' })).toHaveCount(0);
      await expect(
        details.review(reviewText).getByRole('button', { name: 'Edit Review' })
      ).toBeVisible();
    });
  });

  test('REV-06: поле отзыва не принимает больше 160 символов', async () => {
    await allure.step('Открыть окно товара с формой отзыва', async () => {
      await catalog.openDetails(PRODUCT_FOR_NEW_REVIEWS);
      await details.expectOpen(PRODUCT_FOR_NEW_REVIEWS);
    });
    await allure.step('Ввести 170 символов', async () => {
      await details.reviewTextarea.fill('x'.repeat(MAX_REVIEW_LENGTH + 10));
    });
    await allure.step('Проверить длину и счётчик', async () => {
      await expect(details.reviewTextarea).toHaveValue('x'.repeat(MAX_REVIEW_LENGTH));
      await expect(details.container).toContainText(`${MAX_REVIEW_LENGTH}/${MAX_REVIEW_LENGTH}`);
    });
  });
});
