/** The contact form's server code, with Resend replaced: no email is ever sent. */
import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";
import { POST } from "../api/contact.ts";

const realFetch = globalThis.fetch;
const realError = console.error;
let mails, reply;
before(() => {
  process.env.RESEND_API_KEY = "test-key";
  process.env.CONTACT_TO = "owner@example.com";
  console.error = () => {}; // the 502 and 503 cases log on purpose
  globalThis.fetch = async (url, init) => {
    assert.equal(String(url), "https://api.resend.com/emails");
    mails.push(JSON.parse(init.body));
    return reply();
  };
});
after(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
});
beforeEach(() => {
  mails = [];
  reply = () => Response.json({ id: "1" });
});

let visitor = 0;
const good = { first: "Test", last: "Visitor", reach: "visitor@example.com", message: "Hello from a test", consent: true, company: "", elapsedMs: 9000 };
const send = (change = {}, { ip = `10.0.0.${++visitor}`, type = "application/json" } = {}) =>
  POST(new Request("http://localhost/api/contact", { method: "POST", headers: { "content-type": type, "x-forwarded-for": ip }, body: JSON.stringify({ ...good, ...change }) }));

describe("POST /api/contact", () => {
  it("emails a valid message to the owner", async () => {
    assert.equal((await send()).status, 200);
    assert.deepEqual(mails[0].to, ["owner@example.com"]);
    assert.equal(mails[0].reply_to, "visitor@example.com");
  });
  it("accepts a phone number as the way to reply", async () => {
    assert.equal((await send({ reach: "+91 90000 00000" })).status, 200);
    assert.equal(mails[0].reply_to, undefined);
  });
  it("names the fields that need fixing", async () => {
    const res = await send({ first: "", reach: "nope", message: "hi", consent: false });
    assert.equal(res.status, 422);
    assert.deepEqual(Object.keys((await res.json()).fields).sort(), ["consent", "first", "message", "reach"]);
  });
  it("turns bots away: the hidden field, or a form filled in under 3 seconds", async () => {
    assert.equal((await send({ company: "Acme" })).status, 400);
    assert.equal((await send({ elapsedMs: 500 })).status, 400);
    assert.equal(mails.length, 0);
  });
  it("lets someone through who left the tab open for two days", async () => assert.equal((await send({ elapsedMs: 172_800_000 })).status, 200));
  it("makes HTML in a message harmless", async () => {
    await send({ message: "<script>alert(1)</script>" });
    assert.ok(!mails[0].html.includes("<script>"));
  });
  it("slows down one visitor after 5 messages", async () => {
    for (let i = 0; i < 5; i++) assert.equal((await send({}, { ip: "10.1.1.1" })).status, 200);
    assert.equal((await send({}, { ip: "10.1.1.1" })).status, 429);
  });
  it("refuses anything that is not JSON, or too large", async () => {
    assert.equal((await send({}, { type: "text/plain" })).status, 415);
    assert.equal((await send({ message: "x".repeat(9000) })).status, 413);
  });
  it("never says sent when the email service refuses", async () => {
    reply = () => Response.json({ message: "no" }, { status: 403 });
    assert.equal((await send()).status, 502);
  });
  it("says so when the keys are missing", async () => {
    delete process.env.RESEND_API_KEY;
    assert.equal((await send()).status, 503);
    process.env.RESEND_API_KEY = "test-key";
  });
});
