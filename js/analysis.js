
/*
  FileSure - Company Financial Analysis

  Stage 1:
  1. Validate processedCompany input.
  2. Validate financial-year order and consistency.
  3. Select only records with status === "selected".
  4. Prepare yearly financial metrics.
  5. Preserve missing and needs_review years as null.

  Stage 2:
  1. Detect significant revenue changes.
  2. Detect significant reported profit changes.
  3. Detect profit/loss transitions.
  4. Detect significant profit-margin changes.
  5. Detect consecutive loss years.
  6. Generate key financial observations.

  All financial calculations use normalized INR_LAKH values.
  This module does not modify processedCompany.
*/


// --------------------------------------------------
// 1. DEFAULT ANALYSIS THRESHOLDS
// --------------------------------------------------

const DEFAULT_THRESHOLDS = {
    revenueChangePercentage: 30,
    profitChangeAmount: 10,
    profitMarginChangePercentagePoints: 5,
    consecutiveLossYears: 2
};


// --------------------------------------------------
// 2. VALIDATE FINANCIAL YEAR FORMAT
// --------------------------------------------------

function getFinancialYearStart(financialYear) {

    const match = /^(\d{4})-(\d{2})$/.exec(financialYear);

    if (!match) {
        throw new Error(
            `Invalid financial year format: ${financialYear}. Expected YYYY-YY.`
        );
    }

    const startYear = Number(match[1]);
    const endYear = Number(match[2]);

    if (endYear !== (startYear + 1) % 100) {
        throw new Error(
            `Invalid financial year range: ${financialYear}.`
        );
    }

    return startYear;
}


// --------------------------------------------------
// 3. INPUT VALIDATION
// --------------------------------------------------

