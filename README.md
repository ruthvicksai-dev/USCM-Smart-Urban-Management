<div align=center>

<img src=assets/banner.svg alt=USCM width=100%>

<br>

![Platform](https://img.shields.io/badge/PLATFORM-ServiceNow-00A3E0?style=for-the-badge&logo=servicenow&logoColor=white&labelColor=0a1121)
![Event](https://img.shields.io/badge/EVENT-HackNow%20India-818cf8?style=for-the-badge&labelColor=0a1121)
![Domain](https://img.shields.io/badge/DOMAIN-Smart%20Governance-34d399?style=for-the-badge&labelColor=0a1121)
![Status](https://img.shields.io/badge/STATUS-In%20Development-f59e0b?style=for-the-badge&labelColor=0a1121)

<br>

**[Overview](#01--overview)** &nbsp;·&nbsp; **[Screens](#02--screens)** &nbsp;·&nbsp; **[Lifecycle](#03--the-lifecycle)** &nbsp;·&nbsp; **[Architecture](#04--architecture)** &nbsp;·&nbsp; **[Run it](#08--run-it-yourself)** &nbsp;·&nbsp; **[Status](#09--status)** &nbsp;·&nbsp; **[Team](#11--team)**

</div>

<br>

<img src=assets/stats.svg alt=Stats width=100%>

<br>

## 01 · Overview

A pothole gets reported on a messaging group. Someone forwards it to the wrong department. Nobody owns it, nobody updates the person who raised it, and three weeks later it is still there.

USCM is our answer to that. It is a ServiceNow application that gives a municipal corporation one place where a complaint is received, classified, routed, assigned, executed, and finally confirmed by the citizen who raised it. Every hop is recorded, timed, and visible to the right people.

> [!NOTE]
> The complaint analyzer (`USCMComplaintAnalyzer`) is deterministic and keyword-based. It is not a trained machine learning model and we do not present it as one. A learned classifier is on the roadmap.

<table>
<tr>
<td width=33% valign=top>

**For citizens**<br>
File a complaint with location and evidence, follow its progress, and accept or reject the fix.

</td>
<td width=33% valign=top>

**For departments**<br>
Complaints arrive already categorised, with an officer and a field worker allocated fairly.

</td>
<td width=33% valign=top>

**For administrators**<br>
SLA breaches, reopened work, and department performance in one view.

</td>
</tr>
</table>

<img src=assets/divider.svg alt=- width=100%>

## 02 · Screens

> [!TIP]
> Drop your captures into `docs/screenshots/` using the filenames below and they will appear here automatically.

<table>
<tr>
<td align=center width=50%><img src=docs/screenshots/citizen-portal.png alt=CitizenPortal><br><sub><b>Citizen Portal</b></sub></td>
<td align=center width=50%><img src=docs/screenshots/complaint-tracking.png alt=Tracking><br><sub><b>Complaint tracking</b></sub></td>
</tr>
<tr>
<td align=center><img src=docs/screenshots/worker-portal.png alt=WorkerPortal><br><sub><b>Field Worker Portal</b></sub></td>
<td align=center><img src=docs/screenshots/work-order.png alt=WorkOrder><br><sub><b>Work Order</b></sub></td>
</tr>
<tr>
<td align=center><img src=docs/screenshots/supervisor-dashboard.png alt=Supervisor><br><sub><b>Supervisor Dashboard</b></sub></td>
<td align=center><img src=docs/screenshots/command-center.png alt=CommandCenter><br><sub><b>Command Center</b></sub></td>
</tr>
</table>

A full lifecycle walkthrough video will be linked here once it is recorded.

<img src=assets/divider.svg alt=- width=100%>

## 03 · The Lifecycle

<img src=assets/lifecycle.svg alt=Lifecycle width=100%>

<br>

Status changes are validated by business rules. A record cannot jump to an arbitrary state.

<details>
<summary><b>Full flow with the branches</b></summary>

<br>

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#0f1b34','primaryTextColor':'#e2e8f0','primaryBorderColor':'#38bdf8','lineColor':'#64748b','secondaryColor':'#0f1b34','tertiaryColor':'#0a1121','edgeLabelBackground':'#0a1121','fontFamily':'Segoe UI, sans-serif'}}}%%
flowchart TD
    A[Citizen reports an issue] --> B[Complaint created]
    B --> C[Automated analysis]
    C --> D{Result}
    D -->|Confident match| E[Department routing]
    D -->|Mismatch or low confidence| F[Manual review]
    D -->|Analysis failed| G[Supervisor review]
    F --> E
    G --> E
    E --> H[Officer assigned]
    H --> I[Field worker assigned]
    I --> J[Work Order created or reused]
    J --> K[Work in progress]
    K --> L[Work Order closed complete]
    L --> M[Awaiting citizen verification]
    M --> N{Citizen decision}
    N -->|Accept| O[Complaint closed]
    N -->|Reject| P[Complaint reopened]
    P --> H
```

</details>

<details>
<summary><b>Complaint states</b></summary>

<br>

| State | Value | Meaning |
| --- | ---: | --- |
| Submitted | 1 | Received from the citizen |
| AI Analysis | 10 | Under automated analysis |
| Manual Review | 11 | Needs a human decision |
| Assigned | 12 | Routed and ready for execution |
| In Progress | 2 | Field work has started |
| Awaiting Citizen Verification | 13 | Work done, citizen must confirm |
| Closed | 3 | Resolution accepted |
| Reopened | 14 | Citizen rejected the resolution |
| Cancelled | 7 | Complaint cancelled |

</details>

<details>
<summary><b>Work Order states</b></summary>

<br>

| State | Value |
| --- | ---: |
| Pending | -5 |
| Open | 1 |
| Work in Progress | 2 |
| Closed Complete | 3 |
| Closed Incomplete | 4 |
| Closed Skipped | 7 |

Only Closed Complete counts as a successful resolution. Incomplete and skipped orders never move the complaint to verification.

</details>

<img src=assets/divider.svg alt=- width=100%>

## 04 · Architecture

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#0f1b34','primaryTextColor':'#e2e8f0','primaryBorderColor':'#38bdf8','lineColor':'#64748b','clusterBkg':'#0a1121','clusterBorder':'#1e2a44','edgeLabelBackground':'#0a1121','fontFamily':'Segoe UI, sans-serif'}}}%%
flowchart TB
    subgraph UX[Experience layer]
        C[Citizen Portal]
        O[Officer Workspace]
        W[Field Worker Portal]
        S[Supervisor Dashboard]
        CC[Command Center]
    end
    subgraph LOGIC[Business logic]
        CM[Complaint management]
        AN[Complaint analyzer]
        RT[Department routing]
        OA[Officer assignment]
        WA[Worker assignment]
        WO[Work Order management]
        CV[Citizen verification]
        SLA[SLA engine]
        NT[Notifications]
    end
    subgraph DATA[ServiceNow data layer]
        USI[Urban Service Issue]
        WOT[Work Order]
        CAT[Service Category]
        AR[Service Area]
        AS[Service Asset]
        AIA[AI Analysis]
        ROT[Rotation tables]
    end
    UX --> LOGIC --> DATA
```

**Design principles**

- Every complaint lives on one central record, the Urban Service Issue, and everything else links back to it
- Officer allocation and worker allocation are separate on purpose, so management and field execution never interfere
- Logic lives in Script Includes and Business Rules so it is reusable and testable in isolation
- Department and category mappings are data, not code, so they change without a release
- Roles and ACLs decide what each kind of user can see and do

<img src=assets/divider.svg alt=- width=100%>

## 05 · Modules

<table>
<tr>
<td width=33% valign=top>

**Citizen Portal**<br>
Submit with category, location, description, and evidence. Track progress, see the department, accept or reject the result.

</td>
<td width=33% valign=top>

**Complaint Analysis**<br>
Suggests a category and severity, attaches a confidence score and summary, and sends mismatches to manual review.

</td>
<td width=33% valign=top>

**Officer Workspace**<br>
Department queue, personal assignments, manual review cases, Work Order tracking, and SLA visibility.

</td>
</tr>
<tr>
<td valign=top>

**Field Worker Portal**<br>
Assigned jobs, start and finish actions with timestamps, notes, evidence upload, and work history.

</td>
<td valign=top>

**Supervisor Dashboard**<br>
Cross-department monitoring, unassigned and reopened complaints, SLA breaches, and escalation.

</td>
<td valign=top>

**Command Center**<br>
City-wide complaints by department and severity, SLA compliance, Work Order stats, and department comparisons.

</td>
</tr>
</table>

### Assignment logic

Two rotations run independently, each with its own state table.

**Department officers** (`USCMDepartmentOfficerAssigner`)

1. Read the complaint's assignment group
2. Collect active members who hold the Department Officer role
3. Sort them consistently
4. Pick the officer at the department's current rotation index
5. Write the officer to the complaint and advance the index

If nobody is eligible, the complaint is flagged with `officer_assignment_pending` so a supervisor sees it.

**Field workers**

Eligible workers are active, belong to the complaint's current assignment group, and hold the USCM Worker role. Department transfers are respected, so a worker is never given a complaint outside their department.

### Work Orders, verification, reopening

Work Orders coordinate the actual job. The system blocks duplicate non-terminal Work Orders for one complaint, records actual start and end times, keeps completion notes, and syncs a successful completion back to the complaint.

| If the citizen... | Then |
| --- | --- |
| **Accepts** | Verification and its timestamp are recorded, the complaint closes and goes inactive, and resolution details are kept |
| **Rejects** | Feedback is recorded, the reopen count rises, the complaint moves to Reopened, the feedback is copied to the Work Order's verification notes, and earlier Work Orders stay as history |

<img src=assets/divider.svg alt=- width=100%>

## 06 · SLAs and Roles

| SLA | Target | Schedule | Starts | Stops |
| --- | --- | --- | --- | --- |
| Response | 4 hours | 8 AM to 5 PM, weekdays | Submitted | Assigned |
| Resolution | 3 days | 8 AM to 5 PM, weekdays | Submitted | Closed |

| Role | What they do |
| --- | --- |
| Citizen | Reports complaints and verifies completed work |
| Department Officer | Manages their department's complaints and assignments |
| USCM Worker | Carries out assigned field work |
| Supervisor | Monitors operations and handles escalations |
| Command Center Administrator | Views city-wide performance |

The USCM Worker role and the Field Worker Portal access role are separate in the current implementation.

## 07 · Data Model and Stack

Application scope: `x_snc_smart_urba_0`

| Table | Purpose |
| --- | --- |
| `urban_service_issue` | Central complaint record |
| `uscm_work_order` | Field execution records |
| `uscm_assignment_rotation` | Worker round-robin state |
| `uscm_department_officer_rotation` | Officer round-robin state |
| Service Category | Category to department mapping |
| Service Area | Wards and municipal areas |
| Service Asset | Infrastructure and assets |
| AI Analysis | Stored analysis output per complaint |

Table names are shortened here. Full names carry the `x_snc_smart_urba_0_` prefix.

**Built with:** ServiceNow scoped app · server-side JavaScript and GlideRecord · Business Rules · Script Includes · Service Portal and UI Builder · SLA engine · Roles and ACLs · Git and GitHub

<img src=assets/divider.svg alt=- width=100%>

## 08 · Run It Yourself

**You need** a ServiceNow developer instance with admin access, and the Update Set XML from `ServiceNow-Update-Sets/`.

<details open>
<summary><b>Install</b></summary>

<br>

1. Open **System Update Sets > Retrieve Update Sets** and choose **Import Update Set from XML**
2. Upload the latest USCM Update Set
3. Open it, click **Preview Update Set**, and resolve any flagged conflicts
4. Click **Commit Update Set**
5. Switch to the **Smart Urban Corporation Management** application scope

</details>

<details>
<summary><b>Prepare test data</b></summary>

<br>

1. Create an assignment group per department, such as Water, Roads, and Electrical
2. Create at least two users per role and add them to the matching groups
3. Grant the roles: Department Officer, USCM Worker, Supervisor, Command Center Administrator
4. Fill the Service Category table so each category maps to a department group
5. Add a few Service Areas and Service Assets

</details>

<details>
<summary><b>Walk the full lifecycle</b></summary>

<br>

1. Log in as a citizen and submit a complaint in a mapped category
2. Confirm it reaches Assigned with an officer and a worker filled in
3. Log in as the worker, start the Work Order, add notes, and close it complete
4. Back as the citizen, accept the result and check the complaint closes
5. Repeat, but reject the result, and watch it reopen with its Work Order history intact

</details>

<details>
<summary><b>Test personas</b></summary>

<br>

| Role | Username | Notes |
| --- | --- | --- |
| Citizen | | |
| Department Officer | | |
| USCM Worker | | |
| Supervisor | | |
| Command Center Administrator | | |

</details>

## 09 · Status

| Area | State |
| --- | --- |
| Data model and tables | ![done](https://img.shields.io/badge/-done-34d399?style=flat-square) |
| Lifecycle and state validation | ![done](https://img.shields.io/badge/-done-34d399?style=flat-square) |
| Department routing | ![done](https://img.shields.io/badge/-done-34d399?style=flat-square) |
| Officer and worker round-robin | ![done](https://img.shields.io/badge/-done-34d399?style=flat-square) |
| Work Order creation, reuse, sync | ![done](https://img.shields.io/badge/-done-34d399?style=flat-square) |
| Citizen accept and reject flows | ![done](https://img.shields.io/badge/-done-34d399?style=flat-square) |
| SLA definitions | ![done](https://img.shields.io/badge/-done-34d399?style=flat-square) |
| Complaint analyzer (rule-based) | ![done](https://img.shields.io/badge/-done-34d399?style=flat-square) |
| Integration testing | ![done](https://img.shields.io/badge/-done-34d399?style=flat-square) |
| Notifications | ![done](https://img.shields.io/badge/-done-34d399?style=flat-square) |
| Dashboards and Command Center | ![done](https://img.shields.io/badge/-done-34d399?style=flat-square) |
| Final regression and release validation | ![done](https://img.shields.io/badge/-done-34d399?style=flat-square) |
| Update Set export and repo backup | ![done](https://img.shields.io/badge/-done-34d399?style=flat-square) |

Integration scenarios P2 to P5 have passed, covering citizen acceptance, rejection, Work Order feedback sync, and lifecycle updates. The remaining regression pass is part of final validation.

<details>
<summary><b>What the tests cover</b></summary>

<br>

Complaint submission and defaults, classification and manual review, department routing, both rotations, state transition validation, Work Order creation, reuse, and transitions, actual start and end timestamps, citizen acceptance and rejection, resolution sync, SLA completion and cancellation, and role-based access with portal navigation.

</details>

## 10 · Roadmap

These are ideas, not shipped features.

- [ ] A machine learning classifier to replace the keyword rules
- [ ] Map-based complaint visualisation
- [ ] GPS tracking for field workers
- [ ] Automated escalation and smarter prioritisation
- [ ] Department workload forecasting
- [ ] Citizen updates over SMS and messaging apps
- [ ] A mobile-first field worker experience

<img src=assets/divider.svg alt=- width=100%>

## 11 · Team

Built by team **RAGNAROK** for HackNow India.

| Name | GitHub | Focus |
| --- | --- | --- |
| T.RUTHVIK REDDY | ruthvikr1-108 | Data model, tables, fields |
| MD.ADIL SHARIFF | mdadilshariff | Business rules, assignment, Work Orders, SLAs |
| G. LEELA PAVAN KUMAR | pavankumar1321 | Citizen and Field Worker portals, UX |
| CH. AVIGNESH REDDY | Avignesh01-dotcom | Complaint analysis and classification |
| S.RUTHVICK SAI | ruthvicksai-dev | IoT, Notifications, Security and integrations |

## 12 · Repository and Contributing

```text
USCM-Smart-Urban-Management/
├── assets/                    banner and README graphics
├── docs/screenshots/          captures used above
├── ServiceNow-Update-Sets/
├── Application-Files/
├── Business-Rules/
├── Client-Scripts/
├── Script-Includes/
├── Master-Data/
├── Portals-and-UI/
├── Architecture/
├── Project-Documentation/
└── README.md
```

This is the planned layout. Folders fill up as artifacts are exported.

**Working on it**

1. Build and test the change in the scoped app on the dev instance
2. Re-run the full lifecycle above to make sure nothing regressed
3. Document any new table, field, role, or configuration
4. Export the relevant Update Set
5. Commit the export and code with a message that says what changed and why

<br>

<div align=center>

<img src=assets/divider.svg alt=- width=100%>

<sub>USCM is an academic innovation project made for HackNow India (TCS), September 2026 to January 2027. It is not an officially deployed municipal service, and features are described according to their real status above.</sub>

<br>

**Smart cities start with better service delivery.**

</div>
