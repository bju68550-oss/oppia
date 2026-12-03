// Copyright 2025 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS-IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Page object for reviewing suggested chapter translations.
 */

import {expect, Locator} from '@playwright/test';
import {Contributor} from './contributor';

export class TranslationReview {
  constructor(private readonly reviewer: Contributor) {}

  get dialog(): Locator {
    return this.reviewer.page.locator('.modal-content').filter({
      has: this.reviewer.page.locator('.e2e-test-translation-review-modal'),
    });
  }

  get previous(): Locator {
    return this.dialog.locator('.e2e-test-pagination-button-previous');
  }

  get next(): Locator {
    return this.dialog.locator('.e2e-test-pagination-button-next');
  }

  get content(): Locator {
    return this.dialog.locator(
      '.e2e-test-review-content-container .e2e-test-translated-content'
    );
  }

  get reject(): Locator {
    return this.dialog.locator('.e2e-test-translation-reject-button');
  }

  /** Opens the selected lesson and then the selected suggestion for review. */
  async open(
    chapter: string,
    story: string,
    translation: string,
    context: string
  ): Promise<void> {
    await this.reviewer
      .getTranslationOpportunity(chapter, story)
      .locator('.e2e-test-opportunity-list-item-button')
      .click();
    const suggestion = this.reviewer.getTranslationOpportunity(
      translation,
      context
    );
    // On mobile the entire row is a button. On desktop it contains one.
    await suggestion
      .and(this.reviewer.page.getByRole('button'))
      .or(suggestion.getByRole('button', {name: 'Review', exact: true}))
      .click();
    await expect(
      this.dialog.getByRole('heading', {
        name: 'Review Translation Contributions',
      })
    ).toBeVisible();
    await expect(this.content).toHaveText(translation);
  }

  /** Opens and saves the current translation in the review editor. */
  async updateCurrentTranslation(translation: string): Promise<void> {
    await this.dialog.getByRole('button', {name: 'Edit', exact: true}).click();
    const editor = this.content.locator('.e2e-test-rte:visible');
    await editor.fill(translation);
    await editor.press('Enter');
    const update = this.dialog.locator('.e2e-test-update-translation-button');
    await expect(update).toBeEnabled();
    await update.click();
    await expect(update).toBeHidden();
    await expect(this.content).toHaveText(translation);
  }

  /** Submits the review, optionally recording feedback for the contributor. */
  async resolve(action: 'accept' | 'reject', comment?: string): Promise<void> {
    if (comment) {
      await this.dialog
        .locator('.e2e-test-suggestion-review-message')
        .fill(comment);
    }
    const button =
      action === 'accept'
        ? this.dialog.locator('.e2e-test-translation-accept-button')
        : this.reject;
    await button.click();
  }
}
