# CP25C08 Phase 3 setup

Phase 3 adds persistent student submissions and a PIN-protected faculty dashboard while retaining the Phase 2 learning activities and first-attempt scoring.

## 1. Create the dedicated Google Spreadsheet

1. Open [Google Apps Script](https://script.google.com/) and create a new standalone project named **CP25C08 Phase 3 Backend**.
2. Replace the default contents of `Code.gs` with the contents of this repository's `phase3/Code.gs`.
3. Save the project.
4. In the function selector, choose `setupCP25C08` and click **Run**. Authorise the requested Google Sheets permissions.
5. Open **Execution log**. Copy the spreadsheet URL logged by the setup function. The script creates two tabs: `Students` and `Submissions`.

The spreadsheet is created in the Google account that runs setup. Keep it private; do not publish the spreadsheet itself.

## 2. Configure the faculty PIN

1. In Apps Script, open **Project Settings**.
2. Under **Script properties**, add:
   - Property: `FACULTY_PIN`
   - Value: a strong, unique faculty PIN (do not use a student-accessible or reused password).
3. Save the property.

The spreadsheet ID is stored automatically by `setupCP25C08()` as `CP25C08_SPREADSHEET_ID`. Do not edit it.

## 3. Deploy the backend

1. Choose **Deploy → New deployment → Web app**.
2. Description: `CP25C08 Phase 3`.
3. Execute as: **Me**.
4. Who has access: **Anyone** (the student website is hosted on GitHub Pages).
5. Deploy and authorise if prompted.
6. Copy the Web app URL ending in `/exec`.

The endpoint accepts student assessment submissions. Faculty record retrieval requires the PIN stored in Script Properties. Do not share the PIN or the spreadsheet's edit access with students.

## 4. Connect the course website

In the GitHub repository, edit these two files and replace the placeholder below with the exact deployed Web app URL:

- `testing-lab.html`: replace `PASTE_YOUR_DEPLOYED_APPS_SCRIPT_WEB_APP_URL_HERE` in `PHASE3_ENDPOINT`.
- `faculty.html`: replace the same placeholder in `ENDPOINT`.

Commit both changes. Wait for GitHub Pages to deploy.

## 5. Test before classroom use

1. Open the Interactive Testing Lab and complete all four prediction quizzes.
2. Enter register number, name and class/section.
3. Calculate performance, then submit to faculty.
4. Confirm a submission ID and score confirmation appear.
5. Open the Faculty Assessment Dashboard, enter the faculty PIN and load records.
6. Confirm the student row and all four activity marks match the student's submission.
7. Test an incorrect PIN and confirm records are not returned.

## Data and assessment behaviour

- Marks are based on the first checked attempt for each activity. A retry is practice only and does not replace the first score.
- Every submission is appended to the Submissions sheet, preserving an assessment history if a student submits again.
- The Students sheet maintains one current identity row per register number.
- Faculty feedback and student reflection are stored with the submitted assessment.
- The faculty dashboard currently provides a consolidated list and class average/performance-band counts. Export, advanced filters, charts and formal CO attainment reporting can be added in a later Phase 3 refinement.
- This is an instructional assessment aid. Faculty should verify the assessment design and review evidence before using marks for formal grading.

## Privacy and security notes

The Apps Script web app must be reachable by students to submit records. Student submission is not a proof of identity; a register number can be entered by the person using the browser. For high-stakes grading, add institutional authentication and a verified student roster before relying on submissions. Keep the Google Spreadsheet private and restrict Apps Script project editing to authorised faculty.
