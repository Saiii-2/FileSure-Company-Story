
let financialChart = null;

// Formats amounts in Indian numbering style.
function formatAmount(value) {
    if (value === null || value === undefined || !Number.isFinite(value)) {
        return "—";
    }

    return `₹${value.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })} L`;
}

// Safely creates text elements.
function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value ?? "—";
    }
}

// Displays the company overview.
function renderCompanyOverview(story, processedCompany) {
    const profile = story.companyProfile;

    setText("companyName", profile.name);

    setText(
        "incorporationInfo",
        profile.incorporation
            ? `Incorporated: ${profile.incorporation.date ?? "Date unavailable"}`
            : "Incorporation information unavailable."
    );

    setText(
        "processingStatus",
        processedCompany.metadata.processingStatus === "completed_with_warnings"
            ? "Completed with warnings"
            : "Analysis completed"
    );

    const available = story.yearlySummaries.filter(
        year => year.status === "available"
    ).length;

    const missing = story.yearlySummaries.filter(
        year => year.status === "missing"
    ).length;

    setText("availableYears", available);
    setText("missingYears", `Missing years: ${missing}`);

    // Sum of reported revenue across available financial years.
    // This is not the revenue of a single financial year.
    const cumulativeRevenue = story.yearlySummaries.reduce(
        (total, year) =>
            year.status === "available"
                ? total + (year.revenue ?? 0)
                : total,
        0
    );

    setText("totalRevenue", formatAmount(cumulativeRevenue));

    const latestYear = [...story.yearlySummaries]
        .reverse()
        .find(year => year.status === "available");

    setText(
        "latestProfit",
        latestYear ? formatAmount(latestYear.reportedProfit) : "—"
    );

    setText(
        "latestProfitYear",
        latestYear
            ? `Financial year ${latestYear.financialYear}`
            : "No available financial year"
    );

    setText("warningCount", story.financialWarnings.length);
}

// Creates the revenue and profit chart.
function renderFinancialChart(yearlySummaries) {
    const canvas = document.getElementById("financialChart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    if (financialChart) {
        financialChart.destroy();
    }

    const labels = yearlySummaries.map(
        year => year.financialYear
    );

    const revenue = yearlySummaries.map(
        year => year.status === "available" ? year.revenue : null
    );

    const profit = yearlySummaries.map(
        year => year.status === "available" ? year.reportedProfit : null
    );

    financialChart = new Chart(canvas, {
        type: "bar",

        data: {
            labels,

            datasets: [
                {
                    label: "Revenue",
                    data: revenue,
                    backgroundColor: "#3157d5",
                    borderRadius: 5
                },
                {
                    label: "Reported Profit / Loss",
                    data: profit,
                    backgroundColor: "#20a477",
                    borderRadius: 5
                }
            ]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            interaction: {
                mode: "index",
                intersect: false
            },

            plugins: {
                legend: {
                    position: "bottom"
                },

                tooltip: {
                    callbacks: {
                        label(context) {
                            return `${context.dataset.label}: ${
                                context.raw === null
                                    ? "Unavailable"
                                    : formatAmount(context.raw)
                            }`;
                        }
                    }
                }
            },

            scales: {
                y: {
                    beginAtZero: false,
                    title: {
                        display: true,
                        text: "Amount (₹ lakh)"
                    }
                },

                x: {
                    title: {
                        display: true,
                        text: "Financial year"
                    }
                }
            }
        }
    });
}

// Displays financial warnings.
function renderWarnings(warnings) {
    const container = document.getElementById("warningsContainer");

    container.replaceChildren();

    if (!warnings.length) {
        container.textContent = "No financial warnings detected.";
        container.className = "empty-message";
        return;
    }

    container.className = "";

    warnings.forEach(warning => {
        const item = document.createElement("article");
        item.className = "warning-item";

        const heading = document.createElement("h4");
        heading.textContent = warning.type
            ? warning.type.replaceAll("_", " ").toUpperCase()
            : "Financial warning";

        const description = document.createElement("p");
        description.textContent =
            warning.message ?? "A financial change requires attention.";

        item.append(heading, description);
        container.appendChild(item);
    });
}

// Displays yearly financial records.
function renderFinancialTable(yearlySummaries) {
    const tbody = document.getElementById("financialTableBody");

    tbody.replaceChildren();

    yearlySummaries.forEach(year => {
        const row = document.createElement("tr");

        const values = [
            year.financialYear,
            year.status.replaceAll("_", " "),
            year.status === "available"
                ? formatAmount(year.revenue)
                : "Unavailable",
            year.status === "available"
                ? formatAmount(year.reportedProfit)
                : "Unavailable",
            year.status === "available" && year.profitMargin !== null
                ? `${year.profitMargin.toFixed(2)}%`
                : "—"
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");
            cell.textContent = value;

            if (index === 1) {
                cell.className = `status-${year.status}`;
            }

            row.appendChild(cell);
        });

        tbody.appendChild(row);
    });
}

// Displays company timeline.
function renderTimeline(events) {
    const container = document.getElementById("timelineContainer");

    container.replaceChildren();

    if (!events.length) {
        container.textContent = "No corporate events available.";
        container.className = "empty-message";
        return;
    }

    container.className = "timeline";

    events.forEach(event => {
        const item = document.createElement("article");
        item.className = "timeline-item";

        const date = document.createElement("div");
        date.className = "timeline-date";
        date.textContent = event.date ?? "Date unavailable";

        const heading = document.createElement("h4");
        heading.textContent = event.type
            .replaceAll("_", " ")
            .toUpperCase();

        const description = document.createElement("p");
        description.textContent = event.description;

        item.append(date, heading, description);
        container.appendChild(item);
    });
}

