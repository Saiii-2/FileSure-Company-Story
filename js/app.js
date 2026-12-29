import { processCompanyData } from "./processor.js";
import { analyzeCompanyData } from "./analysis.js";
import { generateCompanyStory } from "./story.js";
import { renderDashboard } from "./dashboard.js";

// Get HTML elements.
const fileInput = document.getElementById("jsonFile");
const fileName = document.getElementById("fileName");
const analyzeButton = document.getElementById("analyzeButton");
const uploadMessage = document.getElementById("uploadMessage");

const uploadScreen = document.getElementById("uploadScreen");
const loadingScreen = document.getElementById("loadingScreen");
const dashboardScreen = document.getElementById("dashboardScreen");

const loadingMessage = document.getElementById("loadingMessage");
const backButton = document.getElementById("backButton");

// Store the selected file.
let selectedFile = null;

// Display upload messages.
function showMessage(message, type = "info") {
    uploadMessage.textContent = message;

    uploadMessage.style.color =
        type === "error"
            ? "#c43d4b"
            : type === "success"
                ? "#16845b"
                : "#697386";
}

// Switch between application screens.
function showScreen(screenName) {
    uploadScreen.classList.add("hidden");
    loadingScreen.classList.add("hidden");
    dashboardScreen.classList.add("hidden");

    if (screenName === "upload") {
        uploadScreen.classList.remove("hidden");
    }

    if (screenName === "loading") {
        loadingScreen.classList.remove("hidden");
    }

    if (screenName === "dashboard") {
        dashboardScreen.classList.remove("hidden");
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// Allow the browser to display the loading screen.
function waitForScreenUpdate() {
    return new Promise(resolve => {
        requestAnimationFrame(() => {
            setTimeout(resolve, 250);
        });
    });
}

// Handle file selection.
fileInput.addEventListener("change", () => {
    selectedFile = fileInput.files[0] ?? null;

    if (!selectedFile) {
        fileName.textContent = "";
        analyzeButton.disabled = true;
        showMessage("No file selected.");
        return;
    }

    if (!selectedFile.name.toLowerCase().endsWith(".json")) {
        selectedFile = null;
        fileInput.value = "";
        fileName.textContent = "";
        analyzeButton.disabled = true;

        showMessage("Please select a valid JSON file.", "error");
        return;
    }

    fileName.textContent = `Selected file: ${selectedFile.name}`;

    analyzeButton.disabled = false;

    showMessage("File selected successfully.", "success");
});

// Read and parse the uploaded JSON file.
async function readJsonFile(file) {
    const content = await file.text();

    try {
        return JSON.parse(content);
    } catch {
        throw new Error("Invalid JSON. Please upload a valid JSON file.");
    }
}

// Main application workflow.
async function runAnalysis() {
    if (!selectedFile) {
        showMessage("Please select a JSON file first.", "error");
        return;
    }

    analyzeButton.disabled = true;
    analyzeButton.textContent = "Analyzing...";

    showScreen("loading");

    try {
        // Allow the loading animation to appear.
        loadingMessage.textContent = "Reading company filing data...";
        await waitForScreenUpdate();

        // Step 1: Read uploaded JSON.
        const rawData = await readJsonFile(selectedFile);

        // Step 2: Process and normalize company data.
        loadingMessage.textContent = "Validating and organizing company records...";

        await waitForScreenUpdate();

        const processedCompany = processCompanyData(rawData, {
            fileName: selectedFile.name
        });

        // Step 3: Analyze financial performance.
        loadingMessage.textContent = "Calculating financial metrics...";

        await waitForScreenUpdate();

        const analysisResult = analyzeCompanyData(processedCompany);

        // Step 4: Generate company story and timeline.
        loadingMessage.textContent = "Generating company timeline and insights...";

        await waitForScreenUpdate();

        const companyStory = generateCompanyStory(
            processedCompany,
            analysisResult
        );

        // Step 5: Prepare and display dashboard.
        loadingMessage.textContent = "Preparing your financial dashboard...";

        await waitForScreenUpdate();

        // Reveal the dashboard screen before rendering its chart.
        showScreen("dashboard");

        renderDashboard(
            processedCompany,
            analysisResult,
            companyStory
        );

    } catch (error) {
        console.error("FileSure analysis error:", error);

        showScreen("upload");

        showMessage(
            error.message || "Something went wrong during analysis.",
            "error"
        );

    } finally {
        analyzeButton.disabled = !selectedFile;
        analyzeButton.textContent = "Analyze company data";
    }
}

// Return to the upload screen.
function returnToUpload() {
    showScreen("upload");
}

// Connect the buttons.
analyzeButton.addEventListener("click", runAnalysis);
backButton.addEventListener("click", returnToUpload);