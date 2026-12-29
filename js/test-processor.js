
import { processCompanyData } from "./processor.js";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(
      `FAILED: ${message}. Expected ${expected}, received ${actual}`
    );
  }

  console.log(`PASSED: ${message}`);
}

function assertTrue(condition, message) {
  if (!condition) {
    throw new Error(`FAILED: ${message}`);
  }

  console.log(`PASSED: ${message}`);
}

async function runTests() {
  // Load the JSON file using Node.js file reading.
  const dataFilePath = fileURLToPath(
    new URL("../data/filings.json", import.meta.url)
  );

  const fileContent = await readFile(dataFilePath, "utf8");
  const originalData = JSON.parse(fileContent);

  const result = processCompanyData(originalData, {
    fileName: "filings.json"
  });

  const summary = result.processingSummary;

  console.log("----- TARANGINI TESTS -----");

  assertEqual(result.metadata.totalFilings, 19, "Total filings");
  assertEqual(summary.totalAccountsFilings, 10, "Accounts filings");
  assertEqual(summary.selected, 8, "Selected records");
  assertEqual(summary.duplicate, 1, "Duplicate records");
  assertEqual(summary.superseded, 1, "Superseded records");
  assertEqual(summary.needsReview, 0, "Needs review records");
  assertEqual(summary.invalid, 0, "Invalid records");

  const s1081 = result.financialRecords.filter(
    record => record.filingId === "S1081"
  );

  assertEqual(
    s1081.filter(record => record.status === "selected").length,
    1,
    "One S1081 selected"
  );

  assertEqual(
    s1081.filter(record => record.status === "duplicate").length,
    1,
    "One S1081 duplicate"
  );

  const s1171 = result.financialRecords.find(
    record => record.filingId === "S1171"
  );

  assertTrue(Boolean(s1171), "S1171 exists");
  assertEqual(s1171.status, "selected", "S1171 selected");

  const originalS1166 = originalData.filings.find(
    filing => filing.id === "S1166"
  );

  const preservedS1166 = s1171.revisionHistory.find(
    record => record.filingId === "S1166"
  );

  assertTrue(Boolean(preservedS1166), "S1166 preserved");

  assertEqual(
    JSON.stringify(preservedS1166.originalFiling),
    JSON.stringify(originalS1166),
    "Original S1166 data preserved"
  );

  const missingYear = result.financialYears.find(
    year => year.financialYear === "2020-21"
  );

  assertTrue(Boolean(missingYear), "2020-21 exists");
  assertEqual(missingYear.status, "missing", "2020-21 is missing");

  assertEqual(
    result.metadata.processingStatus,
    "completed_with_warnings",
    "Processing completed with warnings"
  );

  console.log("----- INVALID FILING TEST -----");

  const testData = JSON.parse(JSON.stringify(originalData));

  testData.filings.push({
    id: "TEST999",
    form: "Accounts",
    filed: "31/02/2024",
    financial_year: "2016-17",
    unit: "lakhs",
    revenue: 50,
    profit: 5
  });

  const invalidResult = processCompanyData(testData);

  const invalidRecord = invalidResult.financialRecords.find(
    record => record.filingId === "TEST999"
  );

  const originalYearRecord = invalidResult.financialRecords.find(
    record => record.filingId === "S1014"
  );

  assertEqual(invalidRecord.status, "invalid", "Invalid date detected");

  assertEqual(
    originalYearRecord.status,
    "needs_review",
    "Other filing in same year needs review"
  );

  const affectedYear = invalidResult.financialYears.find(
    year => year.financialYear === "2016-17"
  );

  assertEqual(
    affectedYear.status,
    "needs_review",
    "Affected financial year needs review"
  );

  console.log("----- ALL TESTS PASSED -----");
}

runTests().catch(error => {
  console.error(error);
});