function validateAnalysisInput(processedCompany) {

    if (
        processedCompany === null ||
        typeof processedCompany !== "object" ||
        Array.isArray(processedCompany)
    ) {
        throw new Error(
            "Invalid input: processedCompany must be an object."
        );
    }

    if (!Array.isArray(processedCompany.financialRecords)) {
        throw new Error(
            "Invalid input: financialRecords must be an array."
        );
    }

    if (!Array.isArray(processedCompany.financialYears)) {
        throw new Error(
            "Invalid input: financialYears must be an array."
        );
    }

    const validYearStatuses = [
        "available",
        "missing",
        "needs_review"
    ];

    const seenYears = new Set();
    let previousStartYear = null;

    processedCompany.financialYears.forEach((yearRecord, index) => {

        if (
            yearRecord === null ||
            typeof yearRecord !== "object" ||
            Array.isArray(yearRecord)
        ) {
            throw new Error(
                `Invalid financialYears entry at index ${index}.`
            );
        }

        if (
            typeof yearRecord.financialYear !== "string" ||
            yearRecord.financialYear.trim() === ""
        ) {
            throw new Error(
                `Invalid financialYear at index ${index}.`
            );
        }

        if (!validYearStatuses.includes(yearRecord.status)) {
            throw new Error(
                `Invalid status for financial year ${yearRecord.financialYear}.`
            );
        }

        const currentStartYear = getFinancialYearStart(
            yearRecord.financialYear
        );

        if (seenYears.has(yearRecord.financialYear)) {
            throw new Error(
                `Duplicate financial year: ${yearRecord.financialYear}.`
            );
        }

        seenYears.add(yearRecord.financialYear);

        if (
            previousStartYear !== null &&
            currentStartYear <= previousStartYear
        ) {
            throw new Error(
                `Financial years are not in chronological order at ${yearRecord.financialYear}.`
            );
        }

        previousStartYear = currentStartYear;

        if (
            yearRecord.filingId !== null &&
            (
                typeof yearRecord.filingId !== "string" ||
                yearRecord.filingId.trim() === ""
            )
        ) {
            throw new Error(
                `Invalid filingId for financial year ${yearRecord.financialYear}.`
            );
        }

        if (
            yearRecord.status !== "available" &&
            yearRecord.filingId !== null
        ) {
            throw new Error(
                `${yearRecord.status} financial year ${yearRecord.financialYear} must have filingId null.`
            );
        }

        if (
            yearRecord.status === "available" &&
            yearRecord.filingId === null
        ) {
            throw new Error(
                `Available financial year ${yearRecord.financialYear} must have a filingId.`
            );
        }

    });


    // Validate selected financial records.

    const selectedRecordsByYear = new Map();

    processedCompany.financialRecords.forEach((record, index) => {

        if (
            record === null ||
            typeof record !== "object" ||
            Array.isArray(record)
        ) {
            throw new Error(
                `Invalid financial record at index ${index}.`
            );
        }

        if (record.status !== "selected") {
            return;
        }

        if (
            typeof record.financialYear !== "string" ||
            record.financialYear.trim() === ""
        ) {
            throw new Error(
                `Selected record at index ${index} has an invalid financialYear.`
            );
        }

        if (
            typeof record.filingId !== "string" ||
            record.filingId.trim() === ""
        ) {
            throw new Error(
                `Selected record at index ${index} has an invalid filingId.`
            );
        }

        const matchingYear = processedCompany.financialYears.find(
            yearRecord =>
                yearRecord.financialYear === record.financialYear
        );

        if (!matchingYear) {
            throw new Error(
                `Selected filing ${record.filingId} belongs to ${record.financialYear}, which is absent from financialYears.`
            );
        }

        if (matchingYear.status !== "available") {
            throw new Error(
                `Selected filing ${record.filingId} belongs to ${matchingYear.status} financial year ${record.financialYear}.`
            );
        }

        if (matchingYear.filingId !== record.filingId) {
            throw new Error(
                `Filing ID mismatch for ${record.financialYear}: financialYears contains ${matchingYear.filingId}, but selected record contains ${record.filingId}.`
            );
        }

        if (selectedRecordsByYear.has(record.financialYear)) {
            throw new Error(
                `Multiple selected financial records found for ${record.financialYear}.`
            );
        }

        selectedRecordsByYear.set(record.financialYear, record);

        if (
            record.normalized === null ||
            typeof record.normalized !== "object" ||
            Array.isArray(record.normalized)
        ) {
            throw new Error(
                `Missing normalized values for filing ${record.filingId}.`
            );
        }

        if (record.normalized.unit !== "INR_LAKH") {
            throw new Error(
                `Filing ${record.filingId} must use INR_LAKH normalized values.`
            );
        }

        const revenue = record.normalized.revenue;
        const profit = record.normalized.profit;

        if (
            typeof revenue !== "number" ||
            !Number.isFinite(revenue) ||
            typeof profit !== "number" ||
            !Number.isFinite(profit)
        ) {
            throw new Error(
                `Invalid normalized revenue or profit for filing ${record.filingId}.`
            );
        }

    });


    // Every available financial year must have one selected record.

    processedCompany.financialYears.forEach(yearRecord => {

        if (yearRecord.status !== "available") {
            return;
        }

        const selectedRecord = selectedRecordsByYear.get(
            yearRecord.financialYear
        );

        if (!selectedRecord) {
            throw new Error(
                `Financial year ${yearRecord.financialYear} is marked available but has no selected financial record.`
            );
        }

        if (selectedRecord.filingId !== yearRecord.filingId) {
            throw new Error(
                `Filing ID mismatch for financial year ${yearRecord.financialYear}.`
            );
        }

    });

}


// --------------------------------------------------
// 4. SELECT FINANCIAL RECORDS
// --------------------------------------------------

function getSelectedFinancialRecords(processedCompany) {

    return processedCompany.financialRecords.filter(
        record => record.status === "selected"
    );

}


// --------------------------------------------------
// 5. ROUND NUMBERS
// --------------------------------------------------

function roundToTwoDecimals(value) {

    return Math.round(
        (value + Number.EPSILON) * 100
    ) / 100;

}


// --------------------------------------------------
// 6. PREPARE YEARLY METRICS
// --------------------------------------------------

