
import { generateCompanyStory } from "./story.js";

let passed = 0;
let failed = 0;

function assertEqual(actual, expected, testName) {
  if (JSON.stringify(actual) === JSON.stringify(expected)) {
    console.log(`PASS: ${testName}`);
    passed++;
  } else {
    console.error(`FAIL: ${testName}`);
    console.error("Expected:", expected);
    console.error("Actual:", actual);
    failed++;
  }
}

function assertTrue(condition, testName) {
  if (condition) {
    console.log(`PASS: ${testName}`);
    passed++;
  } else {
    console.error(`FAIL: ${testName}`);
    failed++;
  }
}

function assertThrows(callback, testName) {
  try {
    callback();
    console.error(`FAIL: ${testName}`);
    failed++;
  } catch {
    console.log(`PASS: ${testName}`);
    passed++;
  }
}

function createTestData() {
  return {
    company: {
      name: "Tarangini Packaging Private Limited",

      incorporation: {
        date: "2016-07-11",
        originalFiledDate: "11/07/2016",
        filingId: "S1001",
        sourceRecordIndex: 0
      },

      initialDirectors: ["Meera Joshi", "Arvind Rao"],

      initialCapital: {
        originalAmount: 100000,
        originalUnit: "INR",
        normalizedAmount: 1,
        normalizedUnit: "INR_LAKH"
      }
    },

    corporateEvents: [
      {
        eventId: "S1001#0",
        filingId: "S1001",
        sourceRecordIndex: 0,
        type: "incorporation",
        filedDate: "2016-07-11",
        originalFiledDate: "11/07/2016",
        financialYear: "2016-17",
        description: "Company incorporated.",
        details: {
          directors: ["Meera Joshi", "Arvind Rao"]
        }
      },

      {
        eventId: "S1077#1",
        filingId: "S1077",
        sourceRecordIndex: 1,
        type: "share_allotment",
        filedDate: "2019-02-15",
        originalFiledDate: "15/02/2019",
        financialYear: "2018-19",
        description: "Shares allotted.",
        details: {
          shares: 15000,
          raisedInr: 4500000,
          raisedInLakhs: 45
        }
      },

      {
        eventId: "S2001#2",
        filingId: "S2001",
        sourceRecordIndex: 2,
        type: "director_left",
        filedDate: "2020-12-02",
        originalFiledDate: "02/12/2020",
        financialYear: "2020-21",
        description: "Arvind Rao left as a director.",
        details: {
          name: "Arvind Rao"
        }
      },

      {
        eventId: "S2002#3",
        filingId: "S2002",
        sourceRecordIndex: 3,
        type: "director_joined",
        filedDate: "2020-12-02",
        originalFiledDate: "02/12/2020",
        financialYear: "2020-21",
        description: "Farah Khan joined as a director.",
        details: {
          name: "Farah Khan"
        }
      }
    ],

    shareholderRecords: [
      {
        filingId: "S3001",
        sourceRecordIndex: 4,
        financialYear: "2016-17",
        filedDate: "2017-09-01",
        originalFiledDate: "01/09/2017",
        shareholders: 2
      },
      {
        filingId: "S3002",
        sourceRecordIndex: 5,
        financialYear: "2022-23",
        filedDate: "2023-08-01",
        originalFiledDate: "01/08/2023",
        shareholders: 5
      }
    ],

    dataQualityIssues: [
      {
        type: "missing_financial_year",
        message: "Financial data unavailable."
      }
    ]
  };
}

