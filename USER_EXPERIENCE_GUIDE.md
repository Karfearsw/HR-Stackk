# HRstackk User Experience Guide & Development Blueprint

This comprehensive guide serves as both a training manual for new users (Real Estate Agents & Admins) and a functional specification for the ongoing development of the HRstackk platform.

---

## 1. Research Phase

### Market Analysis & Competitor Landscape
*   **Context:** Real Estate brokerages operate with a unique workforce model primarily composed of independent contractors (1099 agents) rather than traditional employees.
*   **Competitor Analysis:**
    *   **Generic HRIS (e.g., BambooHR, Gusto):** Often too focused on W-2 payroll, benefits, and time-off requests, which are less relevant for commission-based agents.
    *   **Real Estate Specific (e.g., Dotloop, BrokerMint):** Highly feature-rich but can be complex and expensive for boutique brokerages.
*   **Key Differentiators for HRstackk:**
    *   **Simplicity:** A streamlined "Onboarding-First" design ensures agents get compliant quickly.
    *   **Transparency:** Real-time visibility into deal status and commission calculations.
    *   **Integrated Resources:** Training materials are embedded directly alongside workflows, not buried in a separate wiki.

### User Workflows
*   **Agent Workflow:** Sign Up -> Complete Onboarding Checklist -> Log First Deal -> Receive Commission.
*   **Admin Workflow:** Monitor Onboarding Progress -> Review Deal Submissions -> Approve/Mark Paid -> Manage Resource Library.

---

## 2. Start Process

### Account Setup & Configuration
1.  **Initial Access:**
    *   Users navigate to the login page.
    *   **Feature:** "Create user if missing" allows for seamless self-registration during the MVP phase (to be replaced by Invite-only in future iterations).
    *   **Credentials:** Users set their email and password upon first login.
2.  **Initial System Configuration (Admin):**
    *   Admins define the "Onboarding Tasks" (e.g., Upload License, Sign Independent Contractor Agreement).
    *   Admins populate the "Resources" library with brokerage policies.

### Software Familiarization Tour
Upon logging in, users are presented with a clean, three-tab navigation interface:
1.  **Onboarding (Home):** The landing page for all new users. Displays a progress bar and a list of required tasks.
2.  **Deals:** The revenue center. Agents log sales here; Admins track revenue here.
3.  **Resources:** The knowledge base. Access to training videos, scripts, and legal documents.

---

## 3. User Process Flow

### Phase A: The Onboarding Journey
*   **Objective:** Reach 100% compliance.
*   **Step 1:** User logs in and sees the **Onboarding Progress Bar** (e.g., "0% Complete").
*   **Step 2:** User interacts with the task list:
    *   **Checkbox Tasks:** Simple acknowledgments (e.g., "Read Employee Handbook").
    *   **Form Tasks:** Structured data collection (e.g., "Emergency Contact Info"). Clicking "Fill Form" opens a modal.
*   **Step 3:** As tasks are completed, the progress bar updates in real-time.
*   **Success Metric:** User achieves 100% completion; Admin sees "Complete" status in their dashboard.

### Phase B: Deal Management
*   **Objective:** Log sales and track commissions.
*   **Step 1:** User navigates to the **Deals** tab.
*   **Step 2:** User completes the "Deal Tracker" form:
    *   *Property Address*
    *   *Sale Price*
    *   *Commission Rate (%)*
    *   *Deal Date*
*   **Step 3:** System automatically calculates the estimated **Commission Amount**.
*   **Step 4:** User clicks "Save". The deal appears in the "Recent Deals" list with status `PENDING`.

### Phase C: Admin Oversight (Internal)
*   **Step 1:** Admin navigates to the **Admin Dashboard**.
*   **Step 2:** Admin reviews "Onboarding Overview" to identify agents who are lagging behind.
*   **Step 3:** Admin reviews "Reps & Deals". They can:
    *   View total commission liability.
    *   Change deal status from `PENDING` to `APPROVED` or `PAID`.

---

## 4. Software-Specific Features

### Customer-Facing Features
*   **Interactive Onboarding Checklist:**
    *   Supports multiple task types (Checkboxes, Forms, and planned File Uploads).
    *   Visual progress indicators gamify the experience.
*   **Commission Calculator:**
    *   Instant feedback on potential earnings helps motivate agents.
*   **Resource Hub:**
    *   Categorized list (Training, Regulation, Scripts) with external links or inline content.

### Internal Tools (Admin)
*   **Sales Tracking & Reporting:**
    *   Aggregate view of all deals across the brokerage.
    *   Breakdown of "Paid" vs. "Pending" commissions.
*   **Customization Options:**
    *   Admins can add/remove Resources dynamically.
    *   Admins can view and export Deal data (CSV export feature).

### Future Roadmap Features (AI & Dev Blueprint)
*   **Staff Time Logging:** New module for W-2 staff to log hours.
*   **Split Commissions:** Enhanced deal form to allow multiple agents (e.g., 50/50 split) on a single transaction.
*   **Document Uploads:** Secure file storage for Real Estate Licenses and Contracts.
*   **CRM Integration:** Future hooks to sync "Deals" with external CRMs like Salesforce or HubSpot.

---

## 5. Technical Implementation

### System Requirements
*   **Frontend:** React 19 (Vite) with Tailwind CSS for responsive design.
*   **Backend:** Node.js (Express) API.
*   **Database:** SQLite (Dev) / Postgres (Prod) managed via Prisma ORM.
*   **Browser:** Optimized for modern browsers (Chrome, Edge, Safari).

### Security & Compliance
*   **Authentication:** 
    *   *Current:* Simple email match.
    *   *Required Upgrade:* Implementation of **Bcrypt** for password hashing and **JWT** for session management to protect sensitive agent data.
*   **Data Security:**
    *   Personal Identification Information (PII) collected in forms must be encrypted at rest.
    *   File uploads (upcoming) must be sanitized and stored securely.

### API Integration Capabilities
*   **RESTful Architecture:**
    *   `GET /api/onboarding/:userId`: Retrives user status.
    *   `POST /api/deals`: Submits new transactions.
    *   `GET /api/admin/deals-overview`: Aggregates brokerage performance.

---

## 6. Support Structure

### Support Channels
*   **Tier 1 (Self-Help):** The **Resources** tab serves as the first line of defense, housing "How-To" guides and FAQs.
*   **Tier 2 (Admin Support):** Direct escalation to the Brokerage Admin via email (contact info embedded in the footer/profile).

### Escalation & Resolution
*   **Technical Issues:** Reported to the development team (e.g., login failures, sync errors).
*   **Process Issues:** Handled by Brokerage Admin (e.g., "Why is my commission not paid yet?").
*   **Response Targets:**
    *   Critical (System Down): < 4 hours.
    *   Non-Critical (Feature Request): 48 hours.

### Knowledge Base
*   Maintained dynamically by the Admin in the "Resources" section.
*   Includes "Success Metrics" for agents:
    *   *Time to First Deal*
    *   *Onboarding Completion Rate*
