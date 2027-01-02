import { chromium } from "playwright";
import assert from "node:assert/strict";

const b = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--use-fake-device-for-media-stream"],
});
try {
  for (const suite of ["routes", "links", "login", "rounds", "management-gd", "tech-cc", "design-video", "round2-locked"]) {
    console.log("Checking", suite);
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const url = "http://127.0.0.1:3210";
    p.setDefaultTimeout(25000);
    const errors = [];
    p.on("pageerror", (e) => {
      console.log("ERROR", e.message.slice(0, 220));
      errors.push(e.message);
    });
    p.on("request", (r) => {
      if (/\/api\/portal|identitytoolkit|securetoken/.test(r.url())) errors.push(r.url());
    });
    const go = async (path) => {
      await p.goto(url + path, { waitUntil: "domcontentloaded", timeout: 45000 });
      await p.getByText("Local QA", { exact: true }).waitFor();
    };
    const btn = (name) => p.getByRole("button", { name, exact: typeof name === "string" }).first();
    const click = async (name) => btn(name).click();
    const scenario = async (name) => {
      await click("Local QA");
      await Promise.all([p.waitForEvent("domcontentloaded", { timeout: 45000 }), click(name)]);
      await see("Local QA");
    };
    const see = async (t) =>
      p
        .getByText(t, { exact: typeof t === "string" })
        .first()
        .waitFor();
    // On machines without WebGL the events page serves its accessible archive.
    const tapeButton = (title) => p.getByRole("button", {
      name: new RegExp("^(Play the " + title + " documentary|Open " + title + ",)", "i"),
    }).and(p.locator(":enabled")).first();
    if (suite === "management-gd") {
      await go("/");
      for (const [mode, href] of [
        ["PnM GD", "https://calendly.com/aniketbhayana/ieee-cs-pnm-r2-clone"],
        ["Events GD", "https://calendly.com/kapoorsoumil/ieee-cs-enrollments-round-2"],
      ]) {
        await scenario(mode);
        await p.getByRole("heading", { name: "Group Discussion Round", exact: true }).waitFor();
        const booking = p.getByRole("link", { name: `BOOK ${mode.toUpperCase()} ON CALENDLY`, exact: true });
        await booking.waitFor();
        assert.equal(await booking.getAttribute("href"), href);
        assert.equal(await p.getByText("for both PnM and Events applicants", { exact: true }).count(), 0);
      }
    } else if (suite === "round2-locked") {
      await go("/");
      await scenario("Round 1 not cleared");
      const brief = p.getByRole("region", { name: /Round 2 task$/ });
      const locked = p.getByRole("heading", { name: "Clear Round 1 To Unlock", exact: true });
      const thanks = p.getByRole("heading", { name: "Thank you for giving it your best", exact: true });
      const notSelected = async (label) => {
        await thanks.waitFor();
        await see("We received far more applications than we could take forward, and sadly we couldn’t move your " +
          label + " application to Round 2 this time.");
        await see("Your App application is still in Round 2. Good luck!");
        assert.equal(await locked.count(), 0);
        assert.equal(await brief.count(), 0);
        assert.equal(await p.getByText(/Calendly|disqualified|score/i).count(), 0);
      };
      await go("/round-2/design");
      await notSelected("UI/UX");
      await go("/round-2/management");
      await notSelected("PnM");
      // Tech opens on the one application that cleared Round 1.
      await go("/round-2/tech");
      await brief.waitFor();
      assert.equal(await locked.count() + await thanks.count(), 0);
      for (const [track, label] of [["WEB", "Web"], ["AIML", "AI/ML"]]) {
        await p.getByRole("button", { name: "TECH / " + track, exact: true }).click();
        await notSelected(label);
      }
      // No published result yet, so this must not read as a rejection.
      await p.getByRole("button", { name: "TECH / CC", exact: true }).click();
      await locked.waitFor();
      assert.equal(await thanks.count() + await brief.count(), 0);
      assert.equal(await p.getByRole("link", { name: /HACKERRANK/ }).count(), 0);
      const webId = await p.evaluate(() =>
        JSON.parse(sessionStorage.getItem("lab.apps")).find(app => app.subdomain_code === "WEB").id,
      );
      await go("/round-2/tech?applicationId=" + webId);
      await notSelected("Web");
      await p.getByRole("link", { name: "BACK TO MY ROUNDS", exact: true }).click();
      await see("Round 1 · not selected");
      await go("/rounds?application=" + webId);
      await see("Not selected for Round 2 this time.");
      assert.equal(await p.getByText(/disqualified|score/i).count(), 0);
      await go("/round-2/tech");
      await click("OPEN DRIVE & VIEW TASK");
      await see("Your assigned task");
    } else if (suite === "design-video") {
      await go("/");
      await scenario("All tracks");
      await p.locator('main a[href="/round-2/design"]').first().waitFor();
      const videoId = await p.evaluate(() =>
        JSON.parse(sessionStorage.getItem("lab.apps")).find(app => app.subdomain_code === "VID").id,
      );
      await go("/rounds?application=" + videoId);
      const round2 = p.getByRole("link", { name: /View Round 2.*Video Editing/ });
      assert.equal(await round2.getAttribute("href"), "/round-2/design?applicationId=" + videoId);
      await round2.click();
      await click("SLIDE SHUTTER & VIEW BRIEF");
      await see("Tasks- Video Editing");
    } else if (suite === "tech-cc") {
      await go("/");
      await scenario("All tracks");
      await go("/round-2/tech");
      await p.getByRole("button", { name: /^tech \/ cc$/i }).click();
      const contest = p.getByRole("link", { name: "OPEN CC CONTEST ON HACKERRANK", exact: true });
      await contest.waitFor();
      assert(await contest.isDisabled());
      assert.equal(await contest.getAttribute("href"), null);
      assert.equal(await p.locator("#tech-github-url").count(), 0);
      const username = p.getByRole("textbox", { name: "HackerRank username (user ID)" });
      const saveUsername = btn("Save HackerRank username");
      assert.equal(await username.inputValue(), "sample_student");
      await username.fill("https://www.hackerrank.com/sample");
      await saveUsername.click();
      await see(/Use up to 100 letters/);
      await username.fill("Sample_CC");
      assert(await contest.isDisabled());
      await saveUsername.click();
      await see("Username saved");
      assert.equal(await username.inputValue(), "Sample_CC");
      assert(await contest.isEnabled());
      assert.equal(await contest.getAttribute("href"),
        "https://www.hackerrank.com/ieee-cs-competitive-programming-round-2");
      await username.clear();
      assert(await contest.isDisabled());
      assert.equal(await contest.getAttribute("href"), null);
      await saveUsername.click();
      await see("Enter your HackerRank username.");
      assert(await contest.isDisabled());
      const ccId = await p.evaluate(() =>
        JSON.parse(sessionStorage.getItem("lab.apps")).find(app => app.subdomain_code === "CC").id,
      );
      await go("/round-2/tech?applicationId=" + ccId);
      await see("Username saved");
      assert.equal(await username.inputValue(), "Sample_CC");
      assert(await contest.isEnabled());
      await click(/OPEN DRIVE & VIEW CONTEST BRIEF/);
      await see("Competitive Coding");
      await p.setViewportSize({ width: 390, height: 844 });
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
      await p.getByRole("button", { name: /^tech \/ web$/i }).click();
      await p.locator("#tech-github-url").waitFor();
      assert.equal(await contest.count(), 0);
      assert.equal(await username.count(), 0);
    } else if (suite === "routes") {
      for (const width of [1440, 390]) {
        await p.setViewportSize({ width, height: width === 390 ? 844 : 900 });
        for (const path of [
          "/",
          "/about",
          "/domains",
          "/enroll",
          "/contact",
          "/login",
          "/rounds",
          "/events",
          "/missing",
        ]) {
          await go(path);
          await p
            .locator('a[aria-label="My profile"]')
            .first()
            .waitFor({ state: "attached" });
          if (path === "/events")
            await tapeButton("hackbattle").waitFor({ state: "attached", timeout: 30000 });
          if (path === "/about")
            await p.waitForFunction(
              () =>
                document.querySelector("main canvas") &&
                document.querySelector("main [role=status][aria-hidden=true]"),
              null,
              { timeout: 30000 },
            );
          await p.waitForTimeout(1000);
          assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width, path);
          console.log(width, path);
          if (path === "/about") {
            await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
            await p.locator('main a[href="/enroll"]:not([aria-hidden=true])').waitFor({ timeout: 7000 });
          }
          if (path === "/events") {
            const tape = tapeButton("hackbattle");
            await tape.press("Enter");
            await btn("EJECT").waitFor();
            await click("EJECT");
          }
        }
      }
    } else if (suite === "links") {
      await go("/");
      await click("Next sleeve");
      await see(/Meet the/i);
      await p.waitForTimeout(1100);
      await click("Previous sleeve");
      await see(/Find your/i);
      await click("Open music player");
      await click("Play");
      await btn("Pause").waitFor();
      await click("Next track");
      await see(/Am I Dreaming/i);
      await p.emulateMedia({ reducedMotion: "no-preference" });
      await click("Menu");
      await click("ALL CAPS");
      const tv = p.locator(".ipod-retro-tv");
      await tv.waitFor();
      await tv.waitFor({ state: "detached" });
      await click("Previous track");
      await tv.waitFor();
      await click("Next track");
      await tv.waitFor({ state: "detached", timeout: 1500 });
      await p.emulateMedia({ reducedMotion: "reduce" });
      await click("Pause");
      await click("Put the music player away");
      console.log("Home and music passed");
      await go("/events");
      const cicada = tapeButton("cicada 2067");
      await cicada.waitFor({ state: "attached", timeout: 30000 });
      assert.equal(await btn(/Tape list/i).count(), 0);
      await cicada.press("Enter");
      await click("EJECT");
      console.log("Events player passed");
      await go("/domains");
      await p.locator("[data-disk-slot]").first().press("Enter");
      await click(/Apply for/i);
      await p.waitForURL(url + "/enroll");
      await see("Pick a disc to explore");
      assert.equal(await p.locator("[data-disc]").count(), 3);
      await p.setViewportSize({ width: 390, height: 844 });
      await click("Navigation menu");
      await p.locator("#site-links a[href='/contact']").click();
      await p.waitForURL(url + "/contact");
      assert.deepEqual(
        await p.locator("main section a").evaluateAll((a) => a.map((e) => e.getAttribute("href"))),
        [
          "mailto:ieeecs@vit.ac.in",
          "https://www.instagram.com/ieeecs_vit/",
          "https://www.linkedin.com/company/ieee-cs-vit",
        ],
      );
      console.log("Mobile menu, contact and Apply passed");
    } else if (suite === "login") {
      await go("/login");
      for (const mode of ["Not listed", "First visit", "Returning"]) {
        await scenario(mode);
        await p.waitForTimeout(650);
        await btn(/Drop the needle/).press("Enter");
        if (mode === "Not listed") {
          await see(/not on the list/i);
          await p.locator('nav[aria-label="Primary navigation"] a[href="/domains"]').waitFor();
          await p.locator('header a[href="/login"]').waitFor();
          assert.equal(await p.locator('a[aria-label="My profile"]').count(), 0);
          assert.equal(await btn("Log out").count(), 0);
          console.log("rejection OK");
          continue;
        }
        if (mode === "First visit") {
          const form = p.locator("form:not([inert])");
          await form.waitFor();
          await form.locator("[type=submit]").click();
          await p.waitForTimeout(100);
          assert.equal(await form.locator("[aria-invalid=true]").count(), 2);
          await form.getByPlaceholder("pick one").fill("sample_student");
          await form.getByPlaceholder("98765 43210").fill("9876543210");
          await form.locator("[type=submit]").click();
        }
        await p.waitForURL(url + "/domains", { timeout: 20000 });
        assert.equal(await btn("Log out").count(), 0);
        await p.locator('a[aria-label="My profile"]').first().click();
        await p.waitForURL(url + "/profile");
        await btn("Log out").waitFor();
        console.log(mode, "OK");
        await click("Log out");
        await p.waitForURL(url + "/");
        await see(/log in/i);
      }
    } else {
      await go("/enroll");
      await see("Pick a disc to explore");
      await click("Tech");
      async function toggleLab(label) {
        await click("Local QA");
        await p.getByLabel(label).check();
        await click("Close lab");
      }
      await toggleLab(/Practice without camera/);
      await toggleLab("Fail the next portal save");
      await click("Add Web");
      await see(/Simulated save/);
      await click("Retry loading enrollment");
      await click("Add Web");
      await see("Remove Web");
      p.once("dialog", (dialog) => dialog.accept());
      await click("Remove Web");
      await see("Add Web");
      await click("Add Web");
      await see("Remove Web");
      await click("All domains");
      await click("Management");
      await click("Add PnM");
      await see("Remove PnM");
      await click("All domains");
      await click("Design");
      await see(/picked two domains/);
      assert(await btn("Add UI/UX").isDisabled());
      console.log("Enrollment retry, add, withdrawal and two-domain limit passed");
      await scenario("Closed");
      await see("Domain selection is closed.");
      await scenario("Preview");
      await see(/Preview only/);
      await scenario("Round 1");
      await click("Start round 1");
      await p.getByRole("radio").first().check();
      await click("Submit answer");
      await see(/Question 2/);
      await p.reload();
      await see(/Question 2/);
      for (let i = 2; i <= 5; i++) {
        await see(new RegExp("Question " + i + " /"));
        if (await p.locator("textarea").count()) await p.locator("textarea").fill("Example");
        else await p.getByRole("radio").first().check();
        await click("Submit answer");
      }
      await see("Round complete");
      await see(/5 of 5/);
      console.log("Round 1 reload and completion passed");
      await scenario("Round 2");
      const domainLinks = p.locator('main a[href^="/round-2/"]');
      const domains = () => domainLinks.evaluateAll(links => links.map(link => link.pathname));
      await domainLinks.first().waitFor();
      assert.deepEqual(await domains(), ["/round-2/tech", "/round-2/management"]);
      await go("/round-2/design");
      await see("No matching enrollment for this cycle.");
      assert.equal(await p.locator("#design-figma-url").count(), 0);
      await p.getByRole("link", { name: "Back to Round 2", exact: true }).click();
      await p.locator('main a[href="/round-2/tech"]').first().click();
      await domainLinks.first().waitFor();
      assert.deepEqual(await domains(), ["/round-2/tech", "/round-2/management"]);
      const repo = p.locator("#tech-github-url");
      await repo.fill("https://github.com/sample/project");
      await click(/SUBMIT TECH ROUND 2/);
      await click("EDIT SUBMISSION");
      await repo.fill("https://github.com/sample/revised");
      await click(/SAVE CHANGES/);
      await see("UPDATED");
      await p.reload();
      await click("EDIT SUBMISSION");
      assert.equal(await repo.inputValue(), "https://github.com/sample/revised");
      console.log("Round 2 saved projects and edits passed");
      for (const [mode, expected] of [
        ["Pending", /not been published/],
        ["Passed", /Score 90/],
        ["Failed", "Not selected for Round 2 this time."],
      ]) {
        await scenario(mode);
        await click("Check result");
        await see(expected);
      }
      await scenario("Reset test data");
      await see("Nothing is selected");
      await toggleLab(/Practice without camera/);
      await toggleLab(/5-second timer/);
      await scenario("Round 1");
      await click("Start round 1");
      await see(/Time has expired/);
      await click("Continue");
      await see(/Question 2/);
      // Untimed written questions stay answerable after the deadline, as on the backend.
      assert.equal(await p.getByText(/Time has expired/).count(), 0);
      await p.locator("textarea").fill("Written after the deadline");
      await click("Submit answer");
      await see(/Question 3/);
      assert.equal(
        await p.evaluate(() => JSON.parse(sessionStorage.getItem("lab.apps"))[0].answers[1].q1),
        "Written after the deadline",
      );
      await see(/Time has expired/);
      console.log("Results, reset, expiry and untimed questions passed");
      await scenario("Reset test data");

      await toggleLab(/Practice without camera/);
      await toggleLab(/Timed writing practice/);
      await scenario("Round 1");
      await click("Start round 1");
      const written = p.locator("textarea");
      await written.fill("First draft");
      await p.reload({ waitUntil: "domcontentloaded" });
      assert.equal(await written.inputValue(), "First draft");
      await written.fill("Latest unfinished answer");
      await see(/1 of 1 answers confirmed/);
      assert.equal(
        await p.evaluate(() => JSON.parse(sessionStorage.getItem("lab.apps"))[0].answers[1].q0),
        "Latest unfinished answer",
      );
      console.log("Timed written draft recovery and automatic submission passed");
      await scenario("Reset test data");

      await scenario("Round 1");
      assert.equal(await btn("Refresh status").count(), 0);
      assert(await btn("Start round 1").isDisabled());
      await click("Start camera");
      await see(/Camera unavailable/);
      assert(await btn("Start round 1").isDisabled());
      await p.context().grantPermissions(["camera"], { origin: url });
      await click("Start camera");
      await see("Camera on");
      await click("Start round 1");
      await see(/Question 1/);
      console.log("camera gate ok");
      await p.waitForFunction(() => document.querySelector("video")?.srcObject?.active);
      await p
        .locator("video")
        .evaluate((v) => v.srcObject.getVideoTracks()[0].dispatchEvent(new Event("ended")));
      await see("Return to your quiz");
      await click("Start camera");
      await see(/Question 1/);
      await p.getByRole("radio").first().check();
      await p.evaluate(() => document.exitFullscreen());
      await see("Warning 1 of 3");
      const time = p.locator("dialog strong");
      const before = await time.textContent();
      await p.waitForTimeout(1600);
      assert.notEqual(await time.textContent(), before);
      console.log("timer ok", before, await time.textContent());
      await click("Restore fullscreen");
      await see(/Question 1/);
      await p.evaluate(() => {
        Object.defineProperty(document, "hidden", { configurable: true, value: true });
        document.dispatchEvent(new Event("visibilitychange"));
        delete document.hidden;
        return document.exitFullscreen();
      });
      await see("Warning 2 of 3");
      await click("Restore fullscreen");
      await see(/Question 1/);
      await p.evaluate(() => document.exitFullscreen());
      await see(/Warning 3 of 3/);

      assert.equal(
        await p.evaluate(() => JSON.parse(sessionStorage.getItem("lab.apps"))[0].answers[1].q0),
        "A",
      );
      await p.reload();
      await see(/Warning 3 of 3/);
      assert.equal(await p.locator("video").count(), 0);
      console.log("auto submit confirmed");
    }
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await b.close();
}
