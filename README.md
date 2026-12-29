FileSure – Company Financial Analysis

Live Demo Link:- https://filesure-company-analysis.netlify.app/  
GitHub Repository:- https://github.com/Saiii-2/FileSure-Company-Story

About the Project:--

FileSure is a project I developed to make company financial data easier to understand.

When I started working on this project, I wanted to find a way to take company filing data and turn it into something that people could read and understand without going through every record manually.

The application takes company filing data in JSON format, processes it and displays the available financial information along with important company events.

Instead of showing all the uploaded data as it is, FileSure organises it into a dashboard with financial summaries, charts, warnings and a company timeline.

What can you do with FileSure?--

- Upload a company's JSON filing data.
- View the company's reported revenue and profit or loss.
- Check financial performance year by year.
- Identify financial years for which data is missing.
- See unusual changes in revenue and profit or loss.
- View important company events in chronological order.
- Check duplicate, invalid and revised filing records.
- View company information available in the uploaded data.

How I built it:-

I used HTML, CSS and JavaScript to develop the application.

I divided the JavaScript functionality into separate files so that each part of the project has its own responsibility.

- "processor.js" handles the uploaded filing data, including validation, duplicate detection and revised records.
- "analysis.js" calculates financial metrics and identifies unusual financial changes.
- "story.js" prepares company information and the timeline of important events.
- "dashboard.js" displays the analysis results on the webpage.
- "app.js" connects the different parts of the application.

I also used Chart.js to display the company's financial performance through charts.

Technologies Used:-

- HTML
- CSS
- JavaScript
- Chart.js
- JSON

Project Folder Structure:-


FileSure-Company-Story/
│
|-- index.html
│
|-- css/
│   |-- styles.css
│
|-- js/
│   |-- app.js
│   |-- processor.js
│   |-- analysis.js
│   |-- story.js
│   |-- dashboard.js
│   |-- test-processor.js
│   |-- test-analysis.js
│   |-- test-story.js
│
|-- data/
│   |-- filings.json
│   |-- sample-invalid-data.json
│
|-- README.md


Running the Project:-

To run the application on your system:

1. Clone this repository or download the project.
2. Open the project folder in Visual Studio Code.
3. Run "index.html" using the Live Server extension.
4. Select a sample JSON file from the "data" folder.
5. Click the **Analyze company data** button.
6. The company analysis report will appear on the dashboard.

Testing:-

I created separate test files to check whether each major part of the application works correctly.

Run these commands from the "js" folder:

'bash
node test-processor.js
node test-analysis.js
node test-story.js
'

All three test files are currently passing

*Test summary: 59 passed, 0 failed.*

Sample Data:-

I included different JSON datasets to test the application with different types of records.

- "filings.json" – Main company filing data.
- "sample-invalid-data.json" – Used to test invalid dates, unsupported units and conflicting filing IDs.

Things I learned:-

While developing FileSure, I got practical experience working with JSON data, JavaScript modules, data validation and financial calculations.

One of the challenging parts was handling records that were duplicated, revised or contained incorrect information. I also had to make sure that missing financial data was not accidentally treated as zero.

Working on these cases helped me understand why data validation is important before performing any analysis.

Current Limitations:-

- The application currently accepts JSON filing data.
- The results depend on the information provided in the uploaded file.
- Unusual financial changes are highlighted for verification; they are not automatically considered errors.
- The current version uses a frontend-only architecture without a backend database.
- The application is intended for informational purposes and does not replace professional financial advice.



*FileSure – Company Financial Analysis*

------A project built using HTML, CSS and JavaScript.------