// Displays company information.
function renderCompanyInformation(profile) {
    const container = document.getElementById("companyInformation");

    container.replaceChildren();

    const information = [
        ["Company name", profile.name],
        [
            "Incorporation date",
            profile.incorporation?.date ?? "Unavailable"
        ],
        [
            "Initial directors",
            profile.initialDirectors.length
                ? profile.initialDirectors.join(", ")
                : "Unavailable"
        ],
        [
            "Initial capital",
            profile.initialCapital
                ? formatAmount(profile.initialCapital.normalizedAmount)
                : "Unavailable"
        ]
    ];

    information.forEach(([label, value]) => {
        const item = document.createElement("div");
        item.className = "info-item";

        const heading = document.createElement("span");
        heading.textContent = label;

        const content = document.createElement("h4");
        content.textContent = value ?? "Unavailable";

        item.append(heading, content);
        container.appendChild(item);
    });
}

// Converts an issue into a consistent display format.
function normalizeQualityIssue(issue, record = null) {
    const message = typeof issue === "string"
        ? issue
        : issue.message ??
          issue.description ??
          "Further verification may be required.";

    const lowerMessage = message.toLowerCase();

    // Derive meaningful titles from issue descriptions.
    let title;

    if (
    lowerMessage.includes("conflicting filing id") ||
    (
        lowerMessage.includes("conflicting filing") &&
        lowerMessage.includes("filing id")
    ) ||
    lowerMessage.includes("same filing id")
) {
    title = "Conflicting filing ID";
}else if (lowerMessage.includes("duplicate")) {
        title = "Duplicate filing excluded";
    } else if (
        lowerMessage.includes("filing date") ||
        lowerMessage.includes("filed date") ||
        lowerMessage.includes("unsupported date")
    ) {
        title = "Invalid filing date";
    } else if (lowerMessage.includes("revenue")) {
        title = "Invalid revenue data";
    } else if (lowerMessage.includes("profit")) {
        title = "Invalid profit data";
    } else {
        title = typeof issue === "object" && issue !== null
            ? issue.title ?? issue.type?.replaceAll("_", " ") ?? "Data quality issue"
            : "Data quality issue";
    }

    const severity = typeof issue === "object" && issue !== null
        ? issue.severity ?? (
            record?.status === "needs_review" || record?.status === "invalid"
                ? "High"
                : "Medium"
        )
        : (
            record?.status === "needs_review" || record?.status === "invalid"
                ? "High"
                : "Medium"
        );

    const filingId = record
        ? record.filingId ?? record.id ?? record.original?.id
        : null;

    const financialYear = record?.financialYear ?? record?.financial_year;

    const details = [
        filingId ? `Filing ID: ${filingId}` : null,
        financialYear ? `Financial year: ${financialYear}` : null
    ].filter(Boolean);

    return {
        title: String(title),
        severity: String(severity),
        message: String(message),
        details: details.join(" | ")
    };
}

// Collects data quality issues from all processing stages.
function collectDataQualityIssues(processedCompany, storyIssues = []) {
    const issues = [];

    // Issues generated during company-level processing.
    const companyIssues = [
        ...(processedCompany.dataQualityIssues ?? []),
        ...(storyIssues ?? [])
    ];

    companyIssues.forEach(issue => {
        issues.push(normalizeQualityIssue(issue));
    });

    // Issues generated while processing individual financial records.
    (processedCompany.financialRecords ?? []).forEach(record => {
        (record.processingIssues ?? []).forEach(issue => {
            issues.push(normalizeQualityIssue(issue, record));
        });
    });

    // Prevent the same issue from appearing more than once.
    const uniqueIssues = [];
    const seen = new Set();

    issues.forEach(issue => {
        const key = `${issue.title}|${issue.message}|${issue.details}`;

        if (!seen.has(key)) {
            seen.add(key);
            uniqueIssues.push(issue);
        }
    });

    return uniqueIssues;
}

// Displays data quality issues with title and severity.
function renderDataQuality(processedCompany, storyIssues) {
    const container = document.getElementById("dataQualityContainer");

    container.replaceChildren();

    const issues = collectDataQualityIssues(
        processedCompany,
        storyIssues
    );

    if (!issues.length) {
        container.textContent = "No data quality issues reported.";
        container.className = "empty-message";
        return;
    }

    container.className = "";

    issues.forEach(issue => {
        const item = document.createElement("article");
        item.className = "quality-item";

        const heading = document.createElement("h4");
        heading.textContent = issue.title;

        const severity = document.createElement("span");
        severity.className = "quality-severity";
        severity.textContent = `Severity: ${issue.severity}`;

        const description = document.createElement("p");
        description.textContent = issue.message;

        item.append(heading, severity, description);

        if (issue.details) {
            const details = document.createElement("p");
            details.className = "quality-details";
            details.textContent = issue.details;
            item.appendChild(details);
        }

        container.appendChild(item);
    });
}

// Main dashboard rendering function.
export function renderDashboard(
    processedCompany,
    analysisResult,
    companyStory
) {
    renderCompanyOverview(companyStory, processedCompany);

    renderFinancialChart(companyStory.yearlySummaries);

    renderWarnings(companyStory.financialWarnings);

    renderFinancialTable(companyStory.yearlySummaries);

    renderTimeline(companyStory.timeline);

    renderCompanyInformation(companyStory.companyProfile);

    renderDataQuality(
        processedCompany,
        companyStory.dataQualityIssues
    );

    document.getElementById("dashboard").classList.remove("hidden");

    document.getElementById("dashboard").scrollIntoView({
        behavior: "smooth"
    });
}
