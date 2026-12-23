// A stand-in server for the iPhone app: the real API's recorded answers, no database or
// AI needed. Any email signs in with any password but "wrong"; with "broken" the sign-in
// works and everything after it fails.
//   node ios/mock-server.mjs
// then run the app (or its UI tests) with: -server http://localhost:4010
import fs from "node:fs";
import http from "node:http";

const fixture = (name) => JSON.parse(fs.readFileSync(new URL(`./MorphTests/Fixtures/${name}.json`, import.meta.url)));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const same = (word) => [...word].map((char) => ({ op: "same", char }));
const checkpoint = { id: "l1-checkpoint", title: "Level 1 checkpoint", kind: "checkpoint", levelId: 1, position: 6 };
let answers = 0;
let failNext = false; // picking Canada saves, but the reload after it fails

const routes = [
  ["DELETE", /^\/api\/v1\/session$/, () => ({ ok: true })],
  ["GET", /^\/api\/v1\/(me|course|home|journey|review|verbs)$/, (_, [, name]) => fixture(name)],
  ["PATCH", /^\/api\/v1\/me$/, (body) => ((failNext = body.code === "CA"), { ok: true })],
  // Finishing a session leads on to a checkpoint, with the same questions.
  ["GET", /^\/api\/v1\/steps\/l1-checkpoint$/, () => ({ step: { ...fixture("step").step, ...checkpoint }, sessions: [], skills: [] })],
  ["POST", /^\/api\/v1\/steps\/l1-checkpoint\/practice$/, () => ((answers = 1), { ...fixture("practice_sentences"), kind: "checkpoint", stepId: checkpoint.id, stepTitle: checkpoint.title, progress: null })],
  ["GET", /^\/api\/v1\/steps\/[^/]+$/, () => fixture("step")],
  ["POST", /^\/api\/v1\/steps\/[^/]+\/practice$/, () => ((answers = 0), fixture("practice_sentences"))],
  // The first answer is corrected (after a wait, like the real grader), the rest are right.
  ["POST", /^\/api\/v1\/sessions\/[^/]+\/answers$/, async (body) => {
    await wait(1500);
    if (body.answer === "Ella esta en casa") return fixture("answer_accent");
    if (answers++ % 2 === 0) return fixture("answer_sentence");
    return { ...fixture("answer_sentence"), attemptId: `a${answers}`, verdict: "correct", answer: body.answer, corrected: body.answer, diff: same(body.answer), errors: [], tip: null };
  }],
  ["POST", /^\/api\/v1\/sessions\/[^/]+\/more$/, () => fixture("more")],
  ["POST", /^\/api\/v1\/sessions\/[^/]+\/finish$/, () => ({ ...fixture("finish"), stepComplete: true, upNext: checkpoint })],
  ["GET", /^\/api\/v1\/sessions\/[^/]+$/, () => {
    // A past session with a missing accent in it, first.
    const page = fixture("session");
    const { id, prompt, inputMode, followUps } = page.review.attempts[0];
    const { answer, corrected, verdict, diff, errors, tip } = fixture("answer_accent");
    page.review.attempts.unshift({ id: `${id}-accent`, kind: "sentence", prompt, inputMode, followUps, answer, corrected, verdict, diff, errors, tip });
    return page;
  }],
  ["GET", /^\/api\/v1\/verbs\/detail$/, () => fixture("verb")],
  ["POST", /^\/api\/v1\/verbs\/challenge$/, () => fixture("challenge")],
  ["POST", /^\/api\/v1\/verbs\/cards$/, () => fixture("cards")],
  ["POST", /^\/api\/v1\/verbs\/answers$/, (body) =>
    body.answer === "zoy" ? fixture("verb_answer") : { verdict: "correct", answer: body.answer, corrected: body.answer, diff: same(body.answer), note: null, correct: 5, tenseLevelUp: "Started", verbLevelUp: null }],
  ["POST", /^\/api\/v1\/verbs\/sentence$/, async () => (await wait(1200), fixture("sentence"))],
  ["POST", /^\/api\/v1\/verbs\/example$/, () => fixture("example")],
];

http
  .createServer(async (request, response) => {
    let text = "";
    for await (const chunk of request) text += chunk;
    let body = {};
    try { body = JSON.parse(text); } catch {}
    const path = new URL(request.url, "http://mock").pathname;
    const json = (status, value, headers = {}) => response.writeHead(status, { "content-type": "application/json", ...headers }).end(JSON.stringify(value));

    if (request.method === "POST" && path === "/api/v1/session") {
      if (body.password === "wrong") return json(422, { error: "That email and password don't match." });
      return json(200, { ok: true }, { "set-cookie": `sb-mock-auth-token=${body.password === "broken" ? "broken" : "signed-in"}; Path=/; Max-Age=86400` });
    }
    if (!request.headers.cookie?.includes("sb-mock-auth-token")) return json(401, { error: "Signed out.", code: "signed_out" });
    if (request.headers.cookie.includes("sb-mock-auth-token=broken")) return json(500, { error: "Broken on purpose." });
    if (failNext && path === "/api/v1/me" && request.method === "GET") return (failNext = false), json(500, { error: "Broken on purpose." });
    if (path === "/api/follow-up") {
      response.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
      for (const word of "Because *son* is a form of *ser*, and professions always take *ser*. ¿Ves?".split(" ")) {
        response.write(`${word} `);
        await wait(70);
      }
      return response.end();
    }
    for (const [method, pattern, answer] of routes) {
      const match = request.method === method && path.match(pattern);
      if (match) return json(200, await answer(body, match));
    }
    json(404, { error: `Nothing here for ${request.method} ${path}` });
  })
  .listen(4010, () => console.log("Mock Morph server on http://localhost:4010"));
