I will implement the **Document Upload** capability to complete the Onboarding workflow, as this is a critical missing piece from your requirements.

### 1. Backend: Enable File Uploads
- Install `multer` to handle file uploads in the Express server.
- Create a secure `server/uploads` directory to store files locally (MVP approach).
- Add a new API endpoint `POST /api/onboarding/:userId/tasks/:taskId/upload` that:
  - Accepts a file upload.
  - Saves the file.
  - Creates a `Document` record in the database.
  - Automatically marks the associated Onboarding Task as **Completed**.

### 2. Database & Seed Data
- Update `server/prisma/seed.js` to set the **"Upload Real Estate License"** task type to `UPLOAD`.
- Re-run seeds to update the task configuration.

### 3. Frontend: Upload Component
- Update the `Onboarding` component in `client/src/App.jsx`.
- When a task is of type `UPLOAD`, render a **"Choose File"** input and an **"Upload"** button instead of a checkbox.
- Display a "View Document" link for completed upload tasks.

### 4. Verification
- I will sign in as an Agent.
- Go to Onboarding.
- Verify "Upload Real Estate License" shows an upload option.
- Upload a dummy file and verify the task completes and the progress bar updates.

*Note: The "Rules & Regulations" you asked for (Code of Conduct, Commission Policy, etc.) are already seeded in the Resource Hub. You can view them in the "Resources" tab.*
