const { expect } = require('@playwright/test');

// The application separates the bounds of the visible range with an en dash.
const RANGE_SEPARATOR = '\u2013';

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

class CatalogPage {
  constructor(page) {
    this.page = page;
    this.heading = page.locator('main.container .heading');
    this.grid = page.locator('.products-grid');
    this.cards = page.locator('app-product');
    this.paginator = page.locator('mat-paginator');
    this.rangeLabel = this.paginator.locator('.mat-mdc-paginator-range-label');
    this.pageSizeValue = this.paginator.locator('.mat-mdc-select-min-line');
    this.pageSizeSelector = this.paginator.locator('.mat-mdc-paginator-touch-target');
    this.previousPage = this.paginator.getByRole('button', { name: 'Previous page' });
    this.nextPage = this.paginator.getByRole('button', { name: 'Next page' });
  }

  async open() {
    await this.page.goto('/#/search');
    await expect(this.heading).toHaveText('All Products');
    await expect(this.cards.first()).toBeVisible();
  }

  card(name) {
    const exactName = new RegExp(`^${escapeRegExp(name)}$`);
    return this.cards.filter({ has: this.page.locator('.name', { hasText: exactName }) });
  }

  async cardNames() {
    return this.cards.locator('.name').allTextContents();
  }

  // Waits until the images of all cards that are currently rendered have finished loading.
  async expectCardImagesLoaded() {
    await expect
      .poll(() =>
        this.cards
          .locator('img')
          .evaluateAll((images) => images.every((image) => image.complete && image.naturalWidth > 0))
      )
      .toBe(true);
  }

  // Reads name, price, ribbon and controls of every card that is currently rendered.
  async cardSummaries() {
    return this.cards.evaluateAll((cards) =>
      cards.map((card) => {
        const image = card.querySelector('img');
        return {
          name: card.querySelector('.name').textContent.trim(),
          price: card.querySelector('.price').textContent.trim(),
          ribbon: card.querySelector('.ribbon')?.textContent.trim() ?? null,
          hasBasketButton: card.querySelector('.btn-basket') !== null,
          imageAlt: image?.alt ?? null,
          imageLoaded: image !== null && image.complete && image.naturalWidth > 0
        };
      })
    );
  }

  // Walks through all catalog pages and returns the product names in display order.
  async allCardNames() {
    const names = await this.cardNames();
    while (!(await this.isNavigationDisabled(this.nextPage))) {
      await this.goToNextPage();
      names.push(...(await this.cardNames()));
    }
    return names;
  }

  // Angular Material keeps disabled navigation buttons in the DOM and marks them with aria-disabled.
  async isNavigationDisabled(button) {
    return (await button.getAttribute('aria-disabled')) === 'true';
  }

  // A disabled navigation button still reacts to the pointer, the click is forced to emulate it.
  async pressNavigationButton(button) {
    await button.click({ force: true });
  }

  async expectRange(firstItem, lastItem, totalItems) {
    await expect(this.rangeLabel).toHaveText(
      `${firstItem} ${RANGE_SEPARATOR} ${lastItem} of ${totalItems}`
    );
  }

  async expectPageSize(pageSize) {
    await expect(this.pageSizeValue).toHaveText(String(pageSize));
  }

  async openPageSizeOptions() {
    await this.pageSizeSelector.click();
    await this.page.getByRole('option').first().waitFor();
    const options = await this.page.getByRole('option').allInnerTexts();
    await this.page.keyboard.press('Escape');
    await expect(this.page.getByRole('option')).toHaveCount(0);
    return options;
  }

  async setPageSize(pageSize) {
    await this.pageSizeSelector.click();
    await this.page.getByRole('option', { name: String(pageSize), exact: true }).click();
    await this.expectPageSize(pageSize);
  }

  async goToNextPage() {
    const previousRange = await this.rangeLabel.textContent();
    await this.nextPage.click();
    await expect(this.rangeLabel).not.toHaveText(previousRange);
  }

  async goToPreviousPage() {
    const previousRange = await this.rangeLabel.textContent();
    await this.previousPage.click();
    await expect(this.rangeLabel).not.toHaveText(previousRange);
  }

  async goToLastPage() {
    while (!(await this.isNavigationDisabled(this.nextPage))) {
      await this.goToNextPage();
    }
  }

  async goToFirstPage() {
    while (!(await this.isNavigationDisabled(this.previousPage))) {
      await this.goToPreviousPage();
    }
  }

  // Turns catalog pages one by one until the card with the given name is on screen.
  // The search always starts from the first page, whatever page is open at the moment.
  async showCard(name) {
    const card = this.card(name);
    if (!(await card.isVisible())) {
      await this.goToFirstPage();
    }
    while (!(await card.isVisible())) {
      await this.goToNextPage();
    }
    await expect(card).toBeVisible();
    return card;
  }

  // Opens the product window and waits until its reviews are loaded.
  async openDetails(name) {
    const card = await this.showCard(name);
    const reviewsLoaded = this.page.waitForResponse(
      (response) =>
        response.request().method() === 'GET' && response.url().endsWith('/reviews')
    );
    await card.locator('section[role="button"]').click();
    await reviewsLoaded;
  }
}

module.exports = { CatalogPage };
