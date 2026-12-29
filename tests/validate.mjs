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
assert.equal((schema.match(/create or replace function public\.submit_offer\(/g) || []).length, 1);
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
  setTimeout,
  clearTimeout,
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
  offerTotal, isBackendConfigured, backendMode, profileCompletion, validateReview, averageRating,
  hungarianCities, hungarianCounties, cityCounty, hungarianCoords, detectCountry, nearestHungarianPlace, distanceKm, countyForCity,
  oauthLinkVerdict, oauthErrorKey, isNetworkError, clientUuid, retryNetwork, setProfile, ownerProfile, providerProfile, providerProfiles, allProfiles, roleServices, requestMatchesProfile, requestMatchesMyProfiles, matchingRoleTypes
} = sandbox.module.exports;

const englishKeys = Object.keys(translations.en).sort();
for (const language of ["hu","ar"]) {
  assert.deepEqual(Object.keys(translations[language]).sort(), englishKeys, `${language} translation keys must match English`);
  for (const key of englishKeys) assert.ok(translations[language][key].trim(), `${language}.${key} is empty`);
}
assert.equal(profileTypes.length, 8);
assert.ok(profileTypes.some(([id]) => id === "center"));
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

for (const file of ["db/schema.sql","db/migrations/0001_initial.sql","db/migrations/0002_reviews_bookings.sql","db/migrations/0003_state_machine.sql","db/migrations/0004_offer_terms.sql","db/migrations/0005_region.sql","docs/migrations/0005_region_hosted.sql","db/seeds.sql","server/src/server.mjs","compose.yaml",".env.example","docs/SELF_HOSTING.md","docs/DATABASE.md","docs/API.md","docs/DEPLOYMENT.md","docs/BACKUP_RESTORE.md","docs/SECURITY.md"]) {
  assert.ok(fs.existsSync(new URL(`../${file}`, import.meta.url)), `${file} must exist`);
}
const portableSql = fs.readFileSync(new URL("../db/migrations/0001_initial.sql", import.meta.url), "utf8");
assert.match(portableSql, /create table if not exists users/);
assert.doesNotMatch(portableSql, /auth\.users/);

