import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../assets/styles.css", import.meta.url), "utf8");
const js = fs.readFileSync(new URL("../assets/app.js", import.meta.url), "utf8");
const config = fs.readFileSync(new URL("../assets/config.js", import.meta.url), "utf8");
const schema = fs.readFileSync(new URL("../docs/schema.sql", import.meta.url), "utf8");
const setup = fs.readFileSync(new URL("../docs/SUPABASE_SETUP.md", import.meta.url), "utf8");
const portableSchema = fs.readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");

assert.match(html, /lang="en"/);
assert.match(html, /id="languageSelect"/);
assert.match(html, /id="requestGrid"/);
assert.match(html, /id="authDialog"/);
assert.match(html, /id="reviewForm"/);
assert.match(html, /id="profileChecklist"/);
assert.match(html, /assets\/config\.js/);
assert.match(html, /@supabase\/supabase-js/);
assert.match(css, /\[dir="rtl"\]/);
assert.match(css, /\.review-card/);
assert.match(css, /\.profile-progress/);
assert.doesNotMatch(js + html, /—/, "User-facing copy must not contain an em dash");
assert.match(config, /apiBaseUrl:\s*""/);
assert.match(config, /supabaseUrl:\s*"https:\/\/iwozmbzwyeccmcjhwrxh\.supabase\.co"/);
assert.match(config, /sb_publishable_/);
assert.doesNotMatch(config, /service[_-]?role\w*\s*[:=]\s*["'][^"']+/i);
assert.doesNotMatch(config, /eyJ[A-Za-z0-9_-]{20,}/, "Config must not contain a legacy JWT key");
assert.match(schema, /references auth\.users\(id\)/);
assert.match(schema, /unique \(user_id, profile_type\)/);
assert.match(schema, /enable row level security/);
assert.match(schema, /minimum_complete = true/);
assert.match(schema, /rating between 1 and 5/);
assert.match(schema, /reviews_insert_own/);
assert.match(setup, /Never put the service-role key/);
for (const needle of ["public.reports","public_profiles","care_instructions","cancellation_terms text not null","reviews_one_per_booking_reviewer","function public.accept_offer","function public.submit_offer","function public.save_care_instructions","agree payment directly","grant select, insert on public.reports"]) {
  assert.ok(schema.includes(needle), `hosted canonical schema includes ${needle}`);
}
assert.equal((schema.match(/create or replace function public\.submit_offer/g) || []).length, 1);
assert.equal((schema.match(/create or replace function public\.pawbid_offers_guard/g) || []).length, 1);
assert.match(setup, /Test reset from scratch/);
assert.match(setup, /Do not run `docs\/migrations\/\*`/);
for (const needle of ["create table if not exists users","create table if not exists sessions","create table if not exists reports","care_instructions","cancellation_terms text not null","reviews_one_per_booking_reviewer","agree payment directly","insert into countries"]) {
  assert.ok(portableSchema.includes(needle), `portable canonical schema includes ${needle}`);
}
assert.doesNotMatch(portableSchema, /auth\.users|enable row level security/);

function elementStub() {
  return {
    addEventListener:() => {},
    value:"",
    textContent:"",
    hidden:false,
    dataset:{},
    style:{},
    options:[],
    placeholder:"",
    open:false,
    classList:{add:() => {},remove:() => {},toggle:() => {}},
    set innerHTML(value) { this._innerHTML = value; },
    get innerHTML() { return this._innerHTML || ""; },
    append:() => {},
    querySelector:() => elementStub(),
    querySelectorAll:() => [],
    setAttribute:() => {},
    scrollIntoView:() => {},
    close:() => {},
    showModal:() => {},
    reset:() => {}
  };
}
const sandbox = {
  console,
  localStorage:{getItem:() => null,setItem:() => {}},
  document:{
    documentElement:{},
    createElement:() => ({value:"",textContent:""}),
    querySelector:() => elementStub(),
    querySelectorAll:() => []
  },
  module:{exports:{}}
};
sandbox.window = sandbox;
sandbox.window.PAWBID_CONFIG = {apiBaseUrl:"",supabaseUrl:"",supabaseAnonKey:""};
vm.createContext(sandbox);
vm.runInContext(js, sandbox, {filename:"app.js"});
const {
  translations, countries, profileTypes, services, petTypes, demoRequests, demoReviews,
  offerTotal, isBackendConfigured, backendMode, profileCompletion, validateReview, averageRating
} = sandbox.module.exports;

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
assert.ok(demoReviews.every(review => review.demo === true));
assert.equal(offerTotal({base:11900,extras:0,medicine:2000,travel:1000}), 14900);
for (const request of demoRequests) {
  assert.ok(request.budgetMax >= request.budgetMin);
  for (const offer of request.offers) {
    assert.ok(offerTotal(offer) > 0);
    for (const code of ["en","hu","ar"]) assert.ok(offer.cancellation[code] && offer.cancellation[code].length >= 10, `demo offer cancellation in ${code}`);
  }
}
for (const key of ["paymentNote","cancellationTerms","cancellationTermsPlaceholder","cancellationNotStated"]) {
  for (const code of ["en","hu","ar"]) assert.ok(translations[code][key] && translations[code][key].trim(), `${code}.${key} exists`);
}
assert.doesNotMatch(js + html, /Verified identity|Profiles with proof|credentials stay visible|Reviews after real care/, "no unverified credential or review claims");
assert.doesNotMatch(js + html, /★★★★★/, "no five star hero claim without real reviews");
assert.match(js, /name="cancellation"[^>]*required/, "offer form requires cancellation terms");
assert.match(js, /p_cancellation_terms:offer\.cancellation/, "hosted offer RPC sends cancellation terms");

assert.equal(isBackendConfigured({apiBaseUrl:"",supabaseUrl:"",supabaseAnonKey:""}), false);
assert.equal(backendMode({apiBaseUrl:"https://api.example.com",supabaseUrl:"https://example.supabase.co",supabaseAnonKey:"public-key-for-test-only"}), "api");
assert.equal(backendMode({apiBaseUrl:"",supabaseUrl:"https://example.supabase.co",supabaseAnonKey:"public-key-for-test-only"}), "supabase");
assert.equal(backendMode({apiBaseUrl:"",supabaseUrl:"",supabaseAnonKey:""}), "demo");

const completeOwner = {
  type:"owner",name:"Test Owner",country:"HU",city:"Budapest",languages:"English, Magyar",
  services:"Vaccination, grooming",about:"I want calm, transparent care for my pet in Budapest.",
  petName:"Mokka",petType:"dog",petAge:4,petWeight:14,petTemperament:"Friendly and calm"
};
assert.equal(profileCompletion(completeOwner,"owner").complete, true);
assert.equal(profileCompletion(completeOwner,"owner").percent, 100);
assert.equal(profileCompletion({...completeOwner,petWeight:""},"owner").complete, false);
assert.ok(profileCompletion({...completeOwner,about:"short"},"owner").missing.includes("checkAbout"));
assert.equal(profileCompletion({...completeOwner,type:"vet"},"owner").complete, false);

const completeProvider = {
  type:"vet",name:"Dr Test",country:"HU",city:"Debrecen",languages:"Magyar, English",
  services:"Vaccination, examination",about:"Experienced veterinarian offering transparent home visits.",experience:9
};
assert.equal(profileCompletion(completeProvider,"provider").complete, true);
assert.equal(profileCompletion({...completeProvider,experience:""},"provider").complete, false);
assert.equal(profileCompletion({...completeProvider,type:"owner"},"provider").complete, false);

assert.equal(validateReview({reviewerName:"Owner",providerName:"Dr Test",rating:5,title:"Great care",body:"Clear price, calm handling and excellent communication."}), true);
assert.equal(validateReview({reviewerName:"Owner",providerName:"Dr Test",rating:6,title:"Great care",body:"Clear price, calm handling and excellent communication."}), false);
assert.equal(validateReview({reviewerName:"Owner",providerName:"Dr Test",rating:5,title:"Great",body:"Too short"}), false);
assert.equal(averageRating([{rating:5},{rating:4},{rating:4}]), 4.3);
assert.equal(averageRating([]), 0);

for (const file of ["db/schema.sql","db/migrations/0001_initial.sql","db/migrations/0002_reviews_bookings.sql","db/migrations/0003_state_machine.sql","db/migrations/0004_offer_terms.sql","db/seeds.sql","server/src/server.mjs","compose.yaml",".env.example","docs/SELF_HOSTING.md","docs/DATABASE.md","docs/API.md","docs/DEPLOYMENT.md","docs/BACKUP_RESTORE.md","docs/SECURITY.md"]) {
  assert.ok(fs.existsSync(new URL(`../${file}`, import.meta.url)), `${file} must exist`);
}
const portableSql = fs.readFileSync(new URL("../db/migrations/0001_initial.sql", import.meta.url), "utf8");
assert.match(portableSql, /create table if not exists users/);
assert.doesNotMatch(portableSql, /auth\.users/);

console.log(`Validated ${englishKeys.length} translation keys, ${profileTypes.length} profile types, ${demoRequests.length} demo requests, minimum-profile gates, reviews, portable API mode and public config safety.`);
