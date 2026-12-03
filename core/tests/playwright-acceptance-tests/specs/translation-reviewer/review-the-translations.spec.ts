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
 * @fileoverview Acceptance test from CUJv3 Doc
 * https://docs.google.com/document/d/1D7kkFTzg3rxUe3QJ_iPlnxUzBFNElmRkmAWss00nFno/
 *
 * TR.CD. Review the translations.
 * Review-tab snapshot baselines by Akshaj Rawat (oppia/oppia#27500).
 */

import {expect, test} from '@playwright/test';
import testConstants from '../../utilities/common/test-constants';
import {UserFactory} from '../../utilities/common/user-factory';
import {Contributor} from '../../utilities/user/contributor';
import {LoggedInUser} from '../../utilities/user/logged-in-user';
import {TranslationReview} from '../../utilities/user/translation-reviewer';

test.describe.configure({mode: 'serial'});

test.describe('Translation Reviewer', function () {
  let reviewer: Contributor & LoggedInUser;
  let review: TranslationReview;

  test.beforeAll(async function ({browser}) {
    test.setTimeout(900000);
    reviewer = await UserFactory.createNewUser(
      'translatorReviewer',
      'translatorReviewer@example.com',
      browser
    );
    review = new TranslationReview(reviewer);
    const translationAdmin = await UserFactory.createTranslationAdmin(browser);
    await translationAdmin.grantTranslationReviewRights('translatorReviewer', [
      'hi',
    ]);

    const submitter = await UserFactory.createNewUser(
      'translatorSubmitter',
      'translatorSubmitter@example.com',
      browser
    );
    const curriculumAdmin = await UserFactory.createNewUser(
      'curriculumAdm',
      'curriculumAdm@example.com',
      browser,
      [testConstants.Roles.CURRICULUM_ADMIN]
    );
    const picnicId = await curriculumAdmin.createAndPublishExplorationWithCards(
      'Exploration 1',
      'Mathematics',
      4,
      true
    );
    const slicesId =
      await curriculumAdmin.createAndPublishExplorationWithCards(
        'Exploration 2'
      );
    await curriculumAdmin.createAndPublishTopic(
      'Fractions',
      'Fraction Foundations',
      'Unit Fractions',
      true
    );
    await curriculumAdmin.createAndPublishStoryWithChapter(
      'The Picnic Problem',
      'the-picnic-problem',
      'Cutting the Pies',
      picnicId,
      'Fractions'
    );
    // Publishing increments the story version on the server.
    await curriculumAdmin.reloadPage();
    await curriculumAdmin.addChapter('Trading Slices', slicesId);
    await curriculumAdmin.saveStoryDraft();

    await submitter.navigateToContributorDashboardUsingProfileDropdown();
    await submitter.switchToTabInContributionDashboard('Translate Text');
    await submitter.filterTranslationsByTopic('Fractions');
    // Skip the Continue button between successive card contents.
    await submitter.selectTranslationLanguage('हिन्दी (Hindi)');
    await submitter.submitChapterTranslation(
      'Cutting the Pies',
      'The Picnic Problem',
      ['सामग्री 0', null, 'सामग्री 1', null, 'सामग्री 2', null, 'सामग्री 3']
    );
    await submitter.selectTranslationLanguage('Ákán (Akan)');
    await submitter.submitChapterTranslation(
      'Trading Slices',
      'The Picnic Problem',
      ['सामग्री 0', null, 'सामग्री 1']
    );
  });

  test('should be able to view all pending reviews', async function () {
    await reviewer.navigateToContributorDashboardUsingProfileDropdown();
    const chapter = reviewer.getTranslationOpportunity(
      'Cutting the Pies',
      'Fractions'
    );
    await expect(chapter.locator('mat-icon.pin-icon')).toBeVisible();
    await reviewer.expectScreenshotToMatch('translationReviewerReviewTab');
  });

  test('should be able to move between review cards', async function () {
    await review.open(
      'Cutting the Pies',
      'Fractions - The Picnic Problem',
      'सामग्री 0',
      'Fractions / The Picnic'
    );
    await expect(review.previous).toBeDisabled();
    await review.next.click();
    await expect(review.content).toHaveText('सामग्री 1');
    await expect(review.previous).toBeEnabled();
    await review.previous.click();
    await expect(review.content).toHaveText('सामग्री 0');
  });

  test('should be able to accept the translation', async function () {
    await review.resolve('accept');
    await expect(review.content).toHaveText('सामग्री 1');
    await review.resolve('accept', 'Review comment');
    await expect(review.content).toHaveText('सामग्री 2');
    await review.updateCurrentTranslation('विषयवस्तु 2');
    await review.resolve('accept', 'I have added some changes.');
    await expect(review.content).toHaveText('सामग्री 3');
  });

  test('should be able to reject a translation', async function () {
    await expect(review.reject).toBeDisabled();
    await review.resolve('reject', 'Some lines are not translated properly');
    await expect(review.dialog).toBeHidden();
  });

  test('should be able to check contribution stats', async function () {
    await reviewer.navigateToTabInMyContributions('Contribution Stats');
    await reviewer.selectContributionTypeInContributionDashboard(
      'Translation Reviews'
    );
    await reviewer.expectContributionTableToContainRow([
      null,
      'Fractions',
      '4',
      '8',
      '3',
      '6',
    ]);
  });

  test('should be able to see the badges', async function () {
    await reviewer.navigateToTabInMyContributions('Badges');
    await reviewer.expectBadgesToContain('1', 'Review', 'हिन्दी');
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
