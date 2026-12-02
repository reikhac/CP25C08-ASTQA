# CP25C08 – Advanced Software Testing and Quality Assurance

A single-file, responsive GitHub Pages course website for **CP25C08**, M.E. Computer Science and Engineering (Anna University Regulations 2025).

## Website

After GitHub Pages is enabled for the `main` branch and `/(root)`, the site is available at:

https://reikhac.github.io/CP25C08-ASTQA/

## Included

- Course overview and objectives
- Four course outcomes, with Bloom levels derived from their action verbs
- Textbooks and syllabus-listed e-resource providers
- 45-lecture schedule across six units
- Mandated unit activities and assessment components
- Anna University M.E. CSE POs and PSOs
- Proposed course-level performance indicators, CO links and mapping gaps/remedies
- Responsive layout, keyboard focus styles, reduced-motion support and light/dark theme toggle
- No external JavaScript or CSS libraries

## Lecture allocation

| Unit | Lectures |
|---|---:|
| I – Foundations and Test Lifecycle | 6 |
| II – Types of Testing and Risk-Based Approaches | 5 |
| III – Advanced Test Design Techniques | 9 |
| IV – Test Automation and Continuous Testing | 9 |
| V – Software Quality Assurance Frameworks and Metrics | 8 |
| VI – Test Process Improvement and Research Trends | 8 |
| **Total** | **45** |

No unit exceeds 10 lectures. The allocation is a proposed teaching plan based on topic breadth and complexity; it is not a unit-wise hour distribution stated by the syllabus.

## Assessment

The syllabus specifies Continuous Assessment 40% and End Semester Theory Examination 60%. The five CA activity components are Assignments (30), Quiz (10), Virtual Demo (25), Flipped Classroom (10), and Review of GATE and IES Questions (25). These add to 100 activity marks. The website does not assume an additional conversion formula.

The unit activities are prescribed in the syllabus. Their suggested links to assessment components are instructional suggestions, not a new approved mark allocation.

## Source and academic integrity notes

Content was transcribed from the uploaded **CP25C08 ASTQA Syllabus.doc** and **M.E. CSE-PO & PSO.pdf**. Official CO, PO and PSO statements are retained. Bloom levels are interpretive classifications of the CO action verbs. The PIs, their evidence links and the remedies for gaps are proposed OBE aids, not official university wording.

The syllabus names MIT OpenCourseWare and NPTEL but does not provide course-specific URLs. The website therefore links to their official portals rather than guessing at individual course URLs. The contact card contains editable placeholders; replace them with the authorised faculty details before public use.

## Update contact details

In `index.html`, edit the `CONTACT` object near the end of the file:

```js
var CONTACT = {
  name: "Er. C. Reikha, Associate Professor",
  email: "reikhac@gmail.com",
  department: "Department of Computer Science and Engineering",
 };
```

## Enable GitHub Pages

1. Open the repository **Settings**.
2. Select **Pages** in the left menu.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch `main` and folder `/(root)`, then Save.
5. Wait for the Pages deployment and open the URL shown in the Pages settings.

The site is a static `index.html`; no build step is required.
