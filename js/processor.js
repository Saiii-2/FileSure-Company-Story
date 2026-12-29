
const UNIT_TO_LAKH = {
  rupees: 1 / 100000,
  lakhs: 1,
  crores: 100
};

// Creates a separate copy of the original JSON data.
function copyJson(value) {
  return JSON.parse(JSON.stringify(value));
}

// Converts revenue or profit into lakhs.
function convertToLakhs(amount, unit) {
  const multiplier = UNIT_TO_LAKH[String(unit).toLowerCase()];

  if (multiplier === undefined || !Number.isFinite(amount)) {
    return null;
  }

  return Number((amount * multiplier).toFixed(2));
}

// Converts INR into lakhs.
function inrToLakhs(amount) {
  return Number.isFinite(amount)
    ? Number((amount / 100000).toFixed(2))
    : null;
}

// Supports YYYY-MM-DD and DD/MM/YYYY.
function normalizeDate(dateValue) {
  if (typeof dateValue !== "string") return null;

  const value = dateValue.trim();
  let year, month, day;

  let match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (match) {
    year = Number(match[1]);
    month = Number(match[2]);
    day = Number(match[3]);
  } else {
    match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

    if (!match) return null;

    day = Number(match[1]);
    month = Number(match[2]);
    year = Number(match[3]);
  }

  const date = new Date(Date.UTC(year, month - 1, day));

  // Reject impossible dates such as 31/02/2024.
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// Checks whether the financial year is valid.
function getFinancialYearStart(financialYear) {
  if (typeof financialYear !== "string") return null;

  const match = financialYear.match(/^(\d{4})-(\d{2})$/);

  if (!match) return null;

  const start = Number(match[1]);
  const expectedEnd = String((start + 1) % 100).padStart(2, "0");

  return match[2] === expectedEnd ? start : null;
}

// Checks the input JSON structure.
function validateCompanyJson(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("The JSON file must contain an object.");
  }

  if (typeof data.company !== "string" || !data.company.trim()) {
    throw new Error("The company field must be a non-empty string.");
  }

  if (!Array.isArray(data.filings)) {
    throw new Error("The filings field must be an array.");
  }
}

// Extracts company and incorporation information.
function processCompanyInformation(data, filings) {
  const incorporationIndex = filings.findIndex(
    filing => filing.form === "Incorporation"
  );

  const incorporation = incorporationIndex === -1
    ? null
    : filings[incorporationIndex];

  return {
    name: data.company,

    incorporation: incorporation
      ? {
          date: normalizeDate(incorporation.filed),
          originalFiledDate: incorporation.filed,
          filingId: incorporation.id,
          sourceRecordIndex: incorporationIndex
        }
      : null,

    initialDirectors:
      incorporation && Array.isArray(incorporation.directors)
        ? [...incorporation.directors]
        : [],

    initialCapital:
      incorporation && Number.isFinite(incorporation.capital_inr)
        ? {
            originalAmount: incorporation.capital_inr,
            originalUnit: "INR",
            normalizedAmount: inrToLakhs(incorporation.capital_inr),
            normalizedUnit: "INR_LAKH"
          }
        : null
  };
}

// Extracts and normalizes all Accounts filings.
function createFinancialRecords(filings) {
  return filings
    .map((filing, sourceRecordIndex) => ({
      filing,
      sourceRecordIndex
    }))
    .filter(item => item.filing.form === "Accounts")
    .map(({ filing, sourceRecordIndex }) => {
      const filedDate = normalizeDate(filing.filed);

      const normalizedRevenue = convertToLakhs(
        filing.revenue,
        filing.unit
      );

      const normalizedProfit = convertToLakhs(
        filing.profit,
        filing.unit
      );

      const yearStart = getFinancialYearStart(
        filing.financial_year
      );

      const processingIssues = [];

      if (!filedDate) {
        processingIssues.push("Invalid or unsupported filing date.");
      }

      if (yearStart === null) {
        processingIssues.push("Invalid financial year.");
      }

      if (normalizedRevenue === null) {
        processingIssues.push("Invalid revenue or unsupported unit.");
      }

      if (normalizedProfit === null) {
        processingIssues.push("Invalid profit or unsupported unit.");
      }

      return {
        recordKey: `${filing.id}#${sourceRecordIndex}`,
        filingId: filing.id,
        sourceRecordIndex,
        financialYear: filing.financial_year,
        filedDate,
        originalFiledDate: filing.filed,

        original: {
          revenue: filing.revenue,
          profit: filing.profit,
          unit: filing.unit,
          note: filing.note ?? null
        },

        normalized: {
          revenue: normalizedRevenue,
          profit: normalizedProfit,
          unit: "INR_LAKH"
        },

        status: processingIssues.length ? "invalid" : "candidate",

        duplicateOf: null,
        sourceFilingIds: [filing.id],
        revisionHistory: [],
        processingIssues
      };
    });
}