function createAnalysisData() {
  return {
    yearlyMetrics: [
      {
        financialYear: "2016-17",
        status: "available",
        revenue: 18.4,
        profit: -3.1,
        profitMargin: -16.85,
        revenueChange: null,
        revenueGrowthPercentage: null,
        profitChange: null,
        profitStatus: "loss"
      },
      {
        financialYear: "2017-18",
        status: "available",
        revenue: 96.4,
        profit: 4.1,
        profitMargin: 4.25,
        revenueChange: 78,
        revenueGrowthPercentage: 423.91,
        profitChange: 7.2,
        profitStatus: "profit"
      },
      {
        financialYear: "2018-19",
        status: "missing",
        revenue: null,
        profit: null,
        profitMargin: null,
        revenueChange: null,
        revenueGrowthPercentage: null,
        profitChange: null,
        profitStatus: null
      }
    ],

    keyObservations: {
      highest_revenue: {
        financialYear: "2017-18",
        value: 96.4
      },
      profitable_years: 1
    },

    financialWarnings: [
      {
        type: "revenue_change",
        severity: "high"
      }
    ]
  };
}

// Prepare test input.
const processedCompany = createTestData();
const analysisResult = createAnalysisData();

console.log("----- FILESURE STAGE 3 TESTS -----");

// Test 1
const story = generateCompanyStory(
  processedCompany,
  analysisResult
);

assertEqual(
  story.companyProfile.name,
  "Tarangini Packaging Private Limited",
  "Company name"
);

// Test 2
assertEqual(
  story.companyProfile.incorporation.date,
  "2016-07-11",
  "Incorporation information"
);

// Test 3
assertEqual(
  story.companyProfile.initialDirectors.length,
  2,
  "Initial directors"
);

// Test 4
assertEqual(
  story.timeline.length,
  6,
  "Corporate events and annual returns included"
);

// Test 5
assertEqual(
  story.timeline[0].type,
  "incorporation",
  "Timeline starts with incorporation"
);

// Test 6
assertEqual(
  story.timeline[1].type,
  "annual_return",
  "Annual return included in timeline"
);

// Test 7
assertEqual(
  story.timeline[2].type,
  "share_allotment",
  "Share allotment included"
);

// Test 8
assertEqual(
  story.timeline[3].date,
  "2020-12-02",
  "Director events have correct date"
);

// Test 9
assertEqual(
  story.timeline[5].type,
  "annual_return",
  "Later annual return included"
);

// Test 10
assertEqual(
  story.yearlySummaries.length,
  3,
  "Yearly summaries generated"
);

// Test 11
assertEqual(
  story.yearlySummaries[2].status,
  "missing",
  "Missing financial year preserved"
);

// Test 12
assertEqual(
  story.yearlySummaries[2].revenue,
  null,
  "Missing year revenue remains null"
);

// Test 13
assertEqual(
  story.financialHighlights.profitable_years,
  1,
  "Financial highlights included"
);

// Test 14
assertEqual(
  story.financialWarnings.length,
  1,
  "Financial warnings included"
);

// Test 15
assertEqual(
  story.dataQualityIssues.length,
  1,
  "Data quality issues included"
);

// Test 16
const originalBefore = JSON.stringify(processedCompany);

generateCompanyStory(processedCompany, analysisResult);

assertEqual(
  JSON.stringify(processedCompany),
  originalBefore,
  "Original processed company data is unchanged"
);

// Test 17
assertThrows(
  () => generateCompanyStory(null, analysisResult),
  "Invalid company input rejected"
);

// Test 18
assertThrows(
  () => generateCompanyStory(processedCompany, null),
  "Invalid analysis input rejected"
);

// Test 19
const noDateData = createTestData();

noDateData.corporateEvents[0].filedDate = null;

const noDateStory = generateCompanyStory(
  noDateData,
  analysisResult
);

assertEqual(
  noDateStory.timeline.at(-1).date,
  null,
  "Events without dates are preserved at the end"
);

// Test 20
assertTrue(
  story.timeline.every(
    (event, index, array) =>
      index === 0 ||
      !event.date ||
      !array[index - 1].date ||
      array[index - 1].date <= event.date
  ),
  "Timeline is chronologically ordered"
);

console.log("\n----- TEST SUMMARY -----");
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);

if (failed > 0) {
  throw new Error("Some Stage 3 tests failed.");
}

console.log("\nAll Stage 3 tests passed successfully.");