function prepareYearlyMetrics(financialYears, selectedRecords) {

    const recordsByYear = new Map();

    selectedRecords.forEach(record => {
        recordsByYear.set(record.financialYear, record);
    });

    const yearlyMetrics = [];

    financialYears.forEach((yearRecord, index) => {

        const financialYear = yearRecord.financialYear;

        if (
            yearRecord.status === "missing" ||
            yearRecord.status === "needs_review"
        ) {

            yearlyMetrics.push({
                financialYear: financialYear,
                status: yearRecord.status,
                filingId: yearRecord.filingId,

                revenue: null,
                profit: null,
                profitMargin: null,

                revenueChange: null,
                revenueGrowthPercentage: null,
                profitChange: null,

                profitStatus: null
            });

            return;
        }

        const currentRecord = recordsByYear.get(financialYear);

        const revenue = currentRecord.normalized.revenue;
        const profit = currentRecord.normalized.profit;

        const profitMargin =
            revenue > 0
                ? roundToTwoDecimals((profit / revenue) * 100)
                : null;

        let profitStatus;

        if (profit > 0) {
            profitStatus = "profit";
        } else if (profit < 0) {
            profitStatus = "loss";
        } else {
            profitStatus = "break_even";
        }

        let revenueChange = null;
        let revenueGrowthPercentage = null;
        let profitChange = null;

        if (index > 0) {

            const previousYear = yearlyMetrics[index - 1];

            if (
                previousYear.status === "available" &&
                yearRecord.status === "available"
            ) {

                revenueChange = roundToTwoDecimals(
                    revenue - previousYear.revenue
                );

                if (previousYear.revenue > 0) {

                    revenueGrowthPercentage = roundToTwoDecimals(
                        (revenueChange / previousYear.revenue) * 100
                    );

                }

                profitChange = roundToTwoDecimals(
                    profit - previousYear.profit
                );

            }

        }

        yearlyMetrics.push({

            financialYear: financialYear,
            status: "available",
            filingId: currentRecord.filingId,

            revenue: revenue,
            profit: profit,
            profitMargin: profitMargin,

            revenueChange: revenueChange,
            revenueGrowthPercentage: revenueGrowthPercentage,
            profitChange: profitChange,

            profitStatus: profitStatus

        });

    });

    return yearlyMetrics;

}


// --------------------------------------------------
// 7. VALIDATE THRESHOLD OPTIONS
// --------------------------------------------------

function prepareThresholds(options) {

    if (
        options === null ||
        typeof options !== "object" ||
        Array.isArray(options)
    ) {
        throw new Error(
            "Invalid options: options must be an object."
        );
    }

    const suppliedThresholds = options.thresholds ?? {};

    if (
        suppliedThresholds === null ||
        typeof suppliedThresholds !== "object" ||
        Array.isArray(suppliedThresholds)
    ) {
        throw new Error(
            "Invalid thresholds: thresholds must be an object."
        );
    }

    const thresholds = {
        ...DEFAULT_THRESHOLDS,
        ...suppliedThresholds
    };

    Object.entries(DEFAULT_THRESHOLDS).forEach(([key]) => {

        const value = thresholds[key];

        if (
            typeof value !== "number" ||
            !Number.isFinite(value) ||
            value <= 0
        ) {
            throw new Error(
                `Invalid threshold "${key}": value must be a positive number.`
            );
        }

    });

    return thresholds;

}


// --------------------------------------------------
// 8. DETERMINE WARNING SEVERITY
// --------------------------------------------------

function getPercentageSeverity(value) {

    const absoluteValue = Math.abs(value);

    if (absoluteValue >= 100) {
        return "high";
    }

    if (absoluteValue >= 50) {
        return "medium";
    }

    return "low";

}


function getAmountSeverity(value) {

    const absoluteValue = Math.abs(value);

    if (absoluteValue >= 50) {
        return "high";
    }

    if (absoluteValue >= 25) {
        return "medium";
    }

    return "low";

}


// --------------------------------------------------
// 9. DETECT REVENUE CHANGE WARNINGS
// --------------------------------------------------

