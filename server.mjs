import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { TASKS, InputError } from "./ai-tasks.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
// Local-only unless asked otherwise. Render needs a public bind.
const host = process.env.HOST || (process.env.RENDER ? "0.0.0.0" : "127.0.0.1");
const apiBase = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
const DEFAULT_MODEL = process.env.OPENAI_MODEL || "gpt-5.2";
const SESSION_MS = 8 * 60 * 60 * 1000;
const sessions = new Map();

// Only these files are ever served; everything else in the folder stays private.
const STATIC = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/index.html": ["index.html", "text/html; charset=utf-8"],
  "/app.js": ["app.js", "text/javascript; charset=utf-8"],
  "/styles.css": ["styles.css", "text/css; charset=utf-8"]
};

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function json(res, status, data) {
  res.writeHead(status, {"Content-Type": "application/json", "Cache-Control": "no-store"});
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  // Requiring JSON and a same-origin caller stops other websites from spending the key.
  if (!/^application\/json\b/i.test(req.headers["content-type"] || "")) throw new HttpError(415, "Send JSON.");
  const origin = req.headers.origin;
  if (origin) {
    let originHost = "";
    try { originHost = new URL(origin).host; } catch { /* "null" origin */ }
    if (originHost !== req.headers.host) throw new HttpError(403, "Cross-site requests are not allowed.");
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 200_000) throw new HttpError(413, "Request too large");
    chunks.push(chunk);
  }
  let data;
  try { data = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); }
  catch { throw new HttpError(400, "Invalid JSON"); }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new HttpError(400, "Invalid JSON");
  return data;
}

function sessionKey(req) {
  const token = req.headers["x-session-token"];
  const session = sessions.get(token);
  if (session && Date.now() - session.created > SESSION_MS) { sessions.delete(token); return undefined; }
  return session?.key;
}

function extractText(response) {
  for (const item of response.output || []) {
    for (const content of item.content || []) {
      if (content.type === "refusal") throw new HttpError(422, `The AI declined: ${content.refusal}`);
      if (content.type === "output_text" && content.text) return content.text;
    }
  }
  return "";
}

async function runTask(name, input, model, apiKey) {
  if (!Object.hasOwn(TASKS, name)) throw new HttpError(400, "Unknown AI task.");
  const {prompt, schema, finish} = TASKS[name](input);
  let response, result;
  try {
    response = await fetch(`${apiBase}/responses`, {
      method: "POST",
      headers: {"Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json"},
      body: JSON.stringify({
        model,
        instructions: prompt.instructions,
        input: prompt.input,
        text: {format: {type: "json_schema", name: `reality_swap_${name}`, strict: true, schema}}
      }),
      signal: AbortSignal.timeout(120_000)
    });
    result = await response.json();
  } catch (err) {
    if (err.name === "TimeoutError") throw new HttpError(504, "The AI took too long. Try again.");
    throw new HttpError(502, "Could not reach OpenAI. Check the connection and try again.");
  }
  if (!response.ok) throw new HttpError(response.status, result?.error?.message || "OpenAI request failed");
  const text = extractText(result);
  try { return finish(JSON.parse(text)); }
  catch { throw new HttpError(502, "The AI returned an unusable answer. Try again."); }
}

const server = http.createServer(async (req, res) => {
  try {
    const {pathname} = new URL(req.url, "http://localhost");

    if (req.method === "GET" && pathname === "/api/status") {
      const source = sessionKey(req) ? "session" : process.env.OPENAI_API_KEY ? "server" : "none";
      return json(res, 200, {ai: source, defaultModel: DEFAULT_MODEL});
    }
    if (req.method === "POST" && pathname === "/api/session-key") {
      const {key} = await readBody(req);
      if (typeof key !== "string" || !/^sk-\S{8,500}$/.test(key)) throw new HttpError(400, "That does not look like an OpenAI API key.");
      const token = crypto.randomBytes(24).toString("hex");
      sessions.set(token, {key, created: Date.now()});
      return json(res, 200, {sessionToken: token});
    }
    if (req.method === "POST" && pathname === "/api/ai") {
      const {task, input, model} = await readBody(req);
      const apiKey = sessionKey(req) || process.env.OPENAI_API_KEY;
      if (!apiKey) throw new HttpError(401, "Connect an OpenAI key in Settings first.");
      const chosen = typeof model === "string" && /^[\w.:-]{1,100}$/.test(model) ? model : DEFAULT_MODEL;
      return json(res, 200, await runTask(task, input || {}, chosen, apiKey));
    }
    if (req.method === "GET" || req.method === "HEAD") {
      if (!Object.hasOwn(STATIC, pathname)) throw new HttpError(404, "Not found");
      const [file, type] = STATIC[pathname];
      const data = await fs.promises.readFile(path.join(__dirname, file));
      res.writeHead(200, {"Content-Type": type, "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff"});
      return res.end(req.method === "HEAD" ? undefined : data);
    }
    throw new HttpError(405, "Method not allowed");
  } catch (err) {
    if (err instanceof HttpError) return json(res, err.status, {error: err.message});
    if (err instanceof InputError) return json(res, 400, {error: err.message});
    console.error(err);
    json(res, 500, {error: "Server error"});
  }
});

setInterval(() => {
  for (const [token, s] of sessions) if (Date.now() - s.created > SESSION_MS) sessions.delete(token);
}, 30 * 60 * 1000).unref();

server.listen(port, host, () => console.log(`Reality Swap Studio: http://localhost:${server.address().port}`));