// Identifies duplicate filing IDs.
function handleDuplicates(records) {
  const recordsById = new Map();

  for (const record of records) {
    if (!recordsById.has(record.filingId)) {
      recordsById.set(record.filingId, []);
    }

    recordsById.get(record.filingId).push(record);
  }

  for (const sameIdRecords of recordsById.values()) {
    if (sameIdRecords.length < 2) continue;

    const signature = record => JSON.stringify({
      financialYear: record.financialYear,
      filedDate: record.filedDate,
      original: record.original,
      normalized: record.normalized
    });

    const firstSignature = signature(sameIdRecords[0]);

    const identical = sameIdRecords.every(
      record => signature(record) === firstSignature
    );

    if (identical) {
      const first = sameIdRecords[0];

      for (const duplicate of sameIdRecords.slice(1)) {
        duplicate.status = "duplicate";
        duplicate.duplicateOf = first.recordKey;

        duplicate.processingIssues.push(
          `Duplicate of ${first.recordKey}; excluded from financial analysis.`
        );
      }
    } else {
      for (const record of sameIdRecords) {
        if (record.status !== "invalid") {
          record.status = "needs_review";
        }

        record.processingIssues.push(
          "The same filing ID has conflicting filing data; manual review is required."
        );
      }
    }
  }
}

// Selects revised filings and preserves the original filing.
function handleRevisions(records, rawFilings) {
  const recordsByYear = new Map();

  for (const record of records) {
    // Ignore duplicates, but INCLUDE invalid records.
    if (record.status === "duplicate") continue;

    if (!recordsByYear.has(record.financialYear)) {
      recordsByYear.set(record.financialYear, []);
    }

    recordsByYear.get(record.financialYear).push(record);
  }

  for (const sameYearRecords of recordsByYear.values()) {

    // Invalid or unresolved records block automatic selection.
    const hasBlockingRecord = sameYearRecords.some(
      record =>
        record.status === "invalid" ||
        record.status === "needs_review"
    );

    if (hasBlockingRecord) {
      for (const record of sameYearRecords) {
        if (record.status === "candidate") {
          record.status = "needs_review";

          record.processingIssues.push(
            "Another filing for this financial year is invalid or needs review. Manual review is required."
          );
        }
      }

      continue;
    }

    const revisedRecords = sameYearRecords.filter(record =>
      typeof record.original.note === "string" &&
      record.original.note.toLowerCase().includes("revised")
    );

    if (revisedRecords.length === 1) {
      const revised = revisedRecords[0];

      revised.status = "selected";

      for (const oldRecord of sameYearRecords) {
        if (oldRecord === revised) continue;

        oldRecord.status = "superseded";

        revised.sourceFilingIds.push(oldRecord.filingId);

        // Preserve the complete original filing.
        revised.revisionHistory.push({
          filingId: oldRecord.filingId,
          recordKey: oldRecord.recordKey,
          sourceRecordIndex: oldRecord.sourceRecordIndex,
          status: "superseded",

          originalFiling: copyJson(
            rawFilings[oldRecord.sourceRecordIndex]
          ),

          original: { ...oldRecord.original },
          normalized: { ...oldRecord.normalized }
        });
      }

    } else if (
      revisedRecords.length > 1 ||
      sameYearRecords.length > 1
    ) {
      for (const record of sameYearRecords) {
        record.status = "needs_review";

        record.processingIssues.push(
          "Multiple filings exist for this financial year without one clear revision to select."
        );
      }

    } else if (sameYearRecords.length === 1) {
      sameYearRecords[0].status = "selected";
    }
  }
}