function detectRevenueWarnings(yearlyMetrics, thresholds) {

    const warnings = [];

    yearlyMetrics.forEach(year => {

        if (
            year.status !== "available" ||
            year.revenueGrowthPercentage === null
        ) {
            return;
        }

        const growth = year.revenueGrowthPercentage;

        if (
            Math.abs(growth) <
            thresholds.revenueChangePercentage
        ) {
            return;
        }

        const direction =
            growth > 0 ? "increase" : "decrease";

        warnings.push({

            type: "revenue_change",
            category: direction,
            severity: getPercentageSeverity(growth),

            financialYear: year.financialYear,

            previousFinancialYear:
                getPreviousAvailableYear(yearlyMetrics, year.financialYear),

            message:
                `Revenue ${direction}d by ${Math.abs(growth)}% in ${year.financialYear}.`,

            revenueChange: year.revenueChange,
            revenueGrowthPercentage: growth,

            sourceFilingIds: [year.filingId]

        });

    });

    return warnings;

}


// --------------------------------------------------
// 10. FIND PREVIOUS AVAILABLE YEAR
// --------------------------------------------------

function getPreviousAvailableYear(yearlyMetrics, financialYear) {

    const currentIndex = yearlyMetrics.findIndex(
        year => year.financialYear === financialYear
    );

    if (currentIndex <= 0) {
        return null;
    }

    const previousYear = yearlyMetrics[currentIndex - 1];

    if (previousYear.status !== "available") {
        return null;
    }

    return previousYear.financialYear;

}


// --------------------------------------------------
// 11. DETECT PROFIT CHANGE WARNINGS
// --------------------------------------------------

function detectProfitChangeWarnings(yearlyMetrics, thresholds) {

    const warnings = [];

    yearlyMetrics.forEach(year => {

        if (
            year.status !== "available" ||
            year.profitChange === null
        ) {
            return;
        }

        if (
            Math.abs(year.profitChange) <
            thresholds.profitChangeAmount
        ) {
            return;
        }

        const direction =
            year.profitChange > 0 ? "increased" : "decreased";

        warnings.push({

            type: "profit_change",
            category: direction,
            severity: getAmountSeverity(year.profitChange),

            financialYear: year.financialYear,

            previousFinancialYear:
                getPreviousAvailableYear(yearlyMetrics, year.financialYear),

            message:
                `Reported profit changed by ₹${Math.abs(year.profitChange)} lakh in ${year.financialYear}.`,

            profitChange: year.profitChange,

            sourceFilingIds: [year.filingId]

        });

    });

    return warnings;

}


// --------------------------------------------------
// 12. DETECT PROFIT / LOSS TRANSITIONS
// --------------------------------------------------

function detectProfitTransitions(yearlyMetrics) {

    const warnings = [];

    yearlyMetrics.forEach(year => {

        if (
            year.status !== "available" ||
            year.profitChange === null
        ) {
            return;
        }

        const previousIndex = yearlyMetrics.findIndex(
            item => item.financialYear === year.financialYear
        ) - 1;

        if (previousIndex < 0) {
            return;
        }

        const previousYear = yearlyMetrics[previousIndex];

        if (previousYear.status !== "available") {
            return;
        }

        let transitionType = null;
        let message = null;

        if (
            previousYear.profitStatus === "loss" &&
            year.profitStatus === "profit"
        ) {

            transitionType = "loss_to_profit";
            message =
                `The company moved from a reported loss in ${previousYear.financialYear} to a reported profit in ${year.financialYear}.`;

        } else if (
            previousYear.profitStatus === "profit" &&
            year.profitStatus === "loss"
        ) {

            transitionType = "profit_to_loss";
            message =
                `The company moved from a reported profit in ${previousYear.financialYear} to a reported loss in ${year.financialYear}.`;

        }

        if (transitionType) {

            warnings.push({

                type: "profit_loss_transition",
                category: transitionType,
                severity: "medium",

                financialYear: year.financialYear,
                previousFinancialYear: previousYear.financialYear,

                message: message,

                previousProfit: previousYear.profit,
                currentProfit: year.profit,

                sourceFilingIds: [
                    previousYear.filingId,
                    year.filingId
                ]

            });

        }

    });

    return warnings;

}


// --------------------------------------------------
// 13. DETECT PROFIT MARGIN CHANGE WARNINGS
// --------------------------------------------------

