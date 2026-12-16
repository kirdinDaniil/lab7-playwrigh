const { allure } = require('allure-playwright');
const { test, expect } = require('../support/test');
const { setCaseSeverity } = require('../support/cases');
const { CatalogPage } = require('../../pages/catalog.page');
const { ProductDetailsDialog } = require('../../pages/product-details.page');
const expected = require('../../data/expected-products.json');

const products = expected.products;
const APPLE_JUICE = 'Apple Juice (1000ml)';
const JUICE_WITHOUT_REVIEWS = expected.catalog.productWithoutReviews;

test.describe('Окно товара', () => {
  let catalog;
  let details;

  test.beforeEach(async ({ page }, testInfo) => {
    setCaseSeverity(testInfo);
    allure.epic('Каталог и карточка товара');
    allure.feature('Окно товара');
    catalog = new CatalogPage(page);
    details = new ProductDetailsDialog(page);
    await catalog.open();
  });

  test('DET-01: клик по карточке открывает окно товара', async () => {
    await allure.step('Нажать на карточку Apple Juice (1000ml)', async () => {
      await catalog.card(APPLE_JUICE).locator('section[role="button"]').click();
    });
    await allure.step('Проверить название, описание и цену', async () => {
      await details.expectOpen(APPLE_JUICE);
      await expect(details.description).toHaveText(products[APPLE_JUICE].description);
      await expect(details.price).toHaveText(`${products[APPLE_JUICE].price}\u00A4`);
    });
    await allure.step('Проверить изображение', async () => {
      await expect(details.image).toHaveAttribute('alt', APPLE_JUICE);
      await details.expectImageLoaded();
    });
    await allure.step('Убедиться, что каталог остался за окном', async () => {
      await expect(catalog.heading).toHaveText('All Products');
    });
  });

  test('DET-02: цена в окне совпадает с ценой на карточке', async () => {
    const names = [
      APPLE_JUICE,
      'Melon Bike (Comeback-Product 2018 Edition)',
      'Woodruff Syrup "Forest Master X-Treme"'
    ];
    for (const name of names) {
      await allure.step(`Сравнить цены товара «${name}»`, async () => {
        const card = await catalog.showCard(name);
        const cardPrice = await card.locator('.price').textContent();
        await card.locator('section[role="button"]').click();
        await details.expectOpen(name);
        await expect(details.price).toHaveText(cardPrice.trim());
        await details.closeButton.click();
        await details.expectClosed();
      });
    }
  });

  test('DET-03: окно товара закрывается кнопкой Close и клавишей Escape', async ({ page }) => {
    await allure.step('Открыть окно и нажать Escape', async () => {
      await catalog.openDetails(APPLE_JUICE);
      await details.expectOpen(APPLE_JUICE);
      await page.keyboard.press('Escape');
      await details.expectClosed();
    });
    await allure.step('Открыть окно и нажать Close', async () => {
      await catalog.openDetails(APPLE_JUICE);
      await details.expectOpen(APPLE_JUICE);
      await details.closeButton.click();
      await details.expectClosed();
    });
    await allure.step('Убедиться, что каталог остался на первой странице', async () => {
      await catalog.expectRange(1, 16, expected.catalog.totalProducts);
      await expect(catalog.card(APPLE_JUICE)).toBeVisible();
    });
  });

  test('DET-04: окно товара открывается клавишей Enter на карточке', async ({ page }) => {
    await allure.step('Перевести фокус на карточку и нажать Enter', async () => {
      await catalog.card(APPLE_JUICE).locator('section[role="button"]').focus();
      await page.keyboard.press('Enter');
    });
    await details.expectOpen(APPLE_JUICE);
  });

  test('DET-05: блок Reviews свёрнут при открытии и показывает число отзывов', async () => {
    await allure.step('Открыть окно товара с двумя отзывами', async () => {
      await catalog.openDetails(APPLE_JUICE);
      await details.expectOpen(APPLE_JUICE);
    });
    await allure.step('Проверить блок Reviews', async () => {
      await expect(details.reviewsHeader).toHaveAttribute('aria-expanded', 'false');
      await details.expectReviewCount(products[APPLE_JUICE].reviews.length);
      await expect(details.reviews.first()).toBeHidden();
    });
  });

  test('DET-06: после разворачивания Reviews видны авторы и тексты отзывов', async () => {
    await allure.step('Открыть окно товара и развернуть Reviews', async () => {
      await catalog.openDetails(APPLE_JUICE);
      await details.expectOpen(APPLE_JUICE);
      await details.expandReviews();
    });
    await allure.step('Проверить отзывы', async () => {
      await expect(details.reviews).toHaveCount(2);
      const shownReviews = await details.reviews.evaluateAll((reviews) =>
        reviews.map((review) => ({
          author: review.querySelector('cite').textContent.trim(),
          message: review.querySelector('.review-message').textContent.trim()
        }))
      );
      expect(shownReviews).toEqual(products[APPLE_JUICE].reviews);
    });
  });

  test('DET-07: у товара без отзывов написано, что отзывов ещё нет', async () => {
    await allure.step('Открыть окно товара без отзывов', async () => {
      await catalog.openDetails(JUICE_WITHOUT_REVIEWS);
      await details.expectOpen(JUICE_WITHOUT_REVIEWS);
    });
    await allure.step('Развернуть Reviews и проверить сообщение', async () => {
      await details.expectReviewCount(0);
      await details.expandReviews();
      await expect(details.reviews).toHaveCount(0);
      await expect(details.reviewsPanel).toContainText(
        'There is no review for this product yet.'
      );
    });
  });
});