// Creates a continuous list of financial years.
function createFinancialYears(records) {
  const yearsWithRecords = records
    .map(record => getFinancialYearStart(record.financialYear))
    .filter(year => year !== null);

  if (yearsWithRecords.length === 0) return [];

  const firstYear = Math.min(...yearsWithRecords);
  const lastYear = Math.max(...yearsWithRecords);

  const financialYears = [];

  for (let year = firstYear; year <= lastYear; year++) {
    const label = `${year}-${String((year + 1) % 100).padStart(2, "0")}`;

    const yearRecords = records.filter(
      record => record.financialYear === label
    );

    const hasSelected = yearRecords.some(
      record => record.status === "selected"
    );

    const hasReview = yearRecords.some(
      record =>
        record.status === "needs_review" ||
        record.status === "invalid"
    );

    let status;

    if (hasSelected) {
      status = "available";
    } else if (hasReview || yearRecords.length > 0) {
      status = "needs_review";
    } else {
      status = "missing";
    }

    const selectedRecord = yearRecords.find(
      record => record.status === "selected"
    );

    financialYears.push({
      financialYear: label,
      status,
      filingId: selectedRecord ? selectedRecord.filingId : null
    });
  }

  return financialYears;
}

// Extracts annual return and shareholder information.
function processAnnualReturns(filings) {
  return filings
    .map((filing, sourceRecordIndex) => ({
      filing,
      sourceRecordIndex
    }))
    .filter(item => item.filing.form === "Annual return")
    .map(({ filing, sourceRecordIndex }) => ({
      filingId: filing.id,
      sourceRecordIndex,
      financialYear: filing.financial_year,
      filedDate: normalizeDate(filing.filed),
      originalFiledDate: filing.filed,
      shareholders: filing.shareholders
    }));
}

// Extracts company events.
function processCorporateEvents(filings) {
  const eventTypes = {
    "Incorporation": "incorporation",
    "Share allotment": "share_allotment",
    "Loan registered": "loan_registered",
    "Loan repaid": "loan_repaid",
    "Director left": "director_left",
    "Director joined": "director_joined"
  };

  return filings
    .map((filing, sourceRecordIndex) => ({
      filing,
      sourceRecordIndex
    }))
    .filter(item => eventTypes[item.filing.form])
    .map(({ filing, sourceRecordIndex }) => {
      const type = eventTypes[filing.form];

      let description = filing.form;
      const details = {};

      if (type === "incorporation") {
        description =
          `Company incorporated with initial directors: ${(filing.directors || []).join(", ")}.`;

        details.directors = filing.directors || [];
        details.capitalInr = filing.capital_inr ?? null;
        details.capitalInLakhs = inrToLakhs(filing.capital_inr);

      } else if (type === "share_allotment") {
        description =
          `${filing.shares} shares allotted; reported amount raised: ₹${filing.raised_inr}.`;

        details.shares = filing.shares;
        details.raisedInr = filing.raised_inr;
        details.raisedInLakhs = inrToLakhs(filing.raised_inr);

      } else if (
        type === "loan_registered" ||
        type === "loan_repaid"
      ) {
        description =
          `${filing.form}: ₹${filing.amount_inr} with ${filing.lender}.`;

        details.lender = filing.lender;
        details.amountInr = filing.amount_inr;
        details.amountInLakhs = inrToLakhs(filing.amount_inr);

      } else {
        description =
          `${filing.name} ${type === "director_left" ? "left" : "joined"} as a director.`;

        details.name = filing.name;
      }

      return {
        eventId: `${filing.id}#${sourceRecordIndex}`,
        filingId: filing.id,
        sourceRecordIndex,
        type,
        filedDate: normalizeDate(filing.filed),
        originalFiledDate: filing.filed,
        financialYear: filing.financial_year ?? null,
        description,
        details
      };
    })
    .sort((a, b) => {
      if (!a.filedDate && !b.filedDate) {
        return a.sourceRecordIndex - b.sourceRecordIndex;
      }

      if (!a.filedDate) return 1;
      if (!b.filedDate) return -1;

      return (
        a.filedDate.localeCompare(b.filedDate) ||
        a.sourceRecordIndex - b.sourceRecordIndex
      );
    });
}