function detectProfitMarginWarnings(yearlyMetrics, thresholds) {

    const warnings = [];

    yearlyMetrics.forEach(year => {

        if (
            year.status !== "available" ||
            year.profitMargin === null
        ) {
            return;
        }

        const previousIndex = yearlyMetrics.findIndex(
            item => item.financialYear === year.financialYear
        ) - 1;

        if (previousIndex < 0) {
            return;
        }

        const previousYear = yearlyMetrics[previousIndex];

        if (
            previousYear.status !== "available" ||
            previousYear.profitMargin === null
        ) {
            return;
        }

        const marginChange = roundToTwoDecimals(
            year.profitMargin - previousYear.profitMargin
        );

        if (
            Math.abs(marginChange) <
            thresholds.profitMarginChangePercentagePoints
        ) {
            return;
        }

        const direction =
            marginChange > 0 ? "increased" : "decreased";

        warnings.push({

            type: "profit_margin_change",
            category: direction,
            severity:
                Math.abs(marginChange) >= 15
                    ? "high"
                    : Math.abs(marginChange) >= 10
                        ? "medium"
                        : "low",

            financialYear: year.financialYear,
            previousFinancialYear: previousYear.financialYear,

            message:
                `Reported profit margin ${direction} by ${Math.abs(marginChange)} percentage points in ${year.financialYear}.`,

            marginChangePercentagePoints: marginChange,

            previousProfitMargin: previousYear.profitMargin,
            currentProfitMargin: year.profitMargin,

            sourceFilingIds: [
                previousYear.filingId,
                year.filingId
            ]

        });

    });

    return warnings;

}


// --------------------------------------------------
// 14. DETECT CONSECUTIVE LOSS YEARS
// --------------------------------------------------

function detectConsecutiveLossWarnings(yearlyMetrics, thresholds) {

    const warnings = [];

    let lossSequence = [];

    function addLossWarning() {

        if (
            lossSequence.length <
            thresholds.consecutiveLossYears
        ) {
            return;
        }

        const firstYear = lossSequence[0];
        const lastYear = lossSequence[lossSequence.length - 1];

        warnings.push({

            type: "consecutive_losses",
            category: "loss_sequence",
            severity:
                lossSequence.length >= 3
                    ? "high"
                    : "medium",

            financialYear: lastYear.financialYear,
            startFinancialYear: firstYear.financialYear,

            consecutiveLossYears: lossSequence.length,

            message:
                `${lossSequence.length} consecutive available financial years reported a loss, from ${firstYear.financialYear} to ${lastYear.financialYear}.`,

            sourceFilingIds: lossSequence.map(
                year => year.filingId
            )

        });

    }

    yearlyMetrics.forEach(year => {

        if (
            year.status === "available" &&
            year.profitStatus === "loss"
        ) {

            lossSequence.push(year);

        } else {

            addLossWarning();
            lossSequence = [];

        }

    });

    // Handle a loss sequence that continues through the final year.
    addLossWarning();

    return warnings;

}


// --------------------------------------------------
// 15. DETECT ALL FINANCIAL WARNINGS
// --------------------------------------------------

function detectFinancialWarnings(yearlyMetrics, thresholds) {

    return [

        ...detectRevenueWarnings(yearlyMetrics, thresholds),

        ...detectProfitChangeWarnings(yearlyMetrics, thresholds),

        ...detectProfitTransitions(yearlyMetrics),

        ...detectProfitMarginWarnings(yearlyMetrics, thresholds),

        ...detectConsecutiveLossWarnings(yearlyMetrics, thresholds)

    ];

}


// --------------------------------------------------
// 16. GENERATE KEY FINANCIAL OBSERVATIONS
// --------------------------------------------------

