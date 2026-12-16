const { expect } = require('@playwright/test');

class ProductDetailsDialog {
  constructor(page) {
    this.page = page;
    this.container = page
      .locator('mat-dialog-container')
      .filter({ has: page.locator('app-product-details') });
    this.title = this.container.locator('h1');
    this.description = this.container.locator('h1 + div');
    this.price = this.container.locator('.item-price');
    this.image = this.container.locator('img.img-thumbnail');
    this.closeButton = this.container.getByRole('button', { name: 'Close Dialog' });
    this.reviewsPanel = this.container.locator('mat-expansion-panel');
    this.reviewsHeader = this.container.locator('mat-expansion-panel-header');
    this.reviews = this.container.locator('li.comment');
    this.reviewTextarea = this.container.getByRole('textbox', {
      name: 'Text field to review a product'
    });
    this.submitButton = this.container.locator('#submitButton');
  }

  // The product window takes the focus onto its first control only after the opening animation.
  // Until that happens the focus can be taken away from a field that the test started to fill.
  async expectOpen(name) {
    await expect(this.container).toBeVisible();
    await expect(this.title).toHaveText(name);
    await expect(this.container.locator('.auto-focus-absorber').first()).toBeFocused();
  }

  async expectImageLoaded() {
    await expect
      .poll(() => this.image.evaluate((img) => img.complete && img.naturalWidth > 0))
      .toBe(true);
  }

  async expectClosed() {
    await expect(this.container).toHaveCount(0);
  }

  async expectReviewCount(count) {
    await expect(this.reviewsHeader).toHaveText(`Reviews(${count})`);
  }

  async reviewCount() {
    const match = (await this.reviewsHeader.textContent()).match(/\((\d+)\)/);
    return Number(match[1]);
  }

  async expandReviews() {
    await this.reviewsHeader.click();
    await expect(this.reviewsHeader).toHaveAttribute('aria-expanded', 'true');
  }

  review(message) {
    return this.reviews.filter({ hasText: message });
  }
}

module.exports = { ProductDetailsDialog };
