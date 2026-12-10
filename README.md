# Chatree Kengpipat · SAP FI-Tax consultant portfolio

The source of my portfolio site: hand-written static pages, served by GitHub Pages.

**Live site: [chatreekengpipat.github.io](https://chatreekengpipat.github.io)**

---

## Who

I am Chatree "Cee" Kengpipat, based in Bangkok.

- **Now.** SAP FI-Tax Consultant at Accenture (Thailand) since July 2026, in the finance and
  tax workstream of an energy-sector ECC to SAP S/4HANA migration programme. The work is
  test design and execution, document verification, defect analysis, test scripts and
  key-user training.
- **Before.** About three years (2023 to 2026) as the sole ERP consultant at Learn Balance
  Group (Newton Sixth Form) on XeerSoft Cloud ERP: four end-to-end projects.
- **Education.** B.Eng Mechanical Engineering, Chulalongkorn University, Second Class Honours.

---

## What the site contains

46 pages in the repository root, plus a 27-page lab in `fi-tax-lab/`. The
[SAP Knowledge Hub](https://chatreekengpipat.github.io/knowledge-hub.html) maps the SAP pages
in reading order.

| Group | Pages | What it is |
|-------|-------|------------|
| Home and résumé | [`index`](https://chatreekengpipat.github.io/), [`cv`](https://chatreekengpipat.github.io/cv.html) | The entry page and a printable résumé. |
| SAP FI-Tax, the current role | [`sap-tax-machine`](https://chatreekengpipat.github.io/sap-tax-machine.html), [`oman-vat-report-case-study`](https://chatreekengpipat.github.io/oman-vat-report-case-study.html), [`fi-tax-consultant-scope`](https://chatreekengpipat.github.io/fi-tax-consultant-scope.html) | The story of the current role, following one tax line from setup to filing; one custom report taken apart in unit test; the scope of the seat. |
| SAP Expert Track | [`sap-expert-track`](https://chatreekengpipat.github.io/sap-expert-track.html) and ten `lesson-*` pages | An index and ten lessons on standard SAP finance and tax: invoices, payments, tables, tax codes, the VAT engine, document checks, currencies and segments. |
| SAP simulators | [`fi-document-simulator`](https://chatreekengpipat.github.io/fi-document-simulator.html), [`finance-functional-module`](https://chatreekengpipat.github.io/finance-functional-module.html), [`fico-config-simulator`](https://chatreekengpipat.github.io/fico-config-simulator.html) | Post a document and read the tables behind it; build a tax code and run a close; derive a posting from configuration. |
| FI-Tax Knowledge Lab | [`fi-tax-lab/`](https://chatreekengpipat.github.io/fi-tax-lab/index.html), 27 pages | An anonymized notebook of the whole tax workstream. Prose in Thai, SAP terms in English. |
| SAP design exercises | [`sap-design`](https://chatreekengpipat.github.io/sap-design.html), `functional-specification`, `business-process-map`, `data-migration-cutover`, `integration-architecture` | The four delivered ERP systems re-scoped as proposed SAP designs, with a worked functional specification, process list, cutover plan and integration map. |
| Reference | [`knowledge-hub`](https://chatreekengpipat.github.io/knowledge-hub.html), `glossary`, `knowledge-data`, `ricefw-register`, [`metrics`](https://chatreekengpipat.github.io/metrics.html), `quiz`, [`colophon`](https://chatreekengpipat.github.io/colophon.html) | The map of the SAP pages, a glossary and its dataset, a register of proposed custom objects, the page every number reconciles to, a self-test, and how the site is built. |
| Business architecture | `business-architecture`, `capability-map`, `value-streams`, `information-map`, `organization-map`, `traceability`, `operating-model`, `ba-glossary` | Methodology reference pages with illustrative models. |
| Cloud ERP projects | [`project1`](https://chatreekengpipat.github.io/project1.html) to [`project4`](https://chatreekengpipat.github.io/project4.html) | The four XeerSoft Cloud ERP projects: procurement and inventory, pricing and receivables, a CRM loyalty system taken through UAT to go-live, and STEM billing and profitability. |
| Engineering projects | [`project5`](https://chatreekengpipat.github.io/project5.html), [`muvmi`](https://chatreekengpipat.github.io/muvmi.html), [`senior-project`](https://chatreekengpipat.github.io/senior-project.html) | An assist device at Mitsubishi Motors Thailand, regenerative braking and ergonomics with MUVMI, and a LiDAR autonomous-driving senior project. |

---

## Evidence labels

A page that makes a claim about work says what kind of claim it is. The label sits in a
strip under the page hero.

| Label | Used on | Meaning |
|-------|---------|---------|
| Delivered · Production ERP | the four XeerSoft project pages | Implemented in a live operating environment; people and records are anonymized. |
| Current role · Public-safe summary | the story page, the scope page | A bounded account of current SAP responsibilities; client-confidential design and data are left out. |
| Tested · Anonymized case | the Oman VAT report case | Grounded in hands-on testing; identifying project data is removed. |
| Illustrative · Standard SAP model | the lessons and the simulators | A teaching model with sample data. Exact behaviour depends on release and configuration. |
| Proposed SAP design | the design exercises, the RICEFW register | A portfolio exercise that shows functional reasoning; not a production SAP build. |
| Methodology · Illustrative | the business-architecture pages | A reference model based on standard practice and stated assumptions. |
| Audited · Delivery evidence | the metrics page | Figures reconcile to the documented project sources and period. |
| Delivered · Engineering project | the three engineering pages | A completed engineering project with results and role boundaries stated on the page. |

---

## Confidentiality

- No client or programme names, no client data and no screenshots of client systems.
- Every SAP screen on the site is recreated in HTML with sample data.
- Custom objects appear under neutral codes such as `TAX-RPT-1`. Real object names, document
  numbers, accounts and company codes are not published.
- The current-role numbers are counts of my own work items. Each one is defined on the
  metrics page.
- The XeerSoft project pages anonymize people and records, and reconstructed exhibits are
  labelled as reconstructions.

---

## How it is built

- **Static HTML, CSS and vanilla JavaScript.** No framework, no bundler, no build step: the
  files in this repository are the files that are served.
- **GitHub Pages** for hosting. The repository is served as it is.
- **Design system** in [`DESIGN.md`](DESIGN.md): colour tokens for a light and a dark theme,
  typography and component rules.
- **Fonts:** Inter for prose and headings, JetBrains Mono for labels and readouts. The lab
  adds IBM Plex Sans Thai; four dense SAP workbench pages use Space Grotesk and IBM Plex.
- **Shared files:** `styles.css` (tokens and components), `theme.js` (light and dark),
  `animation.js` (reveals and counters), `fx-cosmos.js` (the home page's WebGL sky, meteors and
  spacecraft; every other page stands on flat white or black),
  `search.js` (command palette, Ctrl/Cmd-K) and `experience.js` (evidence strip, focus mode,
  bookmarks).
- **SAP kit:** `sapkit.js` and `sapkit.css` draw the recreated SAP screens from data, with
  numbered callouts, step players and self-check quizzes.
- **3D figures:** `sap3d.js` is a small WebGL engine written for this site, with no
  third-party 3D library. The figures are in `sap3d-figures.js`.
- **Accessibility:** contrast is designed to hold in both themes, every control is reachable
  by keyboard, and motion respects `prefers-reduced-motion`.

To view it locally, serve the folder with any static server, for example
`python3 -m http.server`, and open the address it prints.

---

## Repository layout

```
.
├── index.html, cv.html        Home and résumé
├── sap-tax-machine.html       The story of the current role
├── sap-expert-track.html      Index of the ten lessons
├── lesson-*.html              The ten lessons
├── fi-*.html, finance-*.html, fico-*.html, oman-*.html
│                              FI-Tax scope, simulators and the case study
├── fi-tax-lab/                The 27-page lab, with its own shell and data
├── sap-design.html, functional-specification.html, business-process-map.html,
│   data-migration-cutover.html, integration-architecture.html
│                              SAP design exercises
├── knowledge-hub.html, glossary.html, knowledge-data.html, ricefw-register.html,
│   metrics.html, quiz.html, colophon.html
│                              Reference
├── business-architecture.html and seven related pages
├── project1.html … project5.html, muvmi.html, senior-project.html
├── styles.css, theme.js, animation.js, fx-cosmos.js, search.js, experience.js
│                              Shared files
├── sapkit.js, sapkit.css, sap3d.js, sap3d-figures.js, sap-tax-machine.js
│                              SAP screen kit and 3D figures
├── taxflow.js, playground.js  Home page tools
├── data/knowledge.js          The glossary dataset
├── DESIGN.md                  Design system
├── sitemap.xml, robots.txt, manifest.webmanifest
└── photos/, media/, dashboards/, workplace/ and the project photo folders
```

---

## Contact

- **Live portfolio:** https://chatreekengpipat.github.io
- **Email:** _chatree.kengpipat@gmail.com_
- **LinkedIn:** _https://www.linkedin.com/in/chatree-kengpipat-3929771a0/_

---

<sub>© Chatree Kengpipat. Source available for reference; please ask before reusing the design or content.</sub>
