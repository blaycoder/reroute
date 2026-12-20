const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const origin = "http://127.0.0.1:3100";

async function run() {
  const exe = [
    process.env.BROWSER_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  ].find(p => p && fs.existsSync(p));
  if (!exe) throw new Error("Set BROWSER_PATH to Chrome or Edge");
  const browser = await chromium.launch({ executablePath: exe, headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const button = name => page.getByRole("button", { name, exact: true });
  const choose = letter => page.locator("button[role=radio]").nth("ABCD".indexOf(letter)).click();
  const response = suffix => page.waitForResponse(r => r.url().endsWith(suffix) && r.ok()).then(r => r.json());
  try {
    for (const [name, expected] of [["Ada", "misconception_check"], ["Tobi", "foundational_remediation"]]) {
      await page.goto(origin + "/demo");
      await page.getByRole("button", {name: new RegExp(name)}).click();
      const lesson = response("/intervention/generate");
      await button("Fix this first").click();
      assert.equal((await lesson).actionType, expected);
      await page.locator("#guided-response").waitFor();
      assert.equal(await button("Start practice").count(), 0);
      console.log("Verified", name, expected);
    }
    await page.goto(origin + "/");
    await page.locator('a[href="/onboarding"]').first().click();
    await page.locator("#target-score").fill("401");
    assert(await button("Let’s go").isDisabled());
    await page.locator("#target-score").fill("280");
    const start = response("/diagnostic/start");
    await button("Let’s go").click();
    let state = await start;
    const choices = { alg: "CAA", sim: "CBA", ind: "ACA", geo: "DAA" };
    const seen = new Set();
    for (let i = 0; i < 12; i++) {
      await page.getByText("Question " + (i+1) + " of 12", {exact:true}).waitFor();
      const q = state.question;
      assert(!("correctOption" in q || "distractors" in q));
      seen.add(q.id);
      const [,topic,number] = q.id.split("_");
      const choice = choices[topic][Number(number)-1];
      await choose(choice);
      const next = button(i === 11 ? "Finish" : "Next");
      assert(await next.isDisabled());
      await page.locator('label:has(input[value="high"])').click();
      if (!i) {
        // Lose the first response after the server has committed it.
        await page.route("**/api/diagnostic/answer", async route => {
          const saved = await route.fetch();
          assert(saved.ok());
          await route.abort();
        }, {times:1});
        await next.click();
        await page.getByRole("button", {name:/retry|try again/i}).waitFor();
      }
      const recorded = response("/diagnostic/answer");
      if (!i) await page.getByRole("button", {name:/retry|try again/i}).click();
      else await next.click();
      state = (await recorded).progress;
      assert.equal(state.answered, i+1); console.log("Saved",state.answered);
      if (i === 2) {
        await page.getByText("Question 4 of 12", {exact:true}).waitFor();
        await page.reload();
      }
    }
    assert.equal(seen.size, 12);
    console.log("12 unique questions, lost-response retry, confidence gate and resume passed");
    await button("Fix this first").click();
    await page.locator("#guided-response").fill("-3x+12");
    await button("Check my thinking").click();
    await button("Start practice").click();
    for (const [index, option] of [..."CAD"].entries()) {
      await page.getByText("Question " + (index+1) + " of 3", {exact:true}).waitFor();
      await choose(option);
      await button("Check answer").click();
      await page.getByText("You got it!", {exact:true}).waitFor();
      await button(index === 2 ? "Start skill check" : "Next question").click();
    }
    await page.waitForURL("**/reassessment");
    await choose("B");
    await button("Next").click();
    await page.getByText("Question 2 of 2", {exact:true}).waitFor();
    await choose("C");
    const verified = response("/intervention/verify");
    await button("Finish").click();
    const result = await verified;
    assert(result.improved && result.masteryAfter > result.masteryBefore);
    await button("See my progress").click();
    await page.getByText("Session history", {exact:true}).waitFor();
    await button("Continue").click();
    await page.locator("#guided-response").waitFor();
    assert.deepEqual(errors, []);
    console.log("PASS: guided lesson, practice, reassessment, history and next lesson",result);
  } catch (error) {
    console.error(page.url(), (await page.locator("body").innerText()).slice(-500), errors);
    throw error;
  } finally {
    await browser.close();
  }
}
run().catch(e => {console.error(e.message); process.exitCode = 1;});