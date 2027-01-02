# Local enrollment lab

## Staging backend

Set PORTAL_API_URL in .env.local to https://enrollments-2027-backend.onrender.com and supply the Firebase web configuration. Run `npm run qa:backend` to open [the staging-backed app](http://localhost:3211/). Use a staging test account. Changes reach the shared backend. Run `npm run qa:staging` to verify that the proxy config matches staging. The Local QA panel opens this app in a separate tab.

To enable the HackerRank username field, add an untimed subjective question with the text **What is your HackerRank username?** to Round 2 for subdomain `CC` in the active cycle's admin question catalog. Staff can find the username in the applicant's Round 2 responses. Use the same question entry throughout the round so saved answers remain editable.

## Local scenarios

Open [the test site](http://127.0.0.1:3210/enroll) on the computer running the project. Select **Local QA** in the lower left. You start as a registered sample student with enrollment open. Use made-up details only.

| To test | Steps |
| --- | --- |
| Sign-in and validation | Choose **Returning**, **First visit**, or **Not listed**. Use the needle on the login page or the mobile sign-in button. The first-visit form accepts a dummy username and a valid-format dummy mobile number. |
| Enrollment | Choose **Open**, pick a disc and subdomain, and add it. Try another domain, the two-domain limit and withdrawal. **Closed** and **Preview** keep the sample selections. |
| Failed write | Check **Fail the next portal save**, close the panel and add a subdomain. Use **Retry loading enrollment** and check the selections before saving again. |
| Round 1 | Choose **Round 1** and start. The lab uses a five-minute attempt. For expiry, reset first and enable the five-second timer before starting. |
| Timed writing | Reset, enable **Practice without camera or fullscreen** and **Timed writing practice**, then choose **Round 1**. Start, type and wait 15 seconds without submitting. Expect 1 of 1 answers confirmed. |
| Round 2 | Choose **Round 2** to see only enrolled domains. Choose **All tracks** to seed all eight tracks. Open Tech or Design, submit a sample GitHub or Figma URL, edit and reload. Use **Reset test data** before testing normal enrollment limits. |
| Round 1 not cleared | Choose **Round 1 not cleared**. Only the App application qualified. CC shows the locked card because its result is not out yet. Every other application shows the thank-you message. None of them show the task, brief, booking details or score. |
| CC HackerRank username | Choose **All tracks**, open Tech, then select **Tech / CC**. Save a sample username, change it and reload. The saved username should still appear on the same application. |
| Management GD | Open [PnM GD](http://127.0.0.1:3210/round-2/management?qa=pnm) or [Events GD](http://127.0.0.1:3210/round-2/management?qa=events). The student is simulated, but the booking button opens live Calendly. |
| Results | Choose **Pending**, **Passed** or **Failed** and press **Check result**. Scores are examples independent of the answers. |
| Quiz recovery | Only Round 1 requires a camera and checks fullscreen where supported. Start the camera, start the round, exit fullscreen and resume twice. The third exit ends the attempt. For unrestricted testing, select **Practice without camera or fullscreen** before opening a round. Reset returns to checked mode. |
| Start again | **Reset test data** clears only the lab student and lab attempts in this tab. |

Round shortcuts use the first application or create a Web application when the list is empty. Use **Back to enrollment** to choose a different application. Starting an attempt locks withdrawal. Reset for a fresh attempt.

## Start and verify

From the project root, run `npm ci` on a fresh checkout. Run `npm run qa` and keep that terminal open. After source changes, stop the server with Ctrl+C and restart to generate a fresh snapshot. On Windows, double-click **Start QA.cmd** to launch the lab.

Run `npm run qa:check` in a second terminal with Google Chrome installed. It uses a simulated camera, opens isolated headless sessions and leaves your manual test tab alone. The music playback check requires access to the preview host. Run `node --test tests/portal.test.mjs` to check the production relay separately with mocked requests.

## Scope

The launcher copies the app into an ignored folder under `build/`, omits API routes and environment files, and replaces the authentication and portal clients only in the generated copy. The server binds to loopback. No Firebase sign-in, real applications, admin credentials or real results are needed. Media and links can still reach external services. Never deploy the generated copy.

The lab exercises the frontend. Real Google account verification, backend permissions, scoring, concurrent writes, and admin publication still require integration testing against a staging service.