function generateKeyObservations(yearlyMetrics) {

    const availableYears = yearlyMetrics.filter(
        year => year.status === "available"
    );

    const profitableYears = availableYears.filter(
        year => year.profitStatus === "profit"
    );

    const lossMakingYears = availableYears.filter(
        year => year.profitStatus === "loss"
    );

    const breakEvenYears = availableYears.filter(
        year => year.profitStatus === "break_even"
    );

    const observations = [];

    if (availableYears.length === 0) {

        return [{
            type: "insufficient_financial_data",
            message:
                "No available financial-year records were found for financial observations.",
            sourceFilingIds: []
        }];

    }


    // Highest reported revenue.

    const highestRevenueYear = availableYears.reduce(
        (highest, year) =>
            year.revenue > highest.revenue ? year : highest
    );

    observations.push({

        type: "highest_revenue",

        financialYear: highestRevenueYear.financialYear,

        value: highestRevenueYear.revenue,
        unit: "INR_LAKH",

        message:
            `The highest reported revenue was ₹${highestRevenueYear.revenue} lakh in ${highestRevenueYear.financialYear}.`,

        sourceFilingIds: [highestRevenueYear.filingId]

    });


    // Highest reported profit.

    const highestProfitYear = availableYears.reduce(
        (highest, year) =>
            year.profit > highest.profit ? year : highest
    );

    observations.push({

        type: "highest_reported_profit",

        financialYear: highestProfitYear.financialYear,

        value: highestProfitYear.profit,
        unit: "INR_LAKH",

        message:
            `The highest reported profit was ₹${highestProfitYear.profit} lakh in ${highestProfitYear.financialYear}.`,

        sourceFilingIds: [highestProfitYear.filingId]

    });


    // Profitable-year count.

    observations.push({

        type: "profitable_years",

        count: profitableYears.length,
        availableYearCount: availableYears.length,

        financialYears: profitableYears.map(
            year => year.financialYear
        ),

        message:
            `${profitableYears.length} out of ${availableYears.length} available financial years reported a profit.`,

        sourceFilingIds: profitableYears.map(
            year => year.filingId
        )

    });


    // Loss-making years.

    observations.push({

        type: "loss_making_years",

        count: lossMakingYears.length,

        financialYears: lossMakingYears.map(
            year => year.financialYear
        ),

        message:
            lossMakingYears.length > 0
                ? `Reported losses occurred in ${lossMakingYears.map(year => year.financialYear).join(", ")}.`
                : "No available financial year reported a loss.",

        sourceFilingIds: lossMakingYears.map(
            year => year.filingId
        )

    });


    // Break-even years.

    observations.push({

        type: "break_even_years",

        count: breakEvenYears.length,

        financialYears: breakEvenYears.map(
            year => year.financialYear
        ),

        message:
            breakEvenYears.length > 0
                ? `Break-even results were reported in ${breakEvenYears.map(year => year.financialYear).join(", ")}.`
                : "No available financial year reported an exact break-even result.",

        sourceFilingIds: breakEvenYears.map(
            year => year.filingId
        )

    });


    // Latest available financial year.

    const latestYear = availableYears[availableYears.length - 1];

    observations.push({

        type: "latest_financial_year",

        financialYear: latestYear.financialYear,

        revenue: latestYear.revenue,
        reportedProfit: latestYear.profit,
        profitStatus: latestYear.profitStatus,

        message:
            `In the latest available financial year (${latestYear.financialYear}), reported revenue was ₹${latestYear.revenue} lakh and reported profit/loss was ₹${latestYear.profit} lakh.`,

        sourceFilingIds: [latestYear.filingId]

    });

    return observations;

}


// --------------------------------------------------
// 17. MAIN ANALYSIS FUNCTION
// --------------------------------------------------

export function analyzeCompanyData(
    processedCompany,
    options = {}
) {

    // Stage 1: Validate input.
    validateAnalysisInput(processedCompany);

    // Stage 2: Prepare configurable thresholds.
    const thresholds = prepareThresholds(options);

    // Stage 3: Select only selected financial records.
    const selectedRecords =
        getSelectedFinancialRecords(processedCompany);

    // Stage 4: Prepare yearly financial metrics.
    const yearlyMetrics = prepareYearlyMetrics(
        processedCompany.financialYears,
        selectedRecords
    );

    // Stage 5: Detect financial warnings.
    const financialWarnings = detectFinancialWarnings(
        yearlyMetrics,
        thresholds
    );

    // Stage 6: Generate key observations.
    const keyObservations = generateKeyObservations(
        yearlyMetrics
    );

    // Stage 7: Return complete analysis results.
    return {

        thresholds: { ...thresholds },

        yearlyMetrics: yearlyMetrics,

        financialWarnings: financialWarnings,

        keyObservations: keyObservations

    };

}