// Detects inconsistencies in matching loan filing dates.
function detectLoanFilingDateIssues(corporateEvents) {
  const registrations = corporateEvents.filter(
    event => event.type === "loan_registered"
  );

  const repayments = corporateEvents.filter(
    event => event.type === "loan_repaid"
  );

  const issues = [];

  for (const repayment of repayments) {
    const matchingRegistrations = registrations.filter(
      registration =>
        registration.details.lender === repayment.details.lender &&
        registration.details.amountInr === repayment.details.amountInr &&
        registration.filedDate &&
        repayment.filedDate &&
        registration.filedDate > repayment.filedDate
    );

    for (const registration of matchingRegistrations) {
      issues.push({
        issueId: `LOAN_DATE_${repayment.sourceRecordIndex}_${registration.sourceRecordIndex}`,
        type: "filing_chronology",
        severity: "medium",
        title: "Loan filing date inconsistency",
        message:
          `The loan repayment filing (${repayment.filedDate}) is dated before ` +
          `the matching loan registration filing (${registration.filedDate}). ` +
          `This is a filing-date order inconsistency. The records do not establish ` +
          `the actual loan transaction sequence.`,
        relatedFilingIds: [
          repayment.filingId,
          registration.filingId
        ]
      });
    }
  }

  return issues;
}

// Main function: processes the complete company JSON.
export function processCompanyData(parsedData, options = {}) {
  validateCompanyJson(parsedData);

  // Keep all original filings unchanged.
  const rawFilings = copyJson(parsedData.filings);

  const company = processCompanyInformation(
    parsedData,
    rawFilings
  );

  const financialRecords = createFinancialRecords(rawFilings);

  handleDuplicates(financialRecords);

  handleRevisions(financialRecords, rawFilings);

  const financialYears = createFinancialYears(financialRecords);

  const shareholderRecords = processAnnualReturns(rawFilings);

  const corporateEvents = processCorporateEvents(rawFilings);

  // Generate data-quality warnings separately from financial warnings.
  const dataQualityIssues =
    detectLoanFilingDateIssues(corporateEvents);

  const warningStatuses = new Set([
    "duplicate",
    "superseded",
    "needs_review",
    "invalid"
  ]);

  const recordsWithWarnings = financialRecords.filter(
    record => warningStatuses.has(record.status)
  );

  const needsReviewCount = financialRecords.filter(
    record => record.status === "needs_review"
  ).length;

  const invalidCount = financialRecords.filter(
    record => record.status === "invalid"
  ).length;

  return {
    metadata: {
      fileName: options.fileName ?? null,
      totalFilings: rawFilings.length,

      processingStatus:
        recordsWithWarnings.length > 0
          ? "completed_with_warnings"
          : "completed",

      warningCount: recordsWithWarnings.length
    },

    company,

    source: {
      originalNote: parsedData.note ?? null,
      rawFilings
    },

    financialRecords,
    financialYears,
    shareholderRecords,
    corporateEvents,

    dataQualityIssues,
    financialWarnings: [],
    analysis: {},
    companyStory: [],

    processingSummary: {
      totalAccountsFilings: financialRecords.length,

      selected: financialRecords.filter(
        record => record.status === "selected"
      ).length,

      duplicate: financialRecords.filter(
        record => record.status === "duplicate"
      ).length,

      superseded: financialRecords.filter(
        record => record.status === "superseded"
      ).length,

      needsReview: needsReviewCount,
      invalid: invalidCount,

      availableYears: financialYears.filter(
        year => year.status === "available"
      ).length,

      missingYears: financialYears.filter(
        year => year.status === "missing"
      ).length,

      yearsNeedingReview: financialYears.filter(
        year => year.status === "needs_review"
      ).length
    }
  };
}
