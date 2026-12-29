// Integration tests for the portable API. They need a real PostgreSQL database:
//   DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/pawbid_it npm test
// Without DATABASE_URL the suite is skipped so `npm test` still works offline.
import test from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(here, "..");
const databaseUrl = process.env.DATABASE_URL || "";
const run = Boolean(databaseUrl);
const PORT = Number(process.env.TEST_PORT || 18092);
const BASE = `http://127.0.0.1:${PORT}`;
const JWT_SECRET = "integration-test-secret-with-32-chars!!";

let child;
async function call(method, urlPath, body, token, raw) {
  const headers = { "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(BASE + urlPath, {
    method, headers,
    body: raw !== undefined ? raw : (body === undefined ? undefined : JSON.stringify(body))
  });
  const text = await res.text();
  let json = {};
  try { json = text ? JSON.parse(text) : {}; } catch { json = { raw: text }; }
  return { status: res.status, body: json };
}

test("portable API state machine (integration)", { skip: run ? false : "DATABASE_URL not set" }, async (t) => {
  execFileSync("node", ["src/migrate.mjs"], { cwd: serverDir, env: { ...process.env, DATABASE_URL: databaseUrl } });
  execFileSync("node", ["src/seed.mjs"], { cwd: serverDir, env: { ...process.env, DATABASE_URL: databaseUrl } });
  child = spawn("node", ["src/server.mjs"], {
    cwd: serverDir,
    env: { ...process.env, DATABASE_URL: databaseUrl, JWT_SECRET, PORT: String(PORT), CORS_ORIGINS: "http://localhost:8000" },
    stdio: "ignore"
  });
  for (let i = 0; i < 40; i += 1) {
    try { const h = await call("GET", "/health"); if (h.status === 200) break; } catch {}
    await new Promise(r => setTimeout(r, 150));
  }
  t.after(() => { if (child) child.kill(); });

  const stamp = Date.now();
  const reg = async (name, password = "StrongPass-2026!") => {
    const r = await call("POST", "/api/auth/register", { email: `${name}${stamp}@example.com`, password });
    assert.equal(r.status, 201, `register ${name}: ${JSON.stringify(r.body)}`);
    return r.body.token;
  };
  const owner = await reg("owner");
  const vet = await reg("vet");
  const groomer = await reg("groomer");
  const outsider = await reg("outsider");

  await t.test("password length is enforced and duplicate email is rejected", async () => {
    const short = await call("POST", "/api/auth/register", { email: `short${stamp}@example.com`, password: "12345678" });
    assert.equal(short.status, 400);
    const dup = await call("POST", "/api/auth/register", { email: `owner${stamp}@example.com`, password: "StrongPass-2026!" });
    assert.equal(dup.status, 409);
  });

  await t.test("invalid JSON is a 400, not a 500", async () => {
    const bad = await call("POST", "/api/requests", undefined, owner, "{not json");
    assert.equal(bad.status, 400);
  });

  const ownerProfile = {
    type: "owner", name: "Test Owner", country: "HU", city: "Budapest", region: "Budapest", languages: "en, hu",
    services: "vaccination", about: "I have a friendly dog and need help with calm home care.",
    petName: "Mokka", petType: "dog", petAge: 3, petWeight: 12.5, petTemperament: "calm and friendly"
  };
  const vetProfile = {
    type: "vet", name: "Dr Test", country: "HU", city: "Budapest", languages: "en, hu",
    services: "vaccination, examination", experience: 5,
    about: "Licensed veterinarian with five years of home visit experience."
  };

  await t.test("server computes minimum_complete and ignores client verification fields", async () => {
    const unknown = await call("PUT", "/api/profiles/me", { ...ownerProfile, type: "wizard" }, owner);
    assert.equal(unknown.status, 400);
    const saved = await call("PUT", "/api/profiles/me", { ...ownerProfile, minimumComplete: false, verificationStatus: "verified" }, owner);
    assert.equal(saved.status, 200);
    assert.equal(saved.body.profile.minimumComplete, true);
    assert.equal(saved.body.profile.verificationStatus, "unverified");
    assert.equal(saved.body.profile.region, "Budapest", "county or region is saved with the profile");
    const vetSaved = await call("PUT", "/api/profiles/me", { ...vetProfile, verificationStatus: "verified", minimumComplete: true }, vet);
    assert.equal(vetSaved.body.profile.verificationStatus, "unverified");
    assert.equal(vetSaved.body.profile.minimumComplete, true);
  });

  await t.test("profile gate blocks incomplete providers", async () => {
    const blocked = await call("POST", "/api/offers", {
      requestId: "00000000-0000-0000-0000-000000000000", base: 1000, extras: 0, medicine: 0, travel: 0,
      note: "Incomplete provider should be blocked.", cancellation: "Free cancellation up to 24 hours before."
    }, outsider);
    assert.equal(blocked.status, 422);
    const groomerProfile = { ...vetProfile, type: "groomer", name: "Groom Two", services: "grooming", experience: 3, about: "Groomer with three years of experience and a calm salon." };
    const g = await call("PUT", "/api/profiles/me", groomerProfile, groomer);
    assert.equal(g.body.profile.minimumComplete, true);
    const o = await call("PUT", "/api/profiles/me", { ...groomerProfile, name: "Out Sider" }, outsider);
    assert.equal(o.body.profile.minimumComplete, true);
  });
  await t.test("public profile list hides pet details and incomplete profiles", async () => {
    const incomplete = await call("PUT", "/api/profiles/me", { type: "owner", name: "Half Done", country: "HU", city: "Budapest" }, outsider);
    assert.equal(incomplete.status, 200);
    assert.equal(incomplete.body.profile.minimumComplete, false);
    const list = await call("GET", "/api/profiles");
    assert.equal(list.status, 200);
    assert.ok(list.body.profiles.some(p => p.name === "Test Owner"), "complete profiles are listed");
    assert.ok(list.body.profiles.every(p => p.minimumComplete === true), "incomplete profiles are not listed");
    const ownerEntry = list.body.profiles.find(p => p.name === "Test Owner");
    assert.equal(ownerEntry.petName, undefined, "owner pet details are not public");
    assert.equal(ownerEntry.petTemperament, undefined);
    assert.equal(ownerEntry.petWeight, undefined);
    assert.ok(ownerEntry.about.length <= 600);
    const mine = await call("GET", "/api/profiles/me", undefined, owner);
    assert.equal(mine.body.profile.petName, "Mokka", "the owner still sees their own pet details");
  });

  let requestId;
  let offerA;
  let offerB;
  let bookingId;

  await t.test("owner posts a request that starts open", async () => {
    const created = await call("POST", "/api/requests", {
      title: "Vaccination for Mokka", details: "Annual vaccination, home visit preferred.", petName: "Mokka",
      petType: "dog", service: "vaccination", country: "HU", city: "Budapest", region: "Budapest", district: "XI",
      locationType: "home", budgetMin: 8000, budgetMax: 20000, status: "completed"
    }, owner);
    assert.equal(created.status, 201);
    assert.equal(created.body.request.status, "open");
    assert.equal(created.body.request.region, "Budapest", "region (county) is stored with the request");
    assert.equal(created.body.request.city, "Budapest");
    assert.equal(created.body.request.acceptedOfferId, null);
    assert.equal(created.body.request.date, "", "no preferred date stays empty");
    requestId = created.body.request.id;
    const dated = await call("POST", "/api/requests", {
      title: "Walk for Mokka", details: "One hour walk in the park, on lead.", petName: "Mokka",
      petType: "dog", service: "walking", country: "HU", city: "Budapest", locationType: "home",
      date: "2027-01-15", budgetMin: 3000, budgetMax: 6000
    }, owner);
    assert.equal(dated.status, 201);
    assert.equal(dated.body.request.date, "2027-01-15", "preferred date is returned as YYYY-MM-DD");
    const cancelledDated = await call("POST", `/api/requests/${dated.body.request.id}/cancel`, {}, owner);
    assert.equal(cancelledDated.status, 200);
  });

  await t.test("offers: checks and server-forced status", async () => {
    const missing = await call("POST", "/api/offers", { requestId: "00000000-0000-0000-0000-000000000000", base: 1000, extras: 0, medicine: 0, travel: 0, note: "Offer on missing request.", cancellation: "Free cancellation up to 24 hours before." }, vet);
    assert.equal(missing.status, 404);
    const own = await call("POST", "/api/offers", { requestId, base: 1000, extras: 0, medicine: 0, travel: 0, note: "Owner tries to offer on own request.", cancellation: "Free cancellation up to 24 hours before." }, owner);
    assert.notEqual(own.status, 201);
    const bad = await call("POST", "/api/offers", { requestId, base: 1000, extras: 0, medicine: 0, travel: 0, note: "no", cancellation: "Free cancellation up to 24 hours before." }, vet);
    assert.equal(bad.status, 400);
    const noCancellation = await call("POST", "/api/offers", { requestId, base: 1000, extras: 0, medicine: 0, travel: 0, note: "Offer without any cancellation terms." }, vet);
    assert.equal(noCancellation.status, 400);
    const shortCancellation = await call("POST", "/api/offers", { requestId, base: 1000, extras: 0, medicine: 0, travel: 0, note: "Offer with cancellation terms that are too short.", cancellation: "none" }, vet);
    assert.equal(shortCancellation.status, 400);
    const first = await call("POST", "/api/offers", { requestId, base: 12000, extras: 0, medicine: 2000, travel: 1000, note: "Vaccine included, home visit, calm handling.", cancellation: "Free cancellation up to 24 hours before.", status: "accepted" }, vet);
    assert.equal(first.status, 201);
    assert.equal(first.body.offer.status, "submitted");
    assert.equal(first.body.offer.total, 15000);
    assert.equal(first.body.offer.cancellation, "Free cancellation up to 24 hours before.");
    offerA = first.body.offer.id;
    const updated = await call("POST", "/api/offers", { requestId, base: 11000, extras: 0, medicine: 2000, travel: 1000, note: "Updated submitted offer with lower base fee.", cancellation: "Free rescheduling up to 12 hours before the visit." }, vet);
    assert.equal(updated.status, 201);
    assert.equal(updated.body.offer.total, 14000);
    assert.equal(updated.body.offer.cancellation, "Free rescheduling up to 12 hours before the visit.");
    const second = await call("POST", "/api/offers", { requestId, base: 13000, extras: 500, medicine: 2000, travel: 0, note: "Second provider offer, same day possible.", cancellation: "Free cancellation up to 24 hours before." }, groomer);
    assert.equal(second.status, 201);
    offerB = second.body.offer.id;
  });

  await t.test("reviews need a booking id and a completed booking", async () => {
    const noBooking = await call("POST", "/api/reviews", { reviewerName: "Fake", providerName: "Dr Test", rating: 5, title: "Great", body: "This review has no completed booking behind it." }, owner);
    assert.equal(noBooking.status, 400);
  });

  await t.test("accept is owner-only, single-use, and creates a pending booking", async () => {
    const byStranger = await call("POST", `/api/requests/${requestId}/accept`, { offerId: offerA }, outsider);
    assert.equal(byStranger.status, 404);
    const accepted = await call("POST", `/api/requests/${requestId}/accept`, { offerId: offerA }, owner);
    assert.equal(accepted.status, 200);
    const again = await call("POST", `/api/requests/${requestId}/accept`, { offerId: offerB }, owner);
    assert.equal(again.status, 409);
    const lateOffer = await call("POST", "/api/offers", { requestId, base: 5000, extras: 0, medicine: 0, travel: 0, note: "Third provider tries after accept.", cancellation: "Free cancellation up to 24 hours before." }, outsider);
    assert.equal(lateOffer.status, 409);
    const changed = await call("POST", "/api/offers", { requestId, base: 5000, extras: 0, medicine: 0, travel: 0, note: "Provider tries to rewrite accepted offer.", cancellation: "Free cancellation up to 24 hours before." }, vet);
    assert.equal(changed.status, 409);
    const offers = await call("GET", `/api/offers?requestId=${requestId}`);
    const statuses = Object.fromEntries(offers.body.offers.map(o => [o.id, o.status]));
    assert.equal(statuses[offerA], "accepted");
    assert.equal(statuses[offerB], undefined, "declined offers are not listed publicly");
    const bookings = await call("GET", "/api/bookings", undefined, owner);
    assert.equal(bookings.status, 200);
    assert.equal(bookings.body.bookings.length, 1);
    assert.equal(bookings.body.bookings[0].status, "pending_confirmation");
    assert.equal(bookings.body.bookings[0].acceptedTotal, 14000);
    bookingId = bookings.body.bookings[0].id;
    const notMine = await call("GET", "/api/bookings", undefined, outsider);
    assert.equal(notMine.body.bookings.length, 0);
  });

  await t.test("booking lifecycle and review rules", async () => {
    const pendingReview = await call("POST", "/api/reviews", { bookingId, reviewerName: "Test Owner", providerName: "Dr Test", rating: 5, title: "Too early", body: "Review while the booking is only pending confirmation." }, owner);
    assert.equal(pendingReview.status, 409);
    const early = await call("POST", `/api/bookings/${bookingId}/complete`, {}, owner);
    assert.equal(early.status, 409);
    const strangerConfirm = await call("POST", `/api/bookings/${bookingId}/confirm`, {}, outsider);
    assert.equal(strangerConfirm.status, 403);
    const ownerConfirm = await call("POST", `/api/bookings/${bookingId}/confirm`, {}, owner);
    assert.equal(ownerConfirm.status, 403, "only the provider confirms a booking");
    const confirmed = await call("POST", `/api/bookings/${bookingId}/confirm`, {}, vet);
    assert.equal(confirmed.status, 200);
    assert.equal(confirmed.body.booking.status, "confirmed");
    const providerComplete = await call("POST", `/api/bookings/${bookingId}/complete`, {}, vet);
    assert.equal(providerComplete.status, 403);
    const completed = await call("POST", `/api/bookings/${bookingId}/complete`, {}, owner);
    assert.equal(completed.status, 200);
    assert.equal(completed.body.booking.status, "completed");
    const completedRequest = await call("GET", `/api/requests/${requestId}`);
    assert.equal(completedRequest.body.request.status, "completed", "completing a booking completes its request");
    const listed = await call("GET", "/api/requests");
    assert.ok(listed.body.requests.some(r => r.id === requestId && r.status === "completed"), "completed requests stay listed");
    const strangerReview = await call("POST", "/api/reviews", { bookingId, reviewerName: "Outsider", providerName: "Dr Test", rating: 5, title: "Not mine", body: "Someone outside the booking tries to leave a review." }, outsider);
    assert.equal(strangerReview.status, 403);
    const ownerReview = await call("POST", "/api/reviews", { bookingId, reviewerName: "Fake Name", providerName: "Anything", rating: 5, title: "Great visit", body: "Clear total, calm handling and on time." }, owner);
    assert.equal(ownerReview.status, 201);
    assert.equal(ownerReview.body.review.providerName, "Dr Test", "owner reviews the provider's offer name");
    assert.equal(ownerReview.body.review.reviewerName, "Test Owner", "reviewer name comes from the reviewer's profile");
    assert.ok(ownerReview.body.review.reviewerUserId, "review exposes the reviewer user id for dashboards");
    assert.equal(ownerReview.body.review.providerName, "Dr Test");
    const duplicate = await call("POST", "/api/reviews", { bookingId, reviewerName: "Test Owner", providerName: "Dr Test", rating: 4, title: "Again", body: "Second review for the same booking should fail." }, owner);
    assert.equal(duplicate.status, 409);
    const providerReview = await call("POST", "/api/reviews", { bookingId, reviewerName: "Dr Test", providerName: "Wrong Name", rating: 5, title: "Good owner", body: "Owner was ready and followed instructions." }, vet);
    assert.equal(providerReview.status, 201);
    assert.equal(providerReview.body.review.providerName, "Test Owner", "provider reviewing the owner names the owner, not themselves");
    assert.equal(providerReview.body.review.reviewerName, "Dr Test");
    const patched = await call("PATCH", `/api/reviews/${providerReview.body.review.id}`, { rating: 4, title: "Good owner, updated", body: "Owner was ready, followed instructions and updated the notes." }, vet);
    assert.equal(patched.status, 200, "editing a review does not need names resent");
    assert.equal(patched.body.review.rating, 4);
    const outsiderPatch = await call("PATCH", `/api/reviews/${providerReview.body.review.id}`, { rating: 1, title: "Hijack", body: "Someone else tries to rewrite this review text." }, owner);
    assert.equal(outsiderPatch.status, 404);
  });

  await t.test("withdraw, cancel and re-offer rules", async () => {
    const created = await call("POST", "/api/requests", {
      title: "Grooming for Mokka", details: "Bath and trim, clinic visit preferred.", petName: "Mokka", petType: "dog",
      service: "grooming", country: "HU", city: "Budapest", district: "XI", locationType: "provider",
      budgetMin: 5000, budgetMax: 15000
    }, owner);
    const secondRequest = created.body.request.id;
    const offer = await call("POST", "/api/offers", { requestId: secondRequest, base: 9000, extras: 0, medicine: 0, travel: 0, note: "Grooming offer with shampoo included.", cancellation: "Free cancellation up to 24 hours before." }, vet);
    const offerId = offer.body.offer.id;
    const withdrawn = await call("POST", `/api/offers/${offerId}/withdraw`, {}, vet);
    assert.equal(withdrawn.status, 200);
    const acceptWithdrawn = await call("POST", `/api/requests/${secondRequest}/accept`, { offerId }, owner);
    assert.equal(acceptWithdrawn.status, 409);
    const resubmit = await call("POST", "/api/offers", { requestId: secondRequest, base: 8000, extras: 0, medicine: 0, travel: 0, note: "Try to reopen a withdrawn offer.", cancellation: "Free cancellation up to 24 hours before." }, vet);
    // 0007: a withdrawn or declined offer can be resubmitted while the request is still open.
    assert.equal(resubmit.status, 201);
    assert.equal(resubmit.body.offer.id, offerId, "resubmitting reopens the same offer row");
    assert.equal(resubmit.body.offer.status, "submitted");
    assert.equal(resubmit.body.offer.base, 8000);
    const cancelled = await call("POST", `/api/requests/${secondRequest}/cancel`, {}, owner);
    assert.equal(cancelled.status, 200);
    const offerOnCancelled = await call("POST", "/api/offers", { requestId: secondRequest, base: 9000, extras: 0, medicine: 0, travel: 0, note: "Offer on a cancelled request.", cancellation: "Free cancellation up to 24 hours before." }, groomer);
    assert.equal(offerOnCancelled.status, 409);
    const cancelAgain = await call("POST", `/api/requests/${secondRequest}/cancel`, {}, owner);
    assert.equal(cancelAgain.status, 409);
  });

  await t.test("center account holds specialist profiles and gets in-app notifications", async () => {
    const centerToken = await reg("center");
    const centerProfile = {
      type: "center", name: "Happy Paws Clinic", country: "HU", city: "Budapest", region: "Budapest", languages: "en, hu",
      services: "grooming, walking", experience: 8, about: "A neighborhood pet center with groomers and dog walkers on staff."
    };
    const savedCenter = await call("PUT", "/api/profiles/me", centerProfile, centerToken);
    assert.equal(savedCenter.status, 200);
    assert.equal(savedCenter.body.profile.minimumComplete, true);
    const centerId = savedCenter.body.profile.id;
    // A specialist profile on the same account links to the center; another account cannot link to it.
    const walkerProfile = { ...centerProfile, type: "walker", name: "Walk with Happy Paws", services: "walking", experience: 3 };
    const linked = await call("PUT", "/api/profiles/me", { ...walkerProfile, centerId }, centerToken);
    assert.equal(linked.status, 200);
    assert.equal(linked.body.profile.centerId, centerId, "walker profile is linked to the center profile");
    const foreign = await call("PUT", "/api/profiles/me", { ...walkerProfile, centerId }, outsider);
    assert.equal(foreign.status, 200);
    assert.equal(foreign.body.profile.centerId, "", "a specialist cannot link to a center on another account");
    const mine = await call("GET", "/api/profiles/me", undefined, centerToken);
    assert.deepEqual(mine.body.profiles.map(p => p.type).sort(), ["center", "walker"], "one account holds both role profiles");
    const noLink = await call("PUT", "/api/profiles/me", { ...centerProfile, centerId }, centerToken);
    assert.equal(noLink.body.profile.centerId, "", "a center profile never links to a center");
    // Notifications: an open walking request in Budapest reaches the center and the linked walker
    // profile, and the same account does not get notified about its own request.
    const before = await call("GET", "/api/notifications", undefined, centerToken);
    assert.equal(before.status, 200);
    const countBefore = before.body.notifications.length;
    const posted = await call("POST", "/api/requests", {
      title: "Afternoon walk for Mokka", details: "A calm 45 minute walk around the block.", petName: "Mokka", petType: "dog",
      service: "walking", country: "HU", city: "Budapest", region: "Budapest", locationType: "home",
      budgetMin: 3000, budgetMax: 8000
    }, owner);
    assert.equal(posted.status, 201);
    const after = await call("GET", "/api/notifications", undefined, centerToken);
    const fresh = after.body.notifications.filter(n => n.request_id === posted.body.request.id);
    assert.equal(fresh.length, 2, "one notification per matching profile (center and walker)");
    assert.deepEqual(fresh.map(n => n.profile_type).sort(), ["center", "walker"]);
    assert.equal(fresh[0].request_title, "Afternoon walk for Mokka");
    assert.equal(fresh[0].read_at, null);
    const vetNotes = await call("GET", "/api/notifications", undefined, vet);
    assert.equal(vetNotes.body.notifications.filter(n => n.request_id === posted.body.request.id).length, 0, "a vet is not notified about a walking request");
    const anonymous = await call("GET", "/api/notifications");
    assert.equal(anonymous.status, 401);
    const read = await call("POST", "/api/notifications/read", {}, centerToken);
    assert.equal(read.status, 200);
    const marked = await call("GET", "/api/notifications", undefined, centerToken);
    assert.ok(marked.body.notifications.every(n => n.read_at), "mark read clears every unread notification");
    assert.ok(marked.body.notifications.length >= countBefore + 2);
    // Offering as the walker profile: the chosen profile type is used for the offer.
    const offer = await call("POST", "/api/offers", {
      requestId: posted.body.request.id, profileType: "walker", base: 4000, extras: 0, medicine: 0, travel: 0,
      note: "Calm walk with water and a short report.", cancellation: "Free cancellation up to 12 hours before."
    }, centerToken);
    assert.equal(offer.status, 201, JSON.stringify(offer.body));
    assert.equal(offer.body.offer.profileType, "walker");
    assert.equal(offer.body.offer.provider, "Walk with Happy Paws");
  });
  await t.test("two-account end to end: request, walker offer, decline, resubmit, accept, confirm, complete, both reviews", async () => {
    // A fresh owner and a fresh center account (center + linked walker) run the whole flow the way the UI drives it.
    const flowOwner = await reg("flowowner");
    const flowCenter = await reg("flowcenter");
    const flowOwnerProfile = {
      type: "owner", name: "Flow Owner", country: "HU", city: "Budapest", region: "Budapest", languages: "en, hu",
      services: "walking", about: "Owner of a calm dog who needs a daily walk around the park.",
      petName: "Mokka", petType: "dog", petAge: 4, petWeight: 14, petTemperament: "friendly and calm"
    };
    const flowCenterProfile = {
      type: "center", name: "Flow Pet Center", country: "HU", city: "Budapest", region: "Budapest", languages: "en, hu",
      services: "grooming, vaccination, walking", experience: 8, about: "Neighborhood pet center with vets and walkers in Budapest."
    };
    const flowWalkerProfile = {
      ...flowCenterProfile, type: "walker", name: "Flow Walker", services: "walking, sitting", experience: 3,
      about: "Dog walker working with the Flow Pet Center team in Budapest."
    };
    const savedOwner = await call("PUT", "/api/profiles/me", flowOwnerProfile, flowOwner);
    assert.equal(savedOwner.status, 200);
    assert.equal(savedOwner.body.profile.minimumComplete, true);
    const savedCenter = await call("PUT", "/api/profiles/me", flowCenterProfile, flowCenter);
    assert.equal(savedCenter.status, 200);
    const centerId = savedCenter.body.profile.id;
    const savedWalker = await call("PUT", "/api/profiles/me", { ...flowWalkerProfile, centerId }, flowCenter);
    assert.equal(savedWalker.status, 200);
    assert.equal(savedWalker.body.profile.centerId, centerId, "walker is linked to the center profile on the same account");
    assert.equal(savedWalker.body.profile.minimumComplete, true);
    // Owner posts a walking request in Budapest.
    const posted = await call("POST", "/api/requests", {
      title: "Daily walk for Mokka", details: "A calm daily walk for Mokka around the park.", petName: "Mokka", petType: "dog",
      service: "walking", country: "HU", city: "Budapest", region: "Budapest", locationType: "home", budgetMin: 3000, budgetMax: 6000
    }, flowOwner);
    assert.equal(posted.status, 201, JSON.stringify(posted.body));
    const flowRequest = posted.body.request.id;
    assert.equal(posted.body.request.status, "open");
    // Notifications reach both matching profiles of the center account, and no one else.
    const notes = await call("GET", "/api/notifications", undefined, flowCenter);
    const mine = notes.body.notifications.filter(n => n.request_id === flowRequest);
    assert.deepEqual(mine.map(n => n.profile_type).sort(), ["center", "walker"], "one notification per matching profile");
    assert.equal((await call("GET", "/api/notifications", undefined, flowOwner)).body.notifications.filter(n => n.request_id === flowRequest).length, 0, "the owner is not notified about their own request");
    assert.equal((await call("GET", "/api/notifications", undefined, vet)).body.notifications.filter(n => n.request_id === flowRequest).length, 0, "a vet is not notified about a walking request");
    // Provider offers as the walker profile.
    const offerBody = { requestId: flowRequest, profileType: "walker", base: 3500, extras: 500, medicine: 0, travel: 300, available: "Weekdays 08:00", note: "Morning and afternoon walk for Mokka around the park.", cancellation: "Free cancellation up to 12 hours before the walk." };
    const sent = await call("POST", "/api/offers", offerBody, flowCenter);
    assert.equal(sent.status, 201, JSON.stringify(sent.body));
    const offerId = sent.body.offer.id;
    assert.equal(sent.body.offer.profileType, "walker");
    assert.equal(sent.body.offer.provider, "Flow Walker");
    assert.equal(sent.body.offer.total, 4300);
    // Owner sees it and declines.
    const seen = await call("GET", `/api/offers?requestId=${flowRequest}`, undefined, flowOwner);
    assert.equal(seen.body.offers.length, 1);
    const declined = await call("POST", `/api/offers/${offerId}/decline`, {}, flowOwner);
    assert.equal(declined.status, 200);
    // Provider resubmits: the same offer row is reopened with the new terms, no duplicate.
    const resent = await call("POST", "/api/offers", { ...offerBody, base: 3600, travel: 200, note: "Updated morning and afternoon walk for Mokka around the park." }, flowCenter);
    assert.equal(resent.status, 201, JSON.stringify(resent.body));
    assert.equal(resent.body.offer.id, offerId, "resubmit reopens the same offer");
    assert.equal(resent.body.offer.status, "submitted");
    assert.equal(resent.body.offer.base, 3600);
    const rows = await call("GET", `/api/offers?requestId=${flowRequest}`, undefined, flowOwner);
    assert.equal(rows.body.offers.filter(o => o.providerUserId).length, 1, "still one offer for this provider");
    // Owner accepts; booking starts pending confirmation at the offer total.
    const accepted = await call("POST", `/api/requests/${flowRequest}/accept`, { offerId }, flowOwner);
    assert.equal(accepted.status, 200, JSON.stringify(accepted.body));
    const bookings = await call("GET", "/api/bookings", undefined, flowOwner);
    const booking = bookings.body.bookings.find(b => b.requestId === flowRequest);
    assert.ok(booking, "booking exists for the accepted offer");
    assert.equal(booking.offerId, offerId);
    assert.equal(booking.status, "pending_confirmation");
    assert.equal(booking.acceptedTotal, 4300);
    // Only the provider confirms; only the owner completes.
    assert.equal((await call("POST", `/api/bookings/${booking.id}/confirm`, {}, flowOwner)).status, 403, "owner cannot confirm");
    assert.equal((await call("POST", `/api/bookings/${booking.id}/complete`, {}, flowOwner)).status, 409, "owner cannot complete before confirmation");
    const confirmed = await call("POST", `/api/bookings/${booking.id}/confirm`, {}, flowCenter);
    assert.equal(confirmed.status, 200);
    assert.equal(confirmed.body.booking.status, "confirmed");
    assert.equal((await call("POST", `/api/bookings/${booking.id}/complete`, {}, flowCenter)).status, 403, "provider cannot complete");
    assert.equal((await call("POST", `/api/bookings/${booking.id}/complete`, {}, flowOwner)).status, 200);
    // Both sides review once, with names copied by the server from the booking.
    const ownerReview = await call("POST", "/api/reviews", { bookingId: booking.id, reviewerName: "Flow Owner", providerName: "Flow Walker", rating: 5, title: "Calm and punctual walker", body: "Mokka came home relaxed and the walk updates were clear and on time." }, flowOwner);
    assert.equal(ownerReview.status, 201, JSON.stringify(ownerReview.body));
    assert.equal(ownerReview.body.review.providerName, "Flow Walker");
    const providerReview = await call("POST", "/api/reviews", { bookingId: booking.id, reviewerName: "Flow Walker", providerName: "Flow Owner", rating: 5, title: "Clear instructions and a friendly dog", body: "Flow Owner shared Mokka's routine clearly and was easy to coordinate with." }, flowCenter);
    assert.equal(providerReview.status, 201, JSON.stringify(providerReview.body));
    assert.equal(providerReview.body.review.providerName, "Flow Owner");
    assert.equal((await call("POST", "/api/reviews", { bookingId: booking.id, reviewerName: "Flow Owner", providerName: "Flow Walker", rating: 4, title: "Second review", body: "Trying to review the same booking a second time." }, flowOwner)).status, 409, "one review per side");
    assert.equal((await call("POST", "/api/reviews", { bookingId: booking.id, reviewerName: "Out Sider", providerName: "Flow Walker", rating: 5, title: "Not involved", body: "This account was not part of the booking at all." }, outsider)).status, 403, "third party cannot review");
    const listed = await call("GET", "/api/reviews");
    assert.equal(listed.body.reviews.filter(r => r.bookingId === booking.id).length, 2, "exactly two reviews for the booking");
    // After completion the request is closed: notifications clear and no new offer is accepted.
    const cleared = await call("GET", "/api/notifications", undefined, flowCenter);
    assert.equal(cleared.body.notifications.filter(n => n.request_id === flowRequest).length, 0, "closed request leaves the notification center");
    const lateOffer = await call("POST", "/api/offers", offerBody, flowCenter);
    assert.equal(lateOffer.status, 409, "an offer after completion is refused");
  });
  await t.test("login rate limit returns 429 after repeated attempts", async () => {
    let last = 0;
    for (let i = 0; i < 25; i += 1) {
      const r = await call("POST", "/api/auth/login", { email: `nobody${stamp}@example.com`, password: "WrongPass-2026!" });
      last = r.status;
      if (last === 429) break;
    }
    assert.equal(last, 429);
  });
});
