import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../assets/styles.css", import.meta.url), "utf8");
const js = fs.readFileSync(new URL("../assets/app.js", import.meta.url), "utf8");

assert.match(html, /lang="en"/);
assert.match(html, /id="languageSelect"/);
assert.match(html, /id="requestGrid"/);
assert.match(css, /\[dir="rtl"\]/);
assert.doesNotMatch(js, /—/, "User-facing copy must not contain an em dash");

const sandbox = {
  console,
  localStorage:{getItem:() => null,setItem:() => {}},
  document:{
    documentElement:{},
    createElement:() => ({value:"",textContent:""}),
    querySelector:() => ({
      addEventListener:() => {},
      value:"",
      textContent:"",
      hidden:false,
      dataset:{},
      style:{},
      options:[],
      placeholder:"",
      classList:{add:() => {},remove:() => {}},
      set innerHTML(value) { this._innerHTML = value; },
      get innerHTML() { return this._innerHTML || ""; },
      append:() => {},
      querySelectorAll:() => []
    }),
    querySelectorAll:() => []
  },
  module:{exports:{}}
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(js, sandbox, {filename:"app.js"});
const {translations, countries, profileTypes, services, petTypes, demoRequests, offerTotal} = sandbox.module.exports;

const englishKeys = Object.keys(translations.en).sort();
for (const language of ["hu","ar"]) {
  assert.deepEqual(Object.keys(translations[language]).sort(), englishKeys, `${language} translation keys must match English`);
  for (const key of englishKeys) assert.ok(translations[language][key].trim(), `${language}.${key} is empty`);
}
assert.equal(profileTypes.length, 7);
assert.ok(countries.some(([code]) => code === "HU"));
assert.ok(services.some(([id]) => id === "vaccination"));
assert.ok(petTypes.some(([id]) => id === "dog"));
assert.ok(demoRequests.length >= 6);
assert.ok(demoRequests.every(request => request.demo === true));
assert.ok(demoRequests.every(request => request.country === "HU"));
assert.equal(offerTotal({base:11900,extras:0,medicine:2000,travel:1000}), 14900);
for (const request of demoRequests) {
  assert.ok(request.budgetMax >= request.budgetMin);
  for (const offer of request.offers) assert.ok(offerTotal(offer) > 0);
}
console.log(`Validated ${englishKeys.length} translation keys, ${profileTypes.length} profile types and ${demoRequests.length} demo requests.`);
