# CP25C08 Phase 3 and Class Agent setup

The Class Agent extends the existing CP25C08 Google Spreadsheet and Apps Script deployment. It does **not** replace the Interactive Testing Lab or the existing Student Assessment dashboard.

## 1. Preserve and extend the existing spreadsheet

1. Open the existing standalone Apps Script project already connected to CP25C08.
2. Replace its `Code.gs` with the latest `phase3/Code.gs` from this repository.
3. Save the project.
4. Run `setupCP25C08()` and authorise any newly requested permissions.

**Important:** The updated setup function first checks the existing `CP25C08_SPREADSHEET_ID` Script Property. If it exists, it opens that spreadsheet and adds only missing tabs; it does not create a new spreadsheet or clear existing records. Existing `Students` and `Submissions` rows are preserved.

The function adds:
- `Assignments` – faculty-published assignments and due dates.
- `Assignment Submissions` – student file submissions, receipt codes, and released results.
- A private Google Drive folder named `CP25C08 Class Agent Submissions` for uploaded files.

If the existing spreadsheet ID property is missing, stop and restore the correct ID before running setup; otherwise a new spreadsheet would be created.

## 2. Configure Script Properties

Keep these values in **Apps Script → Project Settings → Script properties**. Never put them in GitHub source code.

| Property | Purpose |
|---|---|
| `CP25C08_SPREADSHEET_ID` | Existing CP25C08 spreadsheet ID; setup preserves it |
| `FACULTY_PIN` | Strong, unique PIN used by the faculty workspace and assessment dashboard |
| `CP25C08_ASSIGNMENT_FOLDER_ID` | Created automatically by setup; do not edit |
| `GEMINI_API_KEY` | Optional; required only for AI doubt clarification |

To enable AI doubt clarification, create an API key through Google AI Studio and add it as `GEMINI_API_KEY`. If it is absent, the Class Agent displays a configuration message rather than pretending to answer.

## 3. Redeploy the existing Apps Script web app

1. In Apps Script, choose **Deploy → Manage deployments**.
2. Select the existing CP25C08 web-app deployment and choose **Edit**.
3. For Version, select **New version**, then deploy.
4. Keep **Execute as: Me** and the existing student-access setting (**Anyone**) so students can submit.
5. The existing `/exec` URL normally remains the same when updating the deployment. If Apps Script gives you a different URL, update the endpoint in the website files.

The endpoint is used by:
- `testing-lab.html` – existing assessment submission.
- `faculty.html` – existing assessment records dashboard.
- `class-agent.html` – new Class Agent workspaces.

Replace `PASTE_YOUR_DEPLOYED_APPS_SCRIPT_WEB_APP_URL_HERE` in `class-agent.html` with the same deployed URL already configured in the other pages. Do not publish the faculty PIN or Gemini API key.

## 4. Class Agent features

### Faculty workspace
- Shared Faculty PIN access.
- Create and publish assignments with unit, instructions, due date, maximum marks and optional rubric.
- View uploaded student files.
- Enter marks and feedback.
- Explicitly approve and release results.

### Student workspace
- View published assignments and due dates.
- Submit one file (PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX or ZIP; maximum 5 MB).
- Receive a private receipt code after successful submission.
- Check released marks and feedback using register number and receipt code.
- Ask course-related questions through AI doubt clarification when the Gemini API key is configured.

The assignment upload accepts files only; it does not accept typed assignment answers or external Drive links.

## 5. Test before classroom use

1. Run `setupCP25C08()` and confirm the original assessment records remain in the existing spreadsheet.
2. Redeploy the Apps Script web app as a new version.
3. Add the same deployed `/exec` URL to `class-agent.html`.
4. Open the Class Agent page and verify faculty PIN access.
5. Publish a test assignment with a future due date.
6. Open a separate browser/incognito session, refresh published assignments and submit a small test file.
7. Save the receipt code; confirm the submission appears in the faculty workspace.
8. Open the file from the faculty view, enter marks and feedback, and select **Approve & release**.
9. Check the released result using the student's register number and receipt code.
10. Confirm the original Interactive Testing Lab assessment submission and `faculty.html` dashboard still work.
11. If AI doubt clarification is enabled, test a course-related question.

## 6. Data protection and limitations

- The existing assessment workflow and its spreadsheet tabs are retained. Class Agent data is stored in additional tabs in the same private spreadsheet.
- Uploaded files are stored in a private Drive folder owned by the Apps Script account. Faculty must be signed into the owning Google account (or otherwise have Drive access) to open them.
- A register number is not verified identity. Receipt codes protect result lookup but do not replace institutional authentication.
- The Class Agent's AI doubt feature sends the student's question to Google's Gemini API. Do not ask students to enter personal or confidential information.
- AI doubt responses are learning support, not authoritative assessment decisions. Faculty should verify academic content.
- The initial assignment evaluation workflow is faculty-led and manual. It does not claim to automatically read or grade uploaded documents.
- This is an instructional workflow. Before using it for high-stakes grading, add institutional authentication, a verified student roster, appropriate audit controls and a server-side assessment policy.
- Test the Apps Script web app's execution limits and file-upload behaviour with representative files before accepting a full class's submissions.
