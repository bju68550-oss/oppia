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
 * TR.CD.01 Filter the translations.
 */

import {expect, test} from '@playwright/test';
import testConstants from '../../utilities/common/test-constants';
import {UserFactory} from '../../utilities/common/user-factory';
import {Contributor} from '../../utilities/user/contributor';
import {LoggedInUser} from '../../utilities/user/logged-in-user';

const hindi = 'हिन्दी (Hindi)';
const akan = 'Ákán (Akan)';

test.describe.configure({mode: 'serial'});

test.describe('Translation Reviewer', function () {
  let reviewer: Contributor & LoggedInUser;

  test.beforeAll(async function ({browser}) {
    test.setTimeout(1200000);
    reviewer = await UserFactory.createNewUser(
      'translatorReviewer',
      'translatorReviewer@example.com',
      browser
    );
    const translationAdmin = await UserFactory.createTranslationAdmin(browser);
    await translationAdmin.grantTranslationReviewRights('translatorReviewer', [
      'hi',
      'ak',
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

    const picnicId =
      await curriculumAdmin.createAndPublishAMinimalExplorationWithTitle(
        'Exploration 1',
        'Algebra',
        true
      );
    const slicesId =
      await curriculumAdmin.createAndPublishAMinimalExplorationWithTitle(
        'Exploration 2'
      );
    const reactionsId =
      await curriculumAdmin.createAndPublishAMinimalExplorationWithTitle(
        'Exploration 3'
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

    await curriculumAdmin.createAndPublishTopic(
      'States of Matter',
      'States of Matter',
      'Skill States of Matter'
    );
    await curriculumAdmin.createAndPublishStoryWithChapter(
      'The Ideal Gas Law',
      'the-ideal-gas-law',
      'Chemical Reactions',
      reactionsId,
      'States of Matter'
    );

    await submitter.navigateToContributorDashboardUsingProfileDropdown();
    await submitter.switchToTabInContributionDashboard('Translate Text');
    await submitter.filterTranslationsByTopic('Fractions');
    await submitter.selectTranslationLanguage(hindi);
    await submitter.submitChapterTranslation(
      'Cutting the Pies',
      'The Picnic Problem',
      'सामग्री 0 (पाई काटना)'
    );
    await submitter.selectTranslationLanguage(akan);
    await submitter.submitChapterTranslation(
      'Trading Slices',
      'The Picnic Problem',
      'emu nsɛm 0 (slices a wɔde sesa wɔn ho wɔn ho)'
    );
    await submitter.filterTranslationsByTopic('States of Matter');
    await submitter.selectTranslationLanguage(hindi);
    await submitter.submitChapterTranslation(
      'Chemical Reactions',
      'The Ideal Gas Law',
      'सामग्री 0'
    );
  });

  test.beforeEach(async function () {
    await reviewer.navigateToContributorDashboardUsingProfileDropdown();
  });

  test('should be able to filter by topic', async function () {
    const reactions = reviewer.getTranslationOpportunity(
      'Chemical Reactions',
      'States of Matter'
    );
    await reviewer.filterTranslationsByTopic('States of Matter');
    await expect(reactions).toBeVisible();

    await reviewer.filterTranslationsByTopic('Fractions');
    await expect(
      reviewer.getTranslationOpportunity('Cutting the Pies', 'Fractions')
    ).toBeVisible();
    await expect(
      reviewer.getTranslationOpportunity('Trading Slices', 'Fractions')
    ).toBeVisible();
    await expect(reactions).toHaveCount(0);
  });

  test('should be able to filter translations by language', async function () {
    await reviewer.filterTranslationsByTopic('Fractions');
    const pies = reviewer.getTranslationOpportunity(
      'Cutting the Pies',
      'Fractions'
    );
    const slices = reviewer.getTranslationOpportunity(
      'Trading Slices',
      'Fractions'
    );

    await reviewer.selectTranslationLanguage(akan);
    await expect(slices).toBeVisible();
    await expect(pies).toHaveCount(0);

    await reviewer.selectTranslationLanguage(hindi);
    await expect(pies).toBeVisible();
    await expect(slices).toHaveCount(0);
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
