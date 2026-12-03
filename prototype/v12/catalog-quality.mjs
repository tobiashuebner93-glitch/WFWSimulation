import { vwlQualityQuestions } from './catalog-quality-vwl.mjs';
import { organizationQualityQuestions } from './catalog-quality-organization.mjs';
import { managementQualityQuestions } from './catalog-quality-management.mjs';
import { leadershipQualityQuestions } from './catalog-quality-leadership.mjs';

import { financeQualityQuestions } from './catalog-quality-finance.mjs';
import { logisticsQualityQuestions } from './catalog-quality-logistics.mjs';
import { qualityLegalQuestions } from './catalog-quality-legal.mjs';

import { marketingQualityQuestions } from './catalog-quality-marketing.mjs';

export const qualityQuestions = Object.freeze([
  ...vwlQualityQuestions,
  ...organizationQualityQuestions,
  ...managementQualityQuestions,
  ...leadershipQualityQuestions,
  ...financeQualityQuestions,
  ...logisticsQualityQuestions,
  ...qualityLegalQuestions,
  ...marketingQualityQuestions,
]);