// Country, county or region, city: data, detection, manual choice and search filters.
assert.equal(hungarianCounties.length, 20, "19 counties plus Budapest");
assert.ok(hungarianCounties.includes("Budapest") && hungarianCounties.includes("Pest") && hungarianCounties.includes("Hajdú-Bihar"));
assert.equal(new Set(hungarianCounties).size, 20);
for (const city of hungarianCities) {
  assert.ok(cityCounty[city] && hungarianCounties.includes(cityCounty[city]), `${city} has a valid county`);
  assert.ok(Array.isArray(hungarianCoords[city]) && hungarianCoords[city].length === 2, `${city} has coordinates`);
  const [lat, lng] = hungarianCoords[city];
  assert.ok(lat > 45.5 && lat < 48.7 && lng > 16 && lng < 23, `${city} coordinates are inside Hungary`);
}
assert.equal(hungarianCities.length, 48);
assert.equal(cityCounty["Budapest"], "Budapest");
assert.equal(cityCounty["Debrecen"], "Hajdú-Bihar");
assert.equal(countyForCity("Szeged"), "Csongrád-Csanád");
assert.equal(countyForCity("Unknown Town"), "");
assert.equal(detectCountry({timezone:"Europe/Budapest", language:"en-US"}), "HU", "timezone wins over interface language");
assert.equal(detectCountry({timezone:"Europe/Vienna", language:"en-US"}), "AT");
assert.equal(detectCountry({timezone:"America/New_York", language:"ar"}), "US");
assert.equal(detectCountry({timezone:"", language:"hu-HU"}), "HU", "language fallback when timezone is unknown");
assert.equal(detectCountry({timezone:"Mars/Olympus", language:"de-DE"}), "DE");
assert.equal(detectCountry({timezone:"", language:""}), "HU", "safe default");
assert.equal(detectCountry(undefined), "HU");
assert.equal(detectCountry({timezone:"Europe/London", language:"ar"}), "GB");
const nearBudapest = nearestHungarianPlace(47.5, 19.04);
assert.equal(nearBudapest.city, "Budapest");
assert.equal(nearBudapest.region, "Budapest");
assert.ok(nearBudapest.km <= 5);
const nearDebrecen = nearestHungarianPlace(47.53, 21.62);
assert.equal(nearDebrecen.city, "Debrecen");
assert.equal(nearDebrecen.region, "Hajdú-Bihar");
assert.ok(distanceKm([47.4979,19.0402],[47.5316,21.6273]) > 190 && distanceKm([47.4979,19.0402],[47.5316,21.6273]) < 250);
for (const key of ["county","countyPlaceholder","allCounties","useMyLocation","locationFound","locationDenied","locationUnavailable","locationFar","nearestFirst","oauthOr","continueGoogle","continueApple","oauthGoogleOff","oauthAppleOff","oauthFailed","oauthCancelled","oauthProfilePrompt"]) {
  for (const code of ["en","hu","ar"]) assert.ok(translations[code][key] && translations[code][key].trim(), `${code}.${key} exists`);
}
assert.equal((html.match(/data-oauth="google"/g) || []).length, 1);
assert.equal((html.match(/data-oauth="apple"/g) || []).length, 1);
for (const id of ["heroCounty","heroCountyField","filterCounty","filterCountyText","filterCountyTextField","profileCounty","profileCountyText","requestCounty","requestCountyText","useMyLocation","oauthButtons","oauthStatus"]) {
  assert.ok(html.includes(`id="${id}"`), `index.html has #${id}`);
}
assert.match(html, /<option value="nearest" data-i18n="nearestFirst">/, "sort has nearest first");
assert.match(js, /signInWithOAuth\(\{provider, options:\{redirectTo:SITE_URL\}\}\)/, "OAuth uses the real Supabase redirect to the live site");
assert.match(js, /\/auth\/v1\/settings/, "provider state is read from Supabase settings");
assert.match(js, /oauthGoogleOff/, "honest Google not-enabled message");
assert.match(js, /oauthAppleOff/, "honest Apple not-enabled message");
assert.match(js, /navigator\.geolocation\.getCurrentPosition/, "location only requested on tap");
assert.doesNotMatch(js, /watchPosition/, "no background location tracking");
assert.match(js, /pawbid-country/, "manual country choice is remembered");
assert.match(css, /\.oauth-button/);
assert.match(css, /\.location-row/);
for (const needle of ["region text","latitude numeric(9,6) check (latitude is null or latitude between -90 and 90)","longitude numeric(9,6) check (longitude is null or longitude between -180 and 180)","region text check (region is null or char_length(region) <= 120)"]) {
  assert.ok(schema.includes(needle), `hosted schema includes ${needle}`);
  assert.ok(portableSchema.includes(needle), `portable schema includes ${needle}`);
}
const hostedView = schema.slice(schema.indexOf("create or replace view public.public_profiles"), schema.indexOf("create or replace view public.public_profiles") + 700);
assert.match(hostedView, /region/, "public_profiles exposes region");
const hostedMigration = fs.readFileSync(new URL("../docs/migrations/0005_region_hosted.sql", import.meta.url), "utf8");
assert.match(hostedMigration, /add column if not exists region text/);
assert.match(hostedMigration, /add column if not exists latitude/);
assert.match(hostedMigration, /add column if not exists longitude/);
assert.match(hostedMigration, /drop view if exists public\.public_profiles/);
for (const needle of ["cities_latitude_range","cities_longitude_range","profiles_region_len","requests_region_len"]) assert.ok(hostedMigration.includes(needle), `hosted migration includes ${needle}`);
assert.equal((hostedMigration.match(/\('HU','[^']+','[^']+',-?[0-9.]+,-?[0-9.]+\)/g) || []).length, 96, "48 cities updated and inserted for Hungary");
const portableMigration = fs.readFileSync(new URL("../db/migrations/0005_region.sql", import.meta.url), "utf8");
assert.match(portableMigration, /add column if not exists region text/);
assert.doesNotMatch(portableMigration, /auth\.users|row level security/);
for (const needle of ["Google Cloud Console","Apple Developer","Services ID","https://iwozmbzwyeccmcjhwrxh.supabase.co/auth/v1/callback","https://wael-aljamal.github.io/pawbid-hungary/**","0005_region_hosted.sql","Never ask for or paste"]) {
  assert.ok(setup.includes(needle), `setup docs include ${needle}`);
}
assert.match(js, /region:cleanText\(profile\.region\) \|\| null/, "profile sync sends region");
assert.match(js, /region:cleanText\(request\.region\) \|\| null/, "request sync sends region");
assert.match(js, /function requestRegion\(request\)/, "older Hungarian requests resolve their county from the city");

