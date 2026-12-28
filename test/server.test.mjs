import {test, before, after} from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import {spawn} from "node:child_process";
import {fileURLToPath} from "node:url";

let upstream, child, base, lastRequest, reply;

before(async () => {
  upstream = http.createServer(async (req, res) => {
    let raw = "";
    for await (const c of req) raw += c;
    lastRequest = {url: req.url, auth: req.headers.authorization, body: JSON.parse(raw)};
    res.writeHead(reply.status || 200, {"Content-Type": "application/json"});
    res.end(JSON.stringify(reply.raw || {output: [{type: "reasoning"}, {content: [{type: "output_text", text: JSON.stringify(reply.data)}]}]}));
  });
  await new Promise(r => upstream.listen(0, "127.0.0.1", r));
  const env = {...process.env, PORT: "0", HOST: "127.0.0.1", OPENAI_BASE_URL: `http://127.0.0.1:${upstream.address().port}/v1`};
  delete env.OPENAI_API_KEY; delete env.OPENAI_MODEL;
  child = spawn(process.execPath, [fileURLToPath(new URL("../server.mjs", import.meta.url))], {env});
  base = await new Promise((resolve, reject) => {
    child.stdout.on("data", d => { const m = /localhost:(\d+)/.exec(d); if (m) resolve(`http://127.0.0.1:${m[1]}`); });
    child.stderr.on("data", d => reject(new Error(String(d))));
  });
});
after(() => { child.kill(); upstream.close(); });

const post = (url, body, headers = {}) => fetch(base + url, {method: "POST", headers: {"Content-Type": "application/json", ...headers}, body: JSON.stringify(body)});
async function token() {
  return (await (await post("/api/session-key", {key: "sk-test-12345678"})).json()).sessionToken;
}
const ai = async (task, input) => post("/api/ai", {task, input}, {"X-Session-Token": await token()});

test("serves the app but not its source or git data", async () => {
  for (const p of ["/", "/app.js", "/styles.css"]) assert.equal((await fetch(base + p)).status, 200, p);
  for (const p of ["/server.mjs", "/ai-tasks.mjs", "/package.json", "/.git/config", "/constructor"]) assert.equal((await fetch(base + p)).status, 404, p);
});

test("requires a key, JSON, and the same origin", async () => {
  assert.equal((await post("/api/ai", {task: "wardrobe"})).status, 401);
  assert.equal((await post("/api/ai", {task: "wardrobe"}, {"Content-Type": "text/plain"})).status, 415);
  assert.equal((await post("/api/ai", {task: "wardrobe"}, {Origin: "https://evil.example"})).status, 403);
  assert.equal((await ai("toString", {})).status, 400);
});

test("scene fills only unlocked fields and sends locked ones as fixed", async () => {
  reply = {data: {tone: "wistful.", setting: "ignored"}};
  const r = await ai("scene", {fields: ["tone"], project: {story: {setting: "a lighthouse", tone: "old tone"}}});
  assert.deepEqual(await r.json(), {story: {tone: "wistful"}});
  assert.equal(lastRequest.url, "/v1/responses");
  assert.equal(lastRequest.auth, "Bearer sk-test-12345678");
  assert.match(lastRequest.body.input, /a lighthouse/);
  assert.doesNotMatch(lastRequest.body.input, /old tone/);
  assert.deepEqual(lastRequest.body.text.format.schema.required, ["tone"]);
});

test("every other task returns its expected shape", async () => {
  const cases = [
    ["options", {field: "setting"}, {ideas: ["a", "a", "b"]}, {ideas: ["a", "b"]}],
    ["character", {who: "target"}, {stature: "5'3", notes: "n"}, {stature: "5'3", notes: "n"}],
    ["wardrobe", {}, {items: "coat"}, {items: "coat"}],
    ["storyboard", {}, {beats: [{title: "Freeze", description: "Still."}]}, {beats: [["Freeze", "Still."]]}],
    ["polish", {text: "x"}, {prompt: "y"}, {prompt: "y"}]
  ];
  for (const [task, input, data, expected] of cases) {
    reply = {data};
    const r = await ai(task, input);
    assert.equal(r.status, 200, task);
    assert.deepEqual(await r.json(), expected, task);
  }
});

test("reports upstream errors, refusals, and unusable answers", async () => {
  reply = {status: 429, raw: {error: {message: "Rate limited"}}};
  let r = await ai("wardrobe", {});
  assert.equal(r.status, 429);
  assert.equal((await r.json()).error, "Rate limited");
  reply = {raw: {output: [{content: [{type: "refusal", refusal: "no"}]}]}};
  assert.equal((await ai("wardrobe", {})).status, 422);
  reply = {data: {items: ""}};
  assert.equal((await ai("wardrobe", {})).status, 502);
});

test("storyboard requests carry the swap settings", async () => {
  reply = {data: {beats: [{title: "Freeze", description: "Still."}]}};
  await ai("storyboard", {project: {wardrobeMethod: "METHOD", calibration: {"Target memories": 40}, rules: ["RULE"]}});
  for (const x of ["METHOD", "Target memories 40%", "RULE"]) assert.ok(lastRequest.body.input.includes(x), x);
});

test("long text is sent whole or refused, never cut", async () => {
  reply = {data: {prompt: "y"}};
  assert.equal((await ai("polish", {text: "x".repeat(40_000) + "END"})).status, 200);
  assert.ok(lastRequest.body.input.endsWith("END"));
  const r = await ai("polish", {text: "x".repeat(60_001)});
  assert.equal(r.status, 400);
  assert.match((await r.json()).error, /too long/);
  reply = {data: {stature: "s", notes: "n"}};
  await ai("character", {who: "target", project: {target: {notes: "x".repeat(5000) + "END"}}});
  assert.ok(lastRequest.body.input.includes("END"));
});
