
/*
  FileSure - Company Story Generation

  Stage 3 responsibilities:

  1. Validate processed company data.
  2. Build a chronological corporate timeline.
  3. Include annual return and shareholder information.
  4. Generate yearly financial summaries.
  5. Include important financial observations.
  6. Preserve missing information.
  7. Avoid inventing facts.
*/

// Creates a separate copy of JSON-compatible data.
function copyJson(value) {
  return JSON.parse(JSON.stringify(value));
}

// Validates the processed company structure.
function validateStoryInput(processedCompany, analysisResult) {
  if (
    !processedCompany ||
    typeof processedCompany !== "object" ||
    Array.isArray(processedCompany)
  ) {
    throw new Error("Valid processed company data is required.");
  }

  if (!processedCompany.company) {
    throw new Error("Company information is missing.");
  }

  if (!Array.isArray(processedCompany.corporateEvents)) {
    throw new Error("Corporate events must be an array.");
  }

  if (!Array.isArray(processedCompany.shareholderRecords)) {
    throw new Error("Shareholder records must be an array.");
  }

  if (
    !analysisResult ||
    typeof analysisResult !== "object" ||
    !Array.isArray(analysisResult.yearlyMetrics)
  ) {
    throw new Error("Valid financial analysis result is required.");
  }
}

// Converts corporate events into timeline entries.
function createCorporateTimeline(corporateEvents) {
  return corporateEvents.map(event => ({
    eventId: event.eventId ?? null,
    filingId: event.filingId ?? null,
    date: event.filedDate ?? null,
    originalFiledDate: event.originalFiledDate ?? null,
    financialYear: event.financialYear ?? null,
    type: event.type ?? "other",
    description: event.description ?? "Company filing recorded.",
    details: copyJson(event.details ?? {})
  }));
}

// Adds annual return information to the timeline.
function createAnnualReturnTimeline(shareholderRecords) {
  return shareholderRecords.map(record => ({
    eventId: `${record.filingId}#annual_return`,
    filingId: record.filingId ?? null,
    date: record.filedDate ?? null,
    originalFiledDate: record.originalFiledDate ?? null,
    financialYear: record.financialYear ?? null,
    type: "annual_return",
    description:
      Number.isFinite(record.shareholders)
        ? `Annual return reported ${record.shareholders} shareholders.`
        : "Annual return filing recorded; shareholder count unavailable.",
    details: {
      shareholders: Number.isFinite(record.shareholders)
        ? record.shareholders
        : null
    }
  }));
}

// Sorts timeline entries chronologically.
function sortTimeline(events) {
  return events.sort((a, b) => {
    if (!a.date && !b.date) return 0;
    if (!a.date) return 1;
    if (!b.date) return -1;

    return (
      a.date.localeCompare(b.date) ||
      String(a.eventId).localeCompare(String(b.eventId))
    );
  });
}

// Generates yearly financial summaries.
function createYearlySummaries(yearlyMetrics) {
  return yearlyMetrics.map(metric => {
    const available = metric.status === "available";

    return {
      financialYear: metric.financialYear,
      status: metric.status,

      revenue: available ? metric.revenue : null,

      reportedProfit: available ? metric.profit : null,

      profitMargin: available ? metric.profitMargin : null,

      revenueChange: available ? metric.revenueChange : null,

      revenueGrowthPercentage:
        available ? metric.revenueGrowthPercentage : null,

      profitChange: available ? metric.profitChange : null,

      profitStatus: available ? metric.profitStatus : null
    };
  });
}

// Creates the company profile using processor output.
function createCompanyProfile(company) {
  return {
    name: company.name ?? null,

    incorporation: company.incorporation
      ? copyJson(company.incorporation)
      : null,

    initialDirectors: Array.isArray(company.initialDirectors)
      ? [...company.initialDirectors]
      : [],

    initialCapital: company.initialCapital
      ? copyJson(company.initialCapital)
      : null
  };
}

// Main Stage 3 function.
export function generateCompanyStory(
  processedCompany,
  analysisResult
) {
  validateStoryInput(processedCompany, analysisResult);

  const corporateTimeline = createCorporateTimeline(
    processedCompany.corporateEvents
  );

  const annualReturnTimeline = createAnnualReturnTimeline(
    processedCompany.shareholderRecords
  );

  const timeline = sortTimeline([
    ...corporateTimeline,
    ...annualReturnTimeline
  ]);

  const yearlySummaries = createYearlySummaries(
    analysisResult.yearlyMetrics
  );

  return {
    companyProfile: createCompanyProfile(
      processedCompany.company
    ),

    timeline,

    yearlySummaries,

    financialHighlights: copyJson(
      analysisResult.keyObservations ?? {}
    ),

    financialWarnings: copyJson(
      analysisResult.financialWarnings ?? []
    ),

    dataQualityIssues: copyJson(
      processedCompany.dataQualityIssues ?? []
    )
  };
}
