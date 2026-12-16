const { allure } = require('allure-playwright');
const { test, expect } = require('../support/test');
const { setCaseSeverity } = require('../support/cases');
const { CatalogPage } = require('../../pages/catalog.page');
const expected = require('../../data/expected-products.json');

const products = expected.products;
const totalProducts = expected.catalog.totalProducts;
const APPLE_JUICE = 'Apple Juice (1000ml)';

// Shows the whole catalog on one page and waits until all cards are ready to be checked.
async function showWholeCatalog(catalog) {
  await catalog.setPageSize(48);
  await expect(catalog.cards).toHaveCount(totalProducts);
  await catalog.expectCardImagesLoaded();
}

function summaryOf(summaries, name) {
  return summaries.find((summary) => summary.name === name);
}

test.describe('Карточка товара', () => {
  let catalog;

  test.beforeEach(async ({ page }, testInfo) => {
    setCaseSeverity(testInfo);
    allure.epic('Каталог и карточка товара');
    allure.feature('Карточка товара');
    catalog = new CatalogPage(page);
    await catalog.open();
  });

  test('CARD-01: в карточке есть название, цена, изображение и кнопка Add to Basket', async () => {
    const card = catalog.card(APPLE_JUICE);
    await allure.step('Проверить название и цену', async () => {
      await expect(card.locator('.name')).toHaveText(APPLE_JUICE);
      await expect(card.locator('.price')).toHaveText(`${products[APPLE_JUICE].price}\u00A4`);
    });
    await allure.step('Проверить изображение', async () => {
      const image = card.locator('img');
      await expect(image).toHaveAttribute('alt', APPLE_JUICE);
      await expect(image).toHaveAttribute(
        'src',
        `assets/public/images/products/${products[APPLE_JUICE].image}`
      );
      await expect
        .poll(() => image.evaluate((img) => img.complete && img.naturalWidth > 0))
        .toBe(true);
    });
    await allure.step('Проверить кнопку Add to Basket', async () => {
      await expect(card.getByRole('button', { name: 'Add to Basket' })).toBeVisible();
    });
  });

  test('CARD-02: цены в карточках совпадают с данными приложения', async () => {
    const pricesToCheck = [
      APPLE_JUICE,
      'Lemon Juice (500ml)',
      'Melon Bike (Comeback-Product 2018 Edition)',
      'OWASP Juice Shop Mug',
      'Woodruff Syrup "Forest Master X-Treme"'
    ];
    for (const name of pricesToCheck) {
      await allure.step(`Сверить цену товара «${name}»`, async () => {
        const card = await catalog.showCard(name);
        await expect(card.locator('.price')).toHaveText(`${products[name].price}\u00A4`);
      });
    }
  });

  test('CARD-03: товар с остатком от 1 до 5 помечен лентой Only N left', async () => {
    await allure.step('Показать весь каталог на одной странице', async () => {
      await showWholeCatalog(catalog);
    });
    const summaries = await catalog.cardSummaries();
    for (const [name, product] of Object.entries(products)) {
      if (product.quantity >= 1 && product.quantity <= 5) {
        await allure.step(`Проверить ленту товара «${name}»`, async () => {
          expect(summaryOf(summaries, name), `карточка «${name}»`).toBeDefined();
          expect(summaryOf(summaries, name).ribbon).toBe(`Only ${product.quantity} left`);
        });
      }
    }
  });

  test('CARD-04: товар с нулевым остатком помечен лентой Sold Out', async () => {
    await allure.step('Показать весь каталог на одной странице', async () => {
      await showWholeCatalog(catalog);
    });
    const summaries = await catalog.cardSummaries();
    for (const [name, product] of Object.entries(products)) {
      if (product.quantity === 0) {
        await allure.step(`Проверить ленту товара «${name}»`, async () => {
          expect(summaryOf(summaries, name), `карточка «${name}»`).toBeDefined();
          expect(summaryOf(summaries, name).ribbon).toBe('Sold Out');
        });
      }
    }
  });

  test('CARD-05: товар с остатком больше 5 показан без ленты', async () => {
    await allure.step('Показать весь каталог на одной странице', async () => {
      await showWholeCatalog(catalog);
    });
    const summaries = await catalog.cardSummaries();
    for (const name of [APPLE_JUICE, 'Fruit Press', 'OWASP Snakes and Ladders - Web Applications']) {
      await allure.step(`Проверить, что у товара «${name}» нет ленты`, async () => {
        expect(summaryOf(summaries, name), `карточка «${name}»`).toBeDefined();
        expect(summaryOf(summaries, name).ribbon).toBeNull();
      });
    }
  });

  test('CARD-06: в каждой карточке каталога есть название, цена, изображение и кнопка Add to Basket', async () => {
    await allure.step('Показать весь каталог на одной странице', async () => {
      await showWholeCatalog(catalog);
    });
    const incompleteCards = await allure.step('Проверить все карточки', async () => {
      const summaries = await catalog.cardSummaries();
      return summaries
        .filter(
          (summary) =>
            !summary.name ||
            !/^\d+(\.\d+)?\u00A4$/.test(summary.price) ||
            !summary.hasBasketButton ||
            !summary.imageLoaded ||
            summary.imageAlt !== summary.name
        )
        .map((summary) => summary.name);
    });
    expect(incompleteCards).toEqual([]);
  });
});