// Account linking and sign-in methods
const linkingKeys = ["signInMethods","methodEmail","methodGoogle","methodApple","linkedBadge","verifiedBadge","unverifiedBadge","linkGoogle","linkApple","linkNote","linkNeedsVerifiedEmail","linkNotEnabled","linkAlreadyLinked","linkFailed","linkSuccess","oauthExistingUnverified","oauthProviderUnverified","oauthEmailExists","oauthLinkBlocked"];
for (const key of linkingKeys) {
  for (const code of ["en","hu","ar"]) assert.ok(translations[code][key] && translations[code][key].trim(), `${code}.${key} exists`);
  assert.ok(englishKeys.includes(key), `${key} is in the English key set`);
}
for (const id of ["dashboardSignIn","authAlert"]) assert.ok(html.includes(`id="${id}"`), `index.html has #${id}`);
assert.ok((html.match(/data-dialog-error/g) || []).length >= 2, "profile and request dialogs have an inline error slot");
assert.match(js, /linkIdentity\(\{provider, options:\{redirectTo:SITE_URL\}\}\)/, "linking uses Supabase linkIdentity with the live site redirect");
assert.match(js, /function oauthLinkVerdict\(/, "client guard decides whether a provider return may stay signed in");
assert.match(js, /oauthGuardBlocked/, "unverified link sessions are signed out before any write");
assert.match(js, /pawbid-link-return/, "link return is tracked separately from sign-in");
assert.match(js, /renderSignInMethods\(\)/, "dashboard renders sign-in methods");
assert.match(css, /\.sign-in-method/);
assert.match(css, /\.auth-alert/);
assert.match(css, /\.form-error/);
assert.match(html, /class="mobile-nav"/, "narrow screens keep a reachable menu");
assert.match(css, /\.mobile-nav:not\(\[open\]\) nav\{display:none\}/, "closed mobile menu is not laid out off screen");
const now = Date.now();
const iso = ms => new Date(ms).toISOString();
const emailId = (verified, created) => ({ provider: "email", identity_data: { email: "wael619g@gmail.com", email_verified: verified }, created_at: iso(created) });
const extId = (provider, verified, created) => ({ provider, identity_data: { email: "wael619g@gmail.com", email_verified: verified }, created_at: iso(created) });
const baseUser = (confirmed, created) => ({ id: "u1", email: "wael619g@gmail.com", email_confirmed_at: confirmed ? iso(created) : null, created_at: iso(created) });
assert.equal(oauthLinkVerdict("google", baseUser(true, now - 9e6), [emailId(true, now - 9e6), extId("google", true, now)]), "linked", "verified password account plus verified Google same email links");
assert.equal(oauthLinkVerdict("apple", baseUser(true, now - 9e6), [emailId(true, now - 9e6), extId("apple", true, now)]), "linked", "verified password account plus verified Apple same email links");
assert.equal(oauthLinkVerdict("google", baseUser(false, now - 9e6), [emailId(false, now - 9e6), extId("google", true, now)]), "existing-unverified", "unverified existing email is never auto-linked");
assert.equal(oauthLinkVerdict("google", baseUser(false, now - 9e6), [extId("google", true, now)]), "existing-unverified", "provider identity added long after an unconfirmed account without email identity is not auto-linked");
assert.equal(oauthLinkVerdict("google", baseUser(true, now - 9e6), [emailId(true, now - 9e6), extId("google", false, now)]), "provider-unverified", "unverified provider email is never auto-linked");
assert.equal(oauthLinkVerdict("google", baseUser(false, now), [extId("google", true, now)]), "linked", "fresh provider-only account is a normal new account");
assert.equal(oauthLinkVerdict("google", baseUser(true, now), [emailId(true, now)]), "none", "no provider identity means nothing to guard");
assert.equal(oauthErrorKey("provider_email_needs_verification"), "oauthProviderUnverified");
assert.equal(oauthErrorKey("email_exists"), "oauthEmailExists");
assert.equal(oauthErrorKey("identity_already_exists"), "linkAlreadyLinked");
assert.equal(oauthErrorKey("manual_linking_disabled"), "linkNotEnabled");
assert.equal(oauthErrorKey("", "Error creating identity"), "oauthLinkBlocked");
assert.equal(oauthErrorKey("", "Existing email is not verified"), "oauthLinkBlocked");
assert.equal(oauthErrorKey("", "Unverified email with google. A confirmation email has been sent"), "oauthProviderUnverified");
assert.equal(oauthErrorKey("", "User denied access", "access_denied"), "oauthCancelled");
assert.equal(oauthErrorKey("", "Something odd"), "oauthFailed");
for (const needle of ["## 3d. Account linking and sign-in methods","Allow manual linking","Confirm email stays ON","privaterelay.appleid.com","0006_identity_link_guard_hosted.sql","provider_email_needs_verification","GOTRUE_EXPERIMENTAL_REJECT_UNVERIFIED_EMAIL_IN_USE_ENABLED"]) {
  assert.ok(setup.includes(needle), `setup docs include ${needle}`);
}
const migration0006 = fs.readFileSync(new URL("../docs/migrations/0006_identity_link_guard_hosted.sql", import.meta.url), "utf8");
for (const needle of ["security definer","set search_path = ''","before insert on auth.identities","PAWBID_PROVIDER_EMAIL_UNVERIFIED","PAWBID_EXISTING_EMAIL_UNVERIFIED","errcode = 'PT422'","drop trigger if exists"]) assert.ok(migration0006.includes(needle), `0006 includes ${needle}`);
assert.doesNotMatch(migration0006, /—/);
const database = fs.readFileSync(new URL("../docs/DATABASE.md", import.meta.url), "utf8");
assert.ok(database.includes("Account linking and sign-in methods"));
const api = fs.readFileSync(new URL("../docs/API.md", import.meta.url), "utf8");
assert.ok(api.includes("canAutoLinkAccount"));
const portableLogic = fs.readFileSync(new URL("../server/src/logic.mjs", import.meta.url), "utf8");
assert.match(portableLogic, /export function canAutoLinkAccount/);

// Dual profiles and reliable writes
for (const key of ["syncUncertain","addOwnerProfile","addProviderProfile","editProfile","dualProfileNote"]) {
  for (const code of ["en","hu","ar"]) assert.ok(translations[code][key]?.trim(), `${code}.${key} exists`);
}
assert.doesNotMatch(translations.en.syncFailed, /Nothing was stored/, "network copy never falsely claims nothing stored");
assert.equal(isNetworkError(new TypeError("Failed to fetch")), true);
assert.equal(isNetworkError(new Error("permission denied")), false);
assert.match(clientUuid(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
let attempts = 0;
const recovered = await retryNetwork(async () => { attempts++; throw new TypeError("Failed to fetch"); }, async () => ({id:"landed"}));
assert.equal(recovered.id, "landed", "lost response reconciles to committed row");
assert.equal(attempts, 1, "reconciled write is not repeated");
attempts = 0;
const retried = await retryNetwork(async () => { attempts++; if (attempts < 3) throw new TypeError("Failed to fetch"); return "ok"; }, async () => null);
assert.equal(retried, "ok");
assert.equal(attempts, 3);
await assert.rejects(() => retryNetwork(async () => { throw new Error("permission denied"); }), /permission denied/);
setProfile({...completeOwner});
setProfile({...completeProvider});
assert.equal(ownerProfile().type, "owner", "provider profile does not replace owner");
assert.equal(providerProfile().type, "vet", "owner profile does not replace provider");
assert.equal(allProfiles().length, 2, "one account holds owner and provider profiles");
for (const needle of ["function public.my_profiles", "auth.uid() = provider_user_id", "status in ('submitted','declined','withdrawn')", "grant insert (id, owner_profile_id", "grant insert (id, booking_id", "grant insert (id, owner_profile_id, owner_user_id, name"]) {
  assert.ok(schema.includes(needle), `canonical schema includes ${needle}`);
}
const migration0007 = fs.readFileSync(new URL("../docs/migrations/0007_dual_profiles_reliable_writes_hosted.sql", import.meta.url), "utf8");
for (const needle of ["my_profiles", "offers_public_read", "status = 'submitted'", "revoke insert, update, delete", "grant insert (id, owner_profile_id", "grant insert (id, booking_id"]) assert.ok(migration0007.includes(needle), `0007 includes ${needle}`);
assert.doesNotMatch(migration0007, /—/);
assert.match(js, /rpc\("my_profiles"\)/, "client loads every profile");
assert.match(js, /Promise\.allSettled/, "one failed read does not blank other collections");
assert.match(js, /request\.remoteId = id/, "request write carries a stable reconciliation id");
assert.doesNotMatch(js, /\.upsert\(payload,\{onConflict:"user_id,profile_type"\}\)/, "profile update does not rewrite protected identity columns");
const serverSource = fs.readFileSync(new URL("../server/src/server.mjs", import.meta.url), "utf8");
assert.match(serverSource, /o\.provider_user_id=\$2 or r\.owner_user_id=\$2/, "portable decided offers stay visible to participants");
assert.match(serverSource, /status in \('submitted','declined','withdrawn'\)/, "portable offer resubmission reopens decided offer");
console.log(`Validated ${englishKeys.length} translation keys, ${profileTypes.length} profile types, ${demoRequests.length} demo requests, minimum-profile gates, reviews, portable API mode and public config safety.`);

// Multi-role center accounts, profile-save confirmation via RPC, notifications.
assert.doesNotMatch(js, /from\("profiles"\)\.select/, "profile save confirmation must not direct-SELECT profiles (revoked by 0007)");
assert.match(js, /rpc\("my_profiles"\)/, "profile confirmation uses my_profiles RPC");
assert.match(html, /id="authRoles"/, "joining-as is multi-select");
assert.match(html, /id="filterMine"/, "matches-my-profiles filter exists");
assert.match(html, /id="dashboardNotifications"/, "notification center exists");
assert.ok(roleServices.center.includes("walking") && roleServices.center.includes("vaccination"));
setProfile({type:"center",name:"Center",country:"HU",city:"Budapest",region:"Budapest"});
setProfile({type:"walker",name:"Walker",country:"HU",city:"Budapest",region:"Budapest"});
setProfile({type:"vet",name:"Vet",country:"HU",city:"Debrecen",region:"Hajdú-Bihar"});
assert.equal(providerProfiles().length, 3, "one account holds center, walker and vet profiles");
assert.equal(requestMatchesProfile({service:"walking",country:"HU",city:"Budapest",region:"Budapest"}, {type:"walker",country:"HU",city:"Budapest",region:"Budapest"}), true);
assert.equal(requestMatchesProfile({service:"vaccination",country:"HU",city:"Budapest",region:"Budapest"}, {type:"walker",country:"HU",city:"Budapest",region:"Budapest"}), false);
assert.equal(requestMatchesMyProfiles({service:"walking",country:"HU",city:"Budapest",region:"Budapest"}), true);
assert.ok(matchingRoleTypes({service:"walking",country:"HU",city:"Budapest",region:"Budapest"}).includes("center"));
const migration0008 = fs.readFileSync(new URL("../docs/migrations/0008_multi_role_center_notifications_hosted.sql", import.meta.url), "utf8");
for (const needle of ["'center'","public.notifications","pawbid_notify_matching_providers","function public.my_notifications","function public.mark_notifications_read","function public.submit_offer_as","pawbid_role_serves"]) {
  assert.ok(migration0008.includes(needle), `migration 0008 includes ${needle}`);
  assert.ok(schema.includes(needle), `hosted canonical schema includes ${needle}`);
}

// Migration 0009 matches the live corrected schema.
const migration0009 = fs.readFileSync(new URL("../docs/migrations/0009_center_links_hosted.sql", import.meta.url), "utf8");
for (const needle of ["center_profile_id uuid references public.profiles(id)", "function public.pawbid_profiles_guard()", "new.profile_type in ('center','owner')", "c.user_id = new.user_id and c.profile_type = 'center'", "grant select (center_profile_id) on public.profiles to authenticated", "grant insert (center_profile_id) on public.profiles to authenticated", "grant update (center_profile_id) on public.profiles to authenticated", "create view public.public_profiles", "created_at, updated_at, center_profile_id"]) {
  assert.ok(migration0009.includes(needle), `migration 0009 includes ${needle}`);
}
assert.doesNotMatch(migration0009, /create or replace function public\.pawbid_profiles_center_guard/, "0009 uses the single pawbid_profiles_guard");
for (const phantom of ["is_admin", "badge_status", "is_demo"]) {
  assert.doesNotMatch(migration0009.replace(/--[^\n]*/g, ""), new RegExp(phantom), `0009 does not reference live-absent ${phantom}`);
  assert.doesNotMatch(schema.replace(/--[^\n]*/g, ""), new RegExp(phantom), `hosted schema does not reference live-absent ${phantom}`);
}
assert.ok(schema.includes("created_at, updated_at, center_profile_id"), "hosted public_profiles exposes center_profile_id last, as live");
assert.doesNotMatch(schema, /pawbid_profiles_center_guard/, "hosted schema uses the single pawbid_profiles_guard");
// Two-account end-to-end coverage and portable 0006 upgrade parity.
const hostedE2e = fs.readFileSync(new URL("./hosted_e2e_flow.sh", import.meta.url), "utf8");
for (const needle of ["submit_offer_as", "decline_offer", "accept_offer", "confirm_booking", "complete_booking", "my_notifications", "mark_notifications_read", "docs/schema.sql"]) {
  assert.ok(hostedE2e.includes(needle), `hosted end-to-end script covers ${needle}`);
}
assert.ok(js.includes("type === \"center\" ? -1 : profileTypes.findIndex"), "pending roles create the center profile before its specialists");
const portable0006 = fs.readFileSync(new URL("../db/migrations/0006_centers.sql", import.meta.url), "utf8");
for (const needle of ["alter table profiles add column if not exists center_profile_id uuid references profiles(id) on delete set null", "create index if not exists profiles_center_idx on profiles(center_profile_id)", "function pawbid_profiles_guard()", "create trigger pawbid_notify_matching_providers"]) {
  assert.ok(portable0006.includes(needle), `portable 0006 includes ${needle}`);
}
assert.ok(portableSchema.includes("center_profile_id uuid references profiles(id) on delete set null"), "portable schema carries the center link column");
console.log("Validated two-account end-to-end scripts and portable 0006 upgrade parity.");
