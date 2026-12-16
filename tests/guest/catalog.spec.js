const { allure } = require('allure-playwright');
const { test, expect } = require('../support/test');
const { setCaseSeverity } = require('../support/cases');
const { CatalogPage } = require('../../pages/catalog.page');
const expected = require('../../data/expected-products.json');

const { totalProducts, firstProduct, lastProduct, withdrawnProducts } = expected.catalog;
const PAGE_SIZE = 16;

test.describe('Страницы каталога', () => {
  let catalog;

  test.beforeEach(async ({ page }, testInfo) => {
    setCaseSeverity(testInfo);
    allure.epic('Каталог и карточка товара');
    allure.feature('Страницы каталога');
    catalog = new CatalogPage(page);
    await catalog.open();
  });

  test('CAT-01: каталог открывается с заголовком All Products', async () => {
    await allure.step('Проверить заголовок, сетку товаров и панель страниц', async () => {
      await expect(catalog.heading).toHaveText('All Products');
      await expect(catalog.grid).toBeVisible();
      await expect(catalog.paginator).toBeVisible();
    });
  });

  test('CAT-02: на первой странице 16 товаров', async () => {
    await allure.step('Проверить число карточек, диапазон и размер страницы', async () => {
      await expect(catalog.cards).toHaveCount(PAGE_SIZE);
      await catalog.expectRange(1, 16, totalProducts);
      await catalog.expectPageSize(PAGE_SIZE);
    });
  });

  test('CAT-03: размер страницы можно выбрать из 16, 32 и 48', async () => {
    const options = await allure.step('Открыть выбор размера страницы', async () =>
      catalog.openPageSizeOptions()
    );
    await allure.step('Сравнить варианты с ожидаемыми', async () => {
      expect(options).toEqual(['16', '32', '48']);
    });
  });

  test('CAT-04: при размере 32 на странице 32 товара', async () => {
    await allure.step('Выбрать размер страницы 32', async () => {
      await catalog.setPageSize(32);
    });
    await allure.step('Проверить первую страницу', async () => {
      await expect(catalog.cards).toHaveCount(32);
      await catalog.expectRange(1, 32, totalProducts);
    });
    await allure.step('Перейти на вторую страницу', async () => {
      await catalog.goToNextPage();
      await expect(catalog.cards).toHaveCount(totalProducts - 32);
      await catalog.expectRange(33, totalProducts, totalProducts);
    });
  });

  test('CAT-05: при размере 48 все товары помещаются на одну страницу', async () => {
    await allure.step('Выбрать размер страницы 48', async () => {
      await catalog.setPageSize(48);
    });
    await allure.step('Проверить, что показаны все товары', async () => {
      await expect(catalog.cards).toHaveCount(totalProducts);
      await catalog.expectRange(1, totalProducts, totalProducts);
      await expect(catalog.nextPage).toHaveAttribute('aria-disabled', 'true');
    });
  });

  test('CAT-06: переход на вторую страницу показывает другие товары', async () => {
    const firstPageNames = await allure.step('Запомнить товары первой страницы', async () => {
      await expect(catalog.cards).toHaveCount(PAGE_SIZE);
      return catalog.cardNames();
    });
    await allure.step('Перейти на вторую страницу', async () => {
      await catalog.goToNextPage();
      await expect(catalog.cards).toHaveCount(PAGE_SIZE);
      await catalog.expectRange(17, 32, totalProducts);
    });
    await allure.step('Проверить, что товары на второй странице другие', async () => {
      const secondPageNames = await catalog.cardNames();
      expect(secondPageNames[0]).not.toBe(firstProduct);
      expect(secondPageNames.filter((name) => firstPageNames.includes(name))).toEqual([]);
    });
  });

  test('CAT-07: на последней странице 14 товаров', async () => {
    await allure.step('Дойти до последней страницы', async () => {
      await catalog.goToLastPage();
    });
    await allure.step('Проверить последнюю страницу', async () => {
      await expect(catalog.cards).toHaveCount(totalProducts - 32);
      await catalog.expectRange(33, totalProducts, totalProducts);
      await expect(catalog.cards.last().locator('.name')).toHaveText(lastProduct);
    });
  });

  test('CAT-08: с последней страницы нельзя пройти вперёд', async () => {
    await allure.step('Дойти до последней страницы', async () => {
      await catalog.goToLastPage();
    });
    const lastPageRange = await catalog.rangeLabel.textContent();
    await allure.step('Проверить кнопку Next page', async () => {
      await expect(catalog.nextPage).toHaveAttribute('aria-disabled', 'true');
    });
    await allure.step('Нажать Next page и убедиться, что страница не изменилась', async () => {
      await catalog.pressNavigationButton(catalog.nextPage);
      await expect(catalog.rangeLabel).toHaveText(lastPageRange);
      await expect(catalog.cards).toHaveCount(totalProducts - 32);
    });
  });

  test('CAT-09: с первой страницы нельзя пройти назад', async () => {
    await allure.step('Проверить кнопку Previous page', async () => {
      await expect(catalog.previousPage).toHaveAttribute('aria-disabled', 'true');
    });
    await allure.step('Нажать Previous page и убедиться, что страница не изменилась', async () => {
      await catalog.pressNavigationButton(catalog.previousPage);
      await catalog.expectRange(1, 16, totalProducts);
      await expect(catalog.cards).toHaveCount(PAGE_SIZE);
      await expect(catalog.cards.first().locator('.name')).toHaveText(firstProduct);
    });
  });

  test('CAT-10: кнопка Previous page возвращает на первую страницу', async () => {
    await allure.step('Перейти на вторую страницу', async () => {
      await catalog.goToNextPage();
      await catalog.expectRange(17, 32, totalProducts);
    });
    await allure.step('Вернуться на первую страницу', async () => {
      await catalog.goToPreviousPage();
      await catalog.expectRange(1, 16, totalProducts);
      await expect(catalog.cards.first().locator('.name')).toHaveText(firstProduct);
    });
  });

  test('CAT-11: на всех страницах вместе 46 разных товаров', async () => {
    const names = await allure.step('Собрать названия товаров со всех страниц', async () =>
      catalog.allCardNames()
    );
    await allure.step('Проверить количество и отсутствие повторов', async () => {
      expect(names).toHaveLength(totalProducts);
      expect(new Set(names).size).toBe(totalProducts);
    });
  });

  test('CAT-12: снятые с продажи товары не показываются в каталоге', async () => {
    const names = await allure.step('Собрать названия товаров со всех страниц', async () =>
      catalog.allCardNames()
    );
    await allure.step('Проверить, что снятых товаров в списке нет', async () => {
      expect(names.filter((name) => withdrawnProducts.includes(name))).toEqual([]);
    });
  });

  test('CAT-13: товары идут в алфавитном порядке', async () => {
    const names = await allure.step('Собрать названия товаров со всех страниц', async () =>
      catalog.allCardNames()
    );
    await allure.step('Проверить порядок', async () => {
      expect(names[0]).toBe(firstProduct);
      expect(names[names.length - 1]).toBe(lastProduct);
      expect(names).toEqual([...names].sort());
    });
  });

  test('CAT-14: в широком окне 1920 на 1080 на странице 15 товаров', async ({ page }) => {
    await allure.step('Расширить окно до 1920 на 1080', async () => {
      await page.setViewportSize({ width: 1920, height: 1080 });
    });
    await allure.step('Проверить пересчитанный размер страницы', async () => {
      await catalog.expectPageSize(15);
      await expect(catalog.cards).toHaveCount(15);
      await catalog.expectRange(1, 15, totalProducts);
    });
  });
});
