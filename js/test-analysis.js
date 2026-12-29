
import { analyzeCompanyData } from "./analysis.js";

// --------------------------------------------------
// 1. TEST HELPER FUNCTIONS
// --------------------------------------------------

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(
      `${message}\nExpected: ${expected}\nActual: ${actual}`
    );
  }
}

function assertTrue(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function assertThrows(callback, expectedMessage, testName) {
  let errorCaught = false;

  try {
    callback();
  } catch (error) {
    errorCaught = true;

    assertTrue(
      error.message.includes(expectedMessage),
      `${testName}: Expected error containing "${expectedMessage}", but received "${error.message}"`
    );
  }

  assertTrue(
    errorCaught,
    `${testName}: Expected an error, but no error was thrown.`
  );
}

function runTest(testName, callback) {
  try {
    callback();
    console.log(`PASS: ${testName}`);
  } catch (error) {
    console.error(`FAIL: ${testName}`);
    console.error(error.message);
    throw error;
  }
}


// --------------------------------------------------
// 2. BASE TEST DATA
// --------------------------------------------------

function createTestData() {
  return {
    company: {
      name: "Tarangini Packaging Private Limited"
    },

    financialRecords: [
      {
        filingId: "S1129",
        financialYear: "2019-20",
        status: "selected",
        normalized: {
          revenue: 198.3,
          profit: -22.6,
          unit: "INR_LAKH"
        }
      },
      {
        filingId: "S1166",
        financialYear: "2021-22",
        status: "superseded",
        normalized: {
          revenue: 402.9,
          profit: 31.5,
          unit: "INR_LAKH"
        }
      },
      {
        filingId: "S1171",
        financialYear: "2021-22",
        status: "selected",
        normalized: {
          revenue: 412.9,
          profit: 29.8,
          unit: "INR_LAKH"
        }
      },
      {
        filingId: "S1204",
        financialYear: "2022-23",
        status: "selected",
        normalized: {
          revenue: 638,
          profit: 54,
          unit: "INR_LAKH"
        }
      }
    ],

    financialYears: [
      {
        financialYear: "2019-20",
        status: "available",
        filingId: "S1129"
      },
      {
        financialYear: "2020-21",
        status: "missing",
        filingId: null
      },
      {
        financialYear: "2021-22",
        status: "available",
        filingId: "S1171"
      },
      {
        financialYear: "2022-23",
        status: "available",
        filingId: "S1204"
      }
    ]
  };
}


// --------------------------------------------------
// 3. CONTIGUOUS FINANCIAL-YEAR TEST DATA
// --------------------------------------------------

function createTransitionTestData(firstProfit, secondProfit) {

  return {
    company: {
      name: "Test Company"
    },

    financialRecords: [
      {
        filingId: "T1001",
        financialYear: "2019-20",
        status: "selected",
        normalized: {
          revenue: 200,
          profit: firstProfit,
          unit: "INR_LAKH"
        }
      },
      {
        filingId: "T1002",
        financialYear: "2020-21",
        status: "selected",
        normalized: {
          revenue: 250,
          profit: secondProfit,
          unit: "INR_LAKH"
        }
      }
    ],

    financialYears: [
      {
        financialYear: "2019-20",
        status: "available",
        filingId: "T1001"
      },
      {
        financialYear: "2020-21",
        status: "available",
        filingId: "T1002"
      }
    ]
  };
}


// --------------------------------------------------
// STAGE 1 TESTS
// --------------------------------------------------


// TEST 1: Normal yearly metrics and missing-year gap

runTest("normalMetricsAndMissingYear", () => {

  const input = createTestData();
  const result = analyzeCompanyData(input);

  assertEqual(
    result.yearlyMetrics.length,
    4,
    "Should return four financial-year entries."
  );

  const year2019 = result.yearlyMetrics[0];

  assertEqual(year2019.financialYear, "2019-20", "FY should match.");
  assertEqual(year2019.revenue, 198.3, "Revenue should match.");
  assertEqual(year2019.profit, -22.6, "Profit should match.");
  assertEqual(year2019.profitStatus, "loss", "Status should be loss.");

  const year2020 = result.yearlyMetrics[1];

  assertEqual(year2020.financialYear, "2020-21", "FY should match.");
  assertEqual(year2020.status, "missing", "Year should be missing.");
  assertEqual(year2020.revenue, null, "Revenue should be null.");
  assertEqual(year2020.profit, null, "Profit should be null.");
  assertEqual(year2020.profitMargin, null, "Margin should be null.");

  assertEqual(
    year2020.revenueGrowthPercentage,
    null,
    "Growth should be null."
  );

  assertEqual(
    year2020.profitChange,
    null,
    "Profit change should be null."
  );

  const year2021 = result.yearlyMetrics[2];

  assertEqual(year2021.revenue, 412.9, "Revenue should match.");
  assertEqual(year2021.profit, 29.8, "Profit should match.");

  assertEqual(
    year2021.revenueChange,
    null,
    "Revenue change should be null after a missing year."
  );

  assertEqual(
    year2021.revenueGrowthPercentage,
    null,
    "Growth should be null after a missing year."
  );

  assertEqual(
    year2021.profitChange,
    null,
    "Profit change should be null after a missing year."
  );

  const year2022 = result.yearlyMetrics[3];

  assertEqual(year2022.revenue, 638, "Revenue should match.");
  assertEqual(year2022.profit, 54, "Profit should match.");

  assertEqual(
    year2022.revenueChange,
    225.1,
    "Revenue change should match."
  );

  assertEqual(
    year2022.revenueGrowthPercentage,
    54.52,
    "Revenue growth should match."
  );

  assertEqual(
    year2022.profitChange,
    24.2,
    "Profit change should match."
  );

});


// TEST 2: Original input must not be modified

runTest("inputIsNotModified", () => {

  const input = createTestData();
  const originalInput = JSON.stringify(input);

  analyzeCompanyData(input);

  assertEqual(
    JSON.stringify(input),
    originalInput,
    "Analysis must not modify the original input."
  );

});


// TEST 3: Available year without selected record

runTest("availableYearWithoutSelectedRecord", () => {

  const input = createTestData();

  input.financialRecords = input.financialRecords.filter(
    record => record.filingId !== "S1129"
  );

  assertThrows(
    () => analyzeCompanyData(input),
    "selected",
    "availableYearWithoutSelectedRecord"
  );

});


// TEST 4: Selected record in a missing year

runTest("selectedInMissingYear", () => {

  const input = createTestData();

  input.financialRecords.push({
    filingId: "S9995",
    financialYear: "2020-21",
    status: "selected",
    normalized: {
      revenue: 100,
      profit: 10,
      unit: "INR_LAKH"
    }
  });

  assertThrows(
    () => analyzeCompanyData(input),
    "missing",
    "selectedInMissingYear"
  );

});


// TEST 5: Selected record in a needs_review year

runTest("selectedInReviewYear", () => {

  const input = createTestData();

  input.financialYears[1].status = "needs_review";
  input.financialYears[1].filingId = null;

  input.financialRecords.push({
    filingId: "S9995",
    financialYear: "2020-21",
    status: "selected",
    normalized: {
      revenue: 100,
      profit: 10,
      unit: "INR_LAKH"
    }
  });

  assertThrows(
    () => analyzeCompanyData(input),
    "needs_review",
    "selectedInReviewYear"
  );

});


// TEST 6: Filing ID mismatch

runTest("filingIdMismatch", () => {

  const input = createTestData();

  input.financialYears[2].filingId = "S9996";

  assertThrows(
    () => analyzeCompanyData(input),
    "Filing ID mismatch",
    "filingIdMismatch"
  );

});


// TEST 7: Multiple selected records for one year

runTest("duplicateSelectedRecords", () => {

  const input = createTestData();

  input.financialRecords.push({
    filingId: "S1171",
    financialYear: "2021-22",
    status: "selected",
    normalized: {
      revenue: 500,
      profit: 40,
      unit: "INR_LAKH"
    }
  });

  assertThrows(
    () => analyzeCompanyData(input),
    "selected",
    "duplicateSelectedRecords"
  );

});


// TEST 8: Selected record year absent from coverage

runTest("selectedRecordYearAbsentFromCoverage", () => {

  const input = createTestData();

  input.financialRecords.push({
    filingId: "S9997",
    financialYear: "2023-24",
    status: "selected",
    normalized: {
      revenue: 100,
      profit: 10,
      unit: "INR_LAKH"
    }
  });

  assertThrows(
    () => analyzeCompanyData(input),
    "absent from financialYears",
    "selectedRecordYearAbsentFromCoverage"
  );

});


// TEST 9: Financial years must be chronological

runTest("financialYearsOutOfOrder", () => {

  const input = createTestData();

  input.financialYears.reverse();

  assertThrows(
    () => analyzeCompanyData(input),
    "chronological",
    "financialYearsOutOfOrder"
  );

});


// TEST 10: Invalid financial-year format

runTest("invalidFinancialYearFormat", () => {

  const input = createTestData();

  input.financialYears[0].financialYear = "2019-21";

  assertThrows(
    () => analyzeCompanyData(input),
    "financial year",
    "invalidFinancialYearFormat"
  );

});


// --------------------------------------------------
// STAGE 2 TESTS
// --------------------------------------------------


// TEST 11: Default thresholds

runTest("defaultThresholds", () => {

  const result = analyzeCompanyData(createTestData());

  assertEqual(
    result.thresholds.revenueChangePercentage,
    30,
    "Revenue threshold should be 30%."
  );

  assertEqual(
    result.thresholds.profitChangeAmount,
    10,
    "Profit threshold should be 10 lakh."
  );

  assertEqual(
    result.thresholds.profitMarginChangePercentagePoints,
    5,
    "Margin threshold should be 5 percentage points."
  );

  assertEqual(
    result.thresholds.consecutiveLossYears,
    2,
    "Consecutive loss threshold should be two years."
  );

});


// TEST 12: Revenue warning detection

runTest("revenueChangeWarning", () => {

  const result = analyzeCompanyData(createTestData());

  const warning = result.financialWarnings.find(
    item =>
      item.type === "revenue_change" &&
      item.financialYear === "2022-23"
  );

  assertTrue(
    Boolean(warning),
    "Should detect significant revenue increase."
  );

  assertEqual(
    warning.category,
    "increase",
    "Revenue warning should identify an increase."
  );

  assertEqual(
    warning.revenueGrowthPercentage,
    54.52,
    "Revenue growth should match."
  );

});


// TEST 13: Profit change warning

runTest("profitChangeWarning", () => {

  const result = analyzeCompanyData(createTestData());

  const warning = result.financialWarnings.find(
    item =>
      item.type === "profit_change" &&
      item.financialYear === "2022-23"
  );

  assertTrue(
    Boolean(warning),
    "Should detect significant reported profit change."
  );

  assertEqual(
    warning.profitChange,
    24.2,
    "Profit change should match."
  );

});


// TEST 14: Loss-to-profit transition

runTest("lossToProfitTransition", () => {

  const input = createTransitionTestData(-22.6, 15);

  const result = analyzeCompanyData(input);

  const warning = result.financialWarnings.find(
    item =>
      item.type === "profit_loss_transition" &&
      item.category === "loss_to_profit"
  );

  assertTrue(
    Boolean(warning),
    "Should detect transition from loss to profit."
  );

  assertEqual(
    warning.financialYear,
    "2020-21",
    "Transition year should match."
  );

  assertEqual(
    warning.previousFinancialYear,
    "2019-20",
    "Previous financial year should match."
  );

});


// TEST 15: Profit-to-loss transition

runTest("profitToLossTransition", () => {

  const input = createTransitionTestData(20, -15);

  const result = analyzeCompanyData(input);

  const warning = result.financialWarnings.find(
    item =>
      item.type === "profit_loss_transition" &&
      item.category === "profit_to_loss"
  );

  assertTrue(
    Boolean(warning),
    "Should detect transition from profit to loss."
  );

  assertEqual(
    warning.financialYear,
    "2020-21",
    "Transition year should match."
  );

});


// TEST 16: Missing year prevents consecutive loss detection

runTest("missingYearBreaksLossSequence", () => {

  const input = createTestData();

  const result = analyzeCompanyData(input);

  const warning = result.financialWarnings.find(
    item => item.type === "consecutive_losses"
  );

  assertEqual(
    warning,
    undefined,
    "Missing year must break a consecutive loss sequence."
  );

});


// TEST 17: Consecutive losses are detected

runTest("consecutiveLossDetection", () => {

  const input = createTransitionTestData(-22.6, -12);

  const result = analyzeCompanyData(input);

  const warning = result.financialWarnings.find(
    item => item.type === "consecutive_losses"
  );

  assertTrue(
    Boolean(warning),
    "Should detect consecutive losses."
  );

  assertEqual(
    warning.consecutiveLossYears,
    2,
    "Should identify two consecutive loss years."
  );

});


// TEST 18: Key observations

runTest("keyFinancialObservations", () => {

  const result = analyzeCompanyData(createTestData());

  const highestRevenue = result.keyObservations.find(
    item => item.type === "highest_revenue"
  );

  const highestProfit = result.keyObservations.find(
    item => item.type === "highest_reported_profit"
  );

  const profitableYears = result.keyObservations.find(
    item => item.type === "profitable_years"
  );

  const lossYears = result.keyObservations.find(
    item => item.type === "loss_making_years"
  );

  assertEqual(
    highestRevenue.value,
    638,
    "Highest revenue should match."
  );

  assertEqual(
    highestRevenue.financialYear,
    "2022-23",
    "Highest revenue year should match."
  );

  assertEqual(
    highestProfit.value,
    54,
    "Highest reported profit should match."
  );

  assertEqual(
    profitableYears.count,
    2,
    "Should identify two profitable years."
  );

  assertEqual(
    lossYears.count,
    1,
    "Should identify one loss-making year."
  );

});


// TEST 19: Custom thresholds

runTest("customThresholds", () => {

  const result = analyzeCompanyData(createTestData(), {
    thresholds: {
      revenueChangePercentage: 60
    }
  });

  assertEqual(
    result.thresholds.revenueChangePercentage,
    60,
    "Custom revenue threshold should be used."
  );

  const revenueWarning = result.financialWarnings.find(
    item => item.type === "revenue_change"
  );

  assertEqual(
    revenueWarning,
    undefined,
    "Revenue growth below the custom threshold should not trigger a warning."
  );

});


// TEST 20: Original input remains unchanged in Stage 2

runTest("stageTwoDoesNotModifyInput", () => {

  const input = createTestData();
  const originalInput = JSON.stringify(input);

  analyzeCompanyData(input);

  assertEqual(
    JSON.stringify(input),
    originalInput,
    "Stage 2 must not modify original input."
  );

});


// --------------------------------------------------
// FINAL TEST RESULT
// --------------------------------------------------

console.log("\nAll Stage 1 and Stage 2 analysis tests passed successfully.");
