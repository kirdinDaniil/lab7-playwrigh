// Priorities of the automated cases, see docs/test-cases.md.
const { allure } = require('allure-playwright');

const PRIORITY = {
  CAT: {
    '01': 'critical',
    '02': 'critical',
    '05': 'minor',
    '08': 'minor',
    '09': 'minor',
    '14': 'minor'
  },
  CARD: {
    '05': 'minor',
    '06': 'minor'
  },
  DET: {
    '01': 'critical',
    '04': 'minor',
    '07': 'minor'
  },
  REV: {
    '01': 'critical',
    '04': 'critical',
    '05': 'minor',
    '06': 'minor'
  }
};

// The test title starts with the case identifier, for example "CAT-02: ...".
function priorityOfCase(caseId) {
  const [group, number] = caseId.split('-');
  return PRIORITY[group]?.[number] ?? 'normal';
}

function setCaseSeverity(testInfo) {
  allure.severity(priorityOfCase(testInfo.title.split(':')[0]));
}

module.exports = { setCaseSeverity };
