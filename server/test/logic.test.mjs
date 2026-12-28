import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  hashPassword, profileCompletion, signToken, validateEmail,
  validatePassword, validateReview, verifyPassword, verifyToken
} from "../src/logic.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

test("auth validation and scrypt password hashing", () => {
  assert.equal(validateEmail("owner@example.com"), true);
  assert.equal(validateEmail("bad"), false);
  assert.equal(validatePassword("short"), false);
  assert.equal(validatePassword("long-enough-password"), true);
  const stored = hashPassword("long-enough-password");
  assert.match(stored, /^scrypt\$/);
  assert.equal(verifyPassword("long-enough-password", stored), true);
  assert.equal(verifyPassword("wrong-password", stored), false);
});

test("signed JWT verifies and rejects tampering", () => {
  const secret = "test-secret-with-at-least-32-characters";
  const token = signToken({sub:"user-1",email:"owner@example.com"}, secret, 60);
  assert.equal(verifyToken(token, secret).sub, "user-1");
  assert.equal(verifyToken(`${token}x`, secret), null);
});

test("minimum owner profile gate", () => {
  const incomplete = profileCompletion({type:"owner",name:"Anna"}, "owner");
  assert.equal(incomplete.complete, false);
  assert.ok(incomplete.missing.includes("petName"));
  const complete = profileCompletion({
    type:"owner",name:"Anna",country:"HU",city:"Budapest",languages:"Hungarian, English",
    services:"vaccination",about:"I need calm home care for my dog and clear prices before booking.",
    petName:"Morzsa",petType:"dog",petAge:4,petWeight:12,petTemperament:"calm"
  }, "owner");
  assert.equal(complete.complete, true);
  assert.equal(complete.percent, 100);
});

test("minimum provider profile gate", () => {
  const complete = profileCompletion({
    type:"vet",name:"Dr Anna",country:"HU",city:"Budapest",languages:"Hungarian, English",
    services:"vaccination, examination",about:"Home visits with transparent medicine, travel and total prices.",
    experience:8
  }, "provider");
  assert.equal(complete.complete, true);
});

test("review validation", () => {
  assert.equal(validateReview({reviewerName:"Anna",providerName:"Dr Anna",rating:5,title:"Calm visit",body:"The total was clear and my dog stayed relaxed."}), true);
  assert.equal(validateReview({reviewerName:"Anna",providerName:"Dr Anna",rating:6,title:"Bad",body:"short"}), false);
});

test("portable migrations and seeds exist without vendor auth dependency", () => {
  const files = fs.readdirSync(path.join(root,"db/migrations")).sort();
  assert.deepEqual(files, ["0001_initial.sql","0002_reviews_bookings.sql"]);
  const sql = files.map(file => fs.readFileSync(path.join(root,"db/migrations",file),"utf8")).join("\n");
  assert.match(sql, /create table if not exists users/);
  assert.match(sql, /create table if not exists reviews/);
  assert.doesNotMatch(sql, /auth\.users/);
  assert.doesNotMatch(sql, /enable row level security/i);
  assert.equal(fs.existsSync(path.join(root,"db/seeds.sql")), true);
});
