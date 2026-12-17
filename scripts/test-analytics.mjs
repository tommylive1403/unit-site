import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = readFileSync(resolve(root, "analytics.js"), "utf8");
const ID = "G-R63NLYKBR5";
const KEY = "unit-analytics-consent-v1";
const OFF = "ga-disable-" + ID;
const base = "https://sobaki-shukaki.army";

class Element {
  constructor(tag) {
    this.tag = tag; this.children = []; this.listeners = new Map();
    this.attributes = new Map(); this.hidden = false; this.dataset = {};
  }
  append(el) { this.children.push(el); }
  remove() { this.removed = true; }
  setAttribute(name, value) { this.attributes.set(name, value); }
  addEventListener(name, handler) { this.listeners.set(name, handler); }
  trigger(name, event = {}) { this.listeners.get(name)?.(event); }
  focus() { this.focused = true; }
  querySelector(selector) { return selector === "button" ? this.choices[0] : this.status; }
  querySelectorAll() { return this.choices; }
  set innerHTML(_) {
    this.status = new Element("p");
    this.choices = ["denied","granted"].map(choice => {
      const button = new Element("button"); button.dataset.choice = choice; return button;
    });
  }
  classList = { add() {} };
}

function setup({ url = base + "/", previous = "", storage = new Map(), blocked = false, footer = true } = {}) {
  const head = new Element("head"), body = new Element("body"), foot = new Element("footer");
  const handlers = new Map(), windowHandlers = new Map(), cookies = [], logs = [];
  const document = {
    head, body, referrer: previous,
    querySelector: () => footer ? foot : null,
    createElement: name => new Element(name),
    addEventListener: (name, fn) => handlers.set(name, fn)
  };
  Object.defineProperty(document, "cookie", { set: value => cookies.push(value) });
  const location = new URL(url);
  const window = { addEventListener: (name, fn) => windowHandlers.set(name, fn) };
  const localStorage = {
    getItem(key) { if (blocked) throw Error("blocked"); return storage.get(key) || null; },
    setItem(key, value) { if (blocked) throw Error("blocked"); storage.set(key, value); }
  };
  runInNewContext(source, { window, document, location, localStorage, Element, URL, URLSearchParams,
    console: { info: (...args) => logs.push(args) }});
  const panel = body.children[0];
  const settings = foot.children[0];
  return {
    window, head, panel, settings, storage, cookies, logs, location,
    cmds: () => Array.from(window.dataLayer || [], args => Array.from(args)),
    events() { return this.cmds().filter(args => args[0] === "event"); },
    grant() { panel.choices[1].trigger("click"); },
    decline() { panel.choices[0].trigger("click"); },
    load() { head.children.at(-1)?.onload(); },
    storageChange() { windowHandlers.get("storage")?.({ key: KEY }); },
    emit(name) { handlers.get(name)?.({}); },
    click({ href, category, copy = false } = {}) {
      const element = new Element("target");
      const link = href ? { href, closest: selector => selector === category ? {} : null } : null;
      element.closest = selector => selector === "button.copy[data-copy]" && copy ? {} :
        selector === "a[href]" ? link : null;
      handlers.get("click")?.({ target: element });
    }
  };
}
test("no Google script or event before consent; refusal persists", () => {
  const s = setup();
  assert.equal(s.head.children.length, 0);
  assert.equal(s.panel.hidden, false);
  assert.equal(s.window[OFF], true);
  s.click({ copy: true }); s.emit("unit:contact-success");
  assert.equal(s.events().length, 0);
  s.decline();
  assert.equal(s.storage.get(KEY), "denied");
  assert.equal(s.panel.hidden, true);
  const again = setup({ storage: s.storage });
  assert.equal(again.head.children.length, 0);
  assert.equal(again.panel.hidden, true);
});
test("grant: one script, default denial, analytics only, one clean page view", () => {
  const s = setup({ url: base + "/?secret=private@example.invalid#secret",
    previous: "https://l.instagram.com/private?email=private@example.invalid" });
  s.grant(); s.grant();
  assert.equal(s.head.children.length, 1);
  const tag = s.head.children[0];
  assert.equal(tag.src, "https://www.googletagmanager.com/gtag/js?id=" + ID);
  assert.equal(tag.referrerPolicy, "no-referrer");
  assert.equal(s.cmds()[0][2].analytics_storage, "denied");
  assert.equal(s.events().length, 0);
  s.load();
  assert.equal(s.events().length, 1);
  const config = s.cmds().find(row => row[0] === "config")[2];
  assert.equal(config.send_page_view, false);
  assert.equal(config.allow_google_signals, false);
  assert.equal(config.allow_ad_personalization_signals, false);
  assert.equal(config.cookie_expires, 2592000);
  const consent = s.cmds().find(row => row[1] === "update")[2];
  assert.equal(consent.analytics_storage, "granted");
  for (const k of ["ad_storage", "ad_user_data", "ad_personalization"]) assert.equal(consent[k], "denied");
  assert.equal(config.page_location, base + "/");
  assert.equal(config.page_referrer, "https://l.instagram.com/");
  assert(!JSON.stringify(s.cmds()).includes("private@example.invalid"));
  s.grant();
  assert.equal(s.events().length, 1);
});
test("fixed event names; no raw URLs, copied values or custom event details", () => {
  const s = setup({ storage: new Map([[KEY,"granted"]]) });
  s.load();
  s.click({ href: base + "/donaty/?private=1", category: ".nav" });
  s.click({ href: base + "/#about", category: ".nav" });
  s.click({ href: base + "/grafik/", category: ".nav" });
  s.click({ href: "https://send.monobank.ua/jar/private-payment", category: ".payCard, #donationsList" });
  s.click({ copy: true });
  s.click({ href: "https://instagram.com/example", category: ".socialRow" });
  s.click({ href: "https://example.org/a", category: ".mediaRail" });
  s.emit("unit:gallery-open");
  s.emit("unit:contact-success");
  assert.deepEqual(s.events().map(row => row[1]), ["page_view","donation_page_click","navigation_click",
    "payment_link_click","copy_click","social_click","media_click","gallery_open","generate_lead"]);
  for (const row of s.events()) assert.deepEqual(Object.keys(row[2]).sort(),
    ["page_location","page_referrer","page_title","send_to"].sort());
  assert(!JSON.stringify(s.cmds()).includes("private-payment"));
  assert(!JSON.stringify(s.cmds()).includes("/grafik"));
});
test("withdrawal stops events, clears GA cookies, survives navigation, and supports renewed consent", () => {
  const s = setup({ storage: new Map([[KEY,"granted"]]) });
  s.load(); s.decline();
  assert.equal(s.window[OFF], true);
  assert.equal(s.storage.get(KEY), "denied");
  assert(s.cookies.some(value => value.startsWith("_ga=;")));
  assert(s.cookies.some(value => value.startsWith("_ga_R63NLYKBR5=;")));
  s.click({copy:true}); s.emit("unit:contact-success");
  assert.equal(s.events().length, 1);
  assert.equal(setup({storage:s.storage}).head.children.length,0);
  s.grant();
  assert.equal(s.window[OFF], false);
  assert.equal(s.head.children.length, 1);
  assert.equal(s.events().length, 2);
});
test("withdrawal while Google tag is loading prevents configuration and pageview", () => {
  const s = setup();
  s.grant(); s.decline(); s.load();
  assert.equal(s.window[OFF], true);
  assert.equal(s.events().length, 0);
  assert(!s.cmds().some(row => row[0] === "config"));
});
test("cross-tab withdrawal and blocked localStorage fail safely", () => {
  const storage = new Map([[KEY,"granted"]]);
  const s = setup({storage}); s.load();
  storage.set(KEY,"denied"); s.storageChange();
  assert.equal(s.window[OFF], true);
  const blocked = setup({blocked:true});
  blocked.grant(); blocked.load(); blocked.decline();
  assert.equal(blocked.window[OFF], true);
  assert.equal(setup({blocked:true}).head.children.length,0);
});
test("only approved routes/production hosts; no tracking with private referrer, no footer or diagnostics", () => {
  for (const url of [base+"/grafik/",base+"/grafik/index.html",base+"/unknown/",
    "https://preview.netlify.app/", "http://sobaki-shukaki.army/", "https://sobaki-shukaki.army.evil.test/"]) {
    const s = setup({url, storage:new Map([[KEY,"granted"]])});
    assert.equal(s.head.children.length,0,url);
    assert.equal(s.panel,undefined,url);
  }
  let s = setup({previous:base+"/grafik/",storage:new Map([[KEY,"granted"]])});
  assert.equal(s.head.children.length,0);
  s = setup({footer:false,storage:new Map([[KEY,"granted"]])});
  assert.equal(s.head.children.length,0);
  s = setup({url:"http://localhost:8000/?analytics_debug=1"});
  assert.equal(s.head.children.length,0);
  assert.equal(s.logs.length,1);
  assert.equal(s.events().length,0);
});
test("donations route canonicalization and home-only lead events", () => {
  const s = setup({url:base+"/donaty/index.html?secret=1",storage:new Map([[KEY,"granted"]])});
  s.load(); s.emit("unit:contact-success"); s.emit("unit:gallery-open");
  assert.equal(s.events().length,1);
  assert.equal(s.events()[0][2].page_location,base+"/donaty/");
  s.location.pathname = "/grafik/"; s.click({copy:true});
  assert.equal(s.events().length,1);
});
test("public templates and confirmed form/gallery hooks are present", () => {
  const home=readFileSync(resolve(root,"index.html"),"utf8");
  assert.equal(home,readFileSync(resolve(root,"static-site.html"),"utf8"));
  for (const page of [home,readFileSync(resolve(root,"donaty/index.html"),"utf8")]) {
    assert.equal((page.match(/\/analytics\.js\?v=ga4-v1/g)||[]).length,1);
    assert(page.includes('name="referrer" content="no-referrer"'));
    assert(page.includes('/assets/analytics-consent.css'));
    assert(!page.includes("googletagmanager.com/gtag/js"));
  }
  assert.match(home,/if \(response\.ok && data && data\.ok === true\) \{[\s\S]*?unit:contact-success[^\n]*\n\s*\} else if/);
  const gallery=readFileSync(resolve(root,"assets/gallery/gallery.js"),"utf8");
  assert.match(gallery,/dlg\.showModal\(\);document\.dispatchEvent\(new Event\('unit:gallery-open'\)\)/);
});
