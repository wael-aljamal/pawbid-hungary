import http from "node:http";
import { createPool, migrate, seed } from "./db.mjs";
import {
  cleanText, hashPassword, profileCompletion, profileTypes, signToken, tokenHash,
  validateEmail, validateOffer, validatePassword, validateRequest,
  validateReview, verifyPassword, verifyToken
} from "./logic.mjs";
const port = Number(process.env.PORT || 8080);
const jwtSecret = process.env.JWT_SECRET || "";
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:8000,http://localhost:8081").split(",").map(v => v.trim()).filter(Boolean);
const pool = createPool();
if (jwtSecret.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters");
  process.exit(1);
}
function send(res, status, body, origin) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": origin || allowedOrigins[0] || "*",
    "access-control-allow-headers": "content-type, authorization",
    "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "vary": "Origin"
  });
  res.end(JSON.stringify(body));
}
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 1024) throw new HttpError(413, "Request body too large");
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    return parsed;
  } catch {
    throw new HttpError(400, "Invalid JSON body");
  }
}
// Simple fixed-window limiter for credential endpoints (per process, per IP + scope).
const rateBuckets = new Map();
function rateLimit(req, scope, limit, windowMs) {
  const ip = String(req.socket?.remoteAddress || "unknown");
  const key = `${scope}:${ip}`;
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}
async function currentUser(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const payload = verifyToken(token, jwtSecret);
  if (!payload?.sub) return null;
  const session = await pool.query(
    `select u.id,u.email,u.email_verified_at is not null as "emailVerified" from sessions s join users u on u.id=s.user_id
     where s.token_hash=$1 and s.user_id=$2 and s.revoked_at is null and s.expires_at > now()`,
    [tokenHash(token), payload.sub]
  );
  return session.rows[0] ? {...session.rows[0], token} : null;
}
function listValue(value) {
  if (Array.isArray(value)) return value.map(cleanText).filter(Boolean);
  return cleanText(value).split(",").map(cleanText).filter(Boolean);
}
function isoDate(value) {
  if (!value) return "";
  if (value instanceof Date) {
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${value.getFullYear()}-${month}-${day}`;
  }
  return String(value).slice(0, 10);
}
// Public directory entry: same safe columns as the hosted public_profiles view.
// Owner pet details and incomplete profiles are never listed publicly.
function publicProfileFromRow(row) {
  return {
    id: row.id, type: row.profile_type, name: row.display_name, country: row.country_code,
    city: row.city_name, region: row.region || "", languages: (row.languages || []).join(", "), experience: row.experience_years,
    services: (row.services || []).join(", "), about: String(row.about || "").slice(0, 600),
    minimumComplete: row.minimum_complete, verificationStatus: row.verification_status || "unverified"
  };
}
function profileFromRow(row) {
  if (!row) return null;
  return {
    id: row.id, type: row.profile_type, name: row.display_name, country: row.country_code,
    city: row.city_name, region: row.region || "", languages: (row.languages || []).join(", "), experience: row.experience_years,
    services: (row.services || []).join(", "), about: row.about || "", petName: row.pet_name || "",
    petType: row.pet_type || "", petAge: row.pet_age_years, petWeight: row.pet_weight_kg,
    petTemperament: row.pet_temperament || "", centerId: row.center_profile_id || "", minimumComplete: row.minimum_complete,
    verificationStatus: row.verification_status || "unverified"
  };
}
function requestFromRow(row) {
  return {
    id: row.id, owner: row.owner_name, petName: row.pet_name, petType: row.pet_type,
    service: row.service, title: row.title, details: row.details, country: row.country_code,
    city: row.city_name, region: row.region || "", district: row.district || "", locationType: row.location_type,
    date: isoDate(row.preferred_date),
    budgetMin: Number(row.budget_min_ft), budgetMax: Number(row.budget_max_ft),
    status: row.status, acceptedOfferId: row.accepted_offer_id, ownerUserId: row.owner_user_id,
    createdAt: row.created_at
  };
}
function offerFromRow(row) {
  return {
    id: row.id, requestId: row.request_id, provider: row.provider_name, profileType: row.profile_type,
    experience: row.experience_years, base: Number(row.base_ft), extras: Number(row.extras_ft),
    medicine: Number(row.medicine_ft), travel: Number(row.travel_ft), total: Number(row.total_ft),
    available: row.available_text || "", note: row.included_text,
    cancellation: row.cancellation_terms || "", status: row.status,
    providerUserId: row.provider_user_id, createdAt: row.created_at
  };
}
function bookingFromRow(row) {
  return {
    id: row.id, requestId: row.request_id, offerId: row.offer_id, ownerUserId: row.owner_user_id,
    providerUserId: row.provider_user_id, status: row.status, acceptedTotal: Number(row.accepted_total_ft),
    currency: row.currency, careInstructions: row.care_instructions || "",
    createdAt: row.created_at, completedAt: row.completed_at
  };
}
function reviewFromRow(row) {
  return {
    id: row.id, reviewerName: row.reviewer_name, providerName: row.provider_name,
    reviewerUserId: row.reviewer_user_id,
    context: row.context || "", rating: row.rating, title: row.title, body: row.body,
    requestId: row.request_id, bookingId: row.booking_id, createdAt: row.created_at
  };
}
async function issueSession(user) {
  const token = signToken({sub:user.id,email:user.email}, jwtSecret);
  const payload = verifyToken(token, jwtSecret);
  await pool.query(
    "insert into sessions(user_id,token_hash,expires_at) values ($1,$2,to_timestamp($3))",
    [user.id, tokenHash(token), payload.exp]
  );
  return token;
}
const server = http.createServer(async (req, res) => {
  const origin = allowedOrigins.includes(req.headers.origin) ? req.headers.origin : allowedOrigins[0];
  if (req.method === "OPTIONS") return send(res, 204, {}, origin);
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const path = url.pathname;
  try {
    if (path === "/health") {
      await pool.query("select 1");
      return send(res, 200, {ok:true,service:"pawbid-api"}, origin);
    }
    if (path === "/api/auth/register" && req.method === "POST") {
      if (!rateLimit(req, "register", 10, 60 * 60 * 1000)) return send(res,429,{error:"Too many attempts. Try again later."},origin);
      const body = await readJson(req);
      const email = cleanText(body.email).toLowerCase();
      if (!validateEmail(email) || !validatePassword(body.password)) return send(res,400,{error:"Valid email and password of at least 10 characters required"},origin);
      const inserted = await pool.query(
        "insert into users(email,password_hash) values ($1,$2) returning id,email",
        [email, hashPassword(body.password)]
      ).catch(error => {
        if (error.code === "23505") return null;
        throw error;
      });
      if (!inserted) return send(res,409,{error:"Email already registered"},origin);
      const user = inserted.rows[0];
      return send(res,201,{token:await issueSession(user),user},origin);
    }
    if (path === "/api/auth/login" && req.method === "POST") {
      if (!rateLimit(req, "login", 20, 15 * 60 * 1000)) return send(res,429,{error:"Too many attempts. Try again later."},origin);
      const body = await readJson(req);
      const email = cleanText(body.email).toLowerCase();
      const found = await pool.query("select id,email,password_hash from users where email=$1",[email]);
      const user = found.rows[0];
      if (!user || !verifyPassword(String(body.password || ""), user.password_hash)) return send(res,401,{error:"Invalid email or password"},origin);
      return send(res,200,{token:await issueSession(user),user:{id:user.id,email:user.email}},origin);
    }
    if (path === "/api/auth/logout" && req.method === "POST") {
      const user = await currentUser(req);
      if (user) await pool.query("update sessions set revoked_at=now() where token_hash=$1",[tokenHash(user.token)]);
      return send(res,200,{ok:true},origin);
    }
    if (path === "/api/auth/me" && req.method === "GET") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Not signed in"},origin);
      return send(res,200,{user:{id:user.id,email:user.email,emailVerified:Boolean(user.emailVerified)}},origin);
    }
    if (path === "/api/profiles" && req.method === "GET") {
      const rows = await pool.query("select * from profiles where minimum_complete = true order by updated_at desc limit 200");
      return send(res,200,{profiles:rows.rows.map(publicProfileFromRow)},origin);
    }
    if (path === "/api/profiles/me" && req.method === "GET") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const type = url.searchParams.get("type");
      const rows = type
        ? await pool.query("select * from profiles where user_id=$1 and profile_type=$2",[user.id,type])
        : await pool.query("select * from profiles where user_id=$1 order by updated_at desc",[user.id]);
      return send(res,200,{profiles:rows.rows.map(profileFromRow),profile:profileFromRow(rows.rows[0])},origin);
    }
    if (path === "/api/profiles/me" && req.method === "PUT") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const body = await readJson(req);
      if (!profileTypes.includes(body.type)) return send(res,400,{error:"Unknown profile type"},origin);
      const mode = body.type === "owner" ? "owner" : "provider";
      const completion = profileCompletion(body, mode);
      if (!cleanText(body.name) || !/^[A-Z]{2}$/.test(cleanText(body.country)) || !cleanText(body.city)) {
        const error = !cleanText(body.name) ? "Display name is required"
          : !/^[A-Z]{2}$/.test(cleanText(body.country)) ? "Choose a supported country"
          : "City is required";
        return send(res,400,{error,completion},origin);
      }
      await pool.query("insert into countries(code,name_en,active) values ($1::char(2), $1::text, false) on conflict (code) do nothing",[body.country]);
      // A specialist profile may link only to a center or clinic profile on the same account (0006 trigger checks it too).
      let centerId = null;
      if (body.type !== "owner" && body.type !== "center" && /^[0-9a-f-]{36}$/i.test(cleanText(body.centerId))) {
        const centerRows = await pool.query("select id from profiles where id=$1 and user_id=$2 and profile_type='center'",[cleanText(body.centerId),user.id]);
        centerId = centerRows.rows[0]?.id || null;
      }
      // minimum_complete and verification_status are never taken from input; migration 0003 recomputes the flag too.
      const saved = await pool.query(
        `insert into profiles(user_id,profile_type,center_profile_id,display_name,country_code,city_name,region,languages,experience_years,services,about,pet_name,pet_type,pet_age_years,pet_weight_kg,pet_temperament,updated_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,now())
         on conflict (user_id,profile_type) do update set center_profile_id=excluded.center_profile_id,display_name=excluded.display_name,country_code=excluded.country_code,city_name=excluded.city_name,region=excluded.region,languages=excluded.languages,experience_years=excluded.experience_years,services=excluded.services,about=excluded.about,pet_name=excluded.pet_name,pet_type=excluded.pet_type,pet_age_years=excluded.pet_age_years,pet_weight_kg=excluded.pet_weight_kg,pet_temperament=excluded.pet_temperament,updated_at=now()
         returning *`,
        [user.id,body.type,centerId,cleanText(body.name),cleanText(body.country),cleanText(body.city),cleanText(body.region).slice(0,120)||null,listValue(body.languages),
         body.experience === "" || body.experience == null ? null : Number(body.experience),listValue(body.services),
         cleanText(body.about),cleanText(body.petName) || null,body.petType || null,
         body.petAge === "" || body.petAge == null ? null : Number(body.petAge),
         body.petWeight === "" || body.petWeight == null ? null : Number(body.petWeight),
         cleanText(body.petTemperament) || null]
      );
      return send(res,200,{profile:profileFromRow(saved.rows[0]),completion},origin);
    }
    if (path === "/api/pets" && req.method === "GET") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const rows = await pool.query("select * from pets where owner_user_id=$1 order by created_at desc",[user.id]);
      return send(res,200,{pets:rows.rows},origin);
    }
    if (path === "/api/pets" && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const body = await readJson(req);
      const profile = await pool.query("select * from profiles where user_id=$1 and profile_type='owner'",[user.id]);
      if (!profile.rows[0]) return send(res,422,{error:"Create an owner profile first"},origin);
      if (!cleanText(body.name) || !body.petType) return send(res,400,{error:"Pet name and type required"},origin);
      const petId = /^[0-9a-f-]{36}$/i.test(String(body.id || "")) ? body.id : null;
      const saved = await pool.query(
        `insert into pets(id,owner_profile_id,owner_user_id,name,pet_type,breed,age_years,weight_kg,temperament,medical_notes)
         values (coalesce($1::uuid, gen_random_uuid()),$2,$3,$4,$5,$6,$7,$8,$9,$10)
         on conflict (id) do update set name=excluded.name,pet_type=excluded.pet_type,updated_at=now()
         where pets.owner_user_id=excluded.owner_user_id returning *`,
        [petId,profile.rows[0].id,user.id,cleanText(body.name),body.petType,cleanText(body.breed)||null,
         body.ageYears == null ? null : Number(body.ageYears),body.weightKg == null ? null : Number(body.weightKg),
         cleanText(body.temperament)||null,cleanText(body.medicalNotes)||null]
      );
      if (!saved.rows[0]) return send(res,409,{error:"Pet id already belongs to another account"},origin);
      return send(res,201,{pet:saved.rows[0]},origin);
    }
    const petMatch = path.match(/^\/api\/pets\/([0-9a-f-]{36})$/i);
    if (petMatch && req.method === "DELETE") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const deleted = await pool.query("delete from pets where id=$1 and owner_user_id=$2",[petMatch[1],user.id]);
      return send(res,deleted.rowCount ? 200 : 404,{ok:Boolean(deleted.rowCount)},origin);
    }
    if (path === "/api/requests" && req.method === "GET") {
      const rows = await pool.query("select * from requests where status in ('open','accepted','scheduled','completed') order by created_at desc limit 200");
      return send(res,200,{requests:rows.rows.map(requestFromRow)},origin);
    }
    if (path === "/api/requests" && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const body = await readJson(req);
      const profileRows = await pool.query("select * from profiles where user_id=$1 and profile_type='owner'",[user.id]);
      const profile = profileFromRow(profileRows.rows[0]);
      const completion = profileCompletion(profile, "owner");
      if (!completion.complete) return send(res,422,{error:"Minimum owner profile is incomplete",completion},origin);
      const request = {...body, owner:profile.name, country:body.country || profile.country, city:body.city || profile.city};
      if (!validateRequest(request)) {
        const error = !/^[A-Z]{2}$/.test(cleanText(request.country)) ? "Choose a supported country"
          : !["home","provider","either","online"].includes(request.locationType) ? "Choose a valid location type"
          : !(Number(request.budgetMin) >= 0) || !(Number(request.budgetMax) >= Number(request.budgetMin)) ? "Budget range is not valid"
          : "Request needs a title, details, pet, service and city";
        return send(res,400,{error},origin);
      }
      await pool.query("insert into countries(code,name_en,active) values ($1::char(2), $1::text, false) on conflict (code) do nothing",[request.country]);
      const requestId = /^[0-9a-f-]{36}$/i.test(String(body.id || "")) ? body.id : null;
      const saved = await pool.query(
        `insert into requests(id,owner_profile_id,owner_user_id,owner_name,pet_name,pet_type,service,title,details,country_code,city_name,region,district,location_type,preferred_date,budget_min_ft,budget_max_ft)
         values (coalesce($1::uuid, gen_random_uuid()),$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
         on conflict (id) do update set title=excluded.title,details=excluded.details,updated_at=now()
         where requests.owner_user_id=excluded.owner_user_id and requests.status='open' returning *`,
        [requestId,profileRows.rows[0].id,user.id,profile.name,cleanText(request.petName),request.petType,request.service,
         cleanText(request.title),cleanText(request.details),request.country,cleanText(request.city),
         cleanText(request.region).slice(0,120)||null,cleanText(request.district)||null,request.locationType,request.date||null,Number(request.budgetMin),Number(request.budgetMax)]
      );
      if (!saved.rows[0]) return send(res,409,{error:"Request id already exists or is no longer open"},origin);
      return send(res,201,{request:requestFromRow(saved.rows[0])},origin);
    }
    const requestMatch = path.match(/^\/api\/requests\/([0-9a-f-]{36})$/i);
    if (requestMatch && req.method === "GET") {
      const rows = await pool.query("select * from requests where id=$1",[requestMatch[1]]);
      if (!rows.rows[0]) return send(res,404,{error:"Request not found"},origin);
      return send(res,200,{request:requestFromRow(rows.rows[0])},origin);
    }
    const cancelMatch = path.match(/^\/api\/requests\/([0-9a-f-]{36})\/cancel$/i);
    if (cancelMatch && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const client = await pool.connect();
      try {
        await client.query("begin");
        const reqRows = await client.query("select * from requests where id=$1 and owner_user_id=$2 for update",[cancelMatch[1],user.id]);
        const request = reqRows.rows[0];
        if (!request) throw new HttpError(404,"Request not found or not yours");
        if (request.status !== "open") throw new HttpError(409,"Only open requests can be cancelled");
        await client.query("update offers set status='declined',updated_at=now() where request_id=$1 and status='submitted'",[request.id]);
        await client.query("update requests set status='cancelled',updated_at=now() where id=$1",[request.id]);
        await client.query("commit");
        return send(res,200,{ok:true},origin);
      } catch (error) {
        await client.query("rollback");
        throw error;
      } finally {
        client.release();
      }
    }
    const acceptMatch = path.match(/^\/api\/requests\/([0-9a-f-]{36})\/accept$/i);
    if (acceptMatch && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const body = await readJson(req);
      if (!/^[0-9a-f-]{36}$/i.test(String(body.offerId || ""))) return send(res,400,{error:"offerId required"},origin);
      const client = await pool.connect();
      try {
        await client.query("begin");
        const reqRows = await client.query("select * from requests where id=$1 and owner_user_id=$2 for update",[acceptMatch[1],user.id]);
        const request = reqRows.rows[0];
        if (!request) throw new HttpError(404,"Request not found or not yours");
        if (request.status !== "open") throw new HttpError(409,"Request is no longer open");
        const offerRows = await client.query("select * from offers where id=$1 and request_id=$2 for update",[body.offerId,request.id]);
        const offer = offerRows.rows[0];
        if (!offer) throw new HttpError(404,"Offer not found");
        if (offer.status !== "submitted") throw new HttpError(409,"Only submitted offers can be accepted");
        if (offer.provider_user_id === user.id) throw new HttpError(409,"You cannot accept your own offer");
        await client.query("update offers set status='declined',updated_at=now() where request_id=$1 and id<>$2 and status='submitted'",[request.id,offer.id]);
        await client.query("update offers set status='accepted',updated_at=now() where id=$1",[offer.id]);
        await client.query("update requests set status='accepted',accepted_offer_id=$1,updated_at=now() where id=$2",[offer.id,request.id]);
        await client.query(
          `insert into bookings(request_id,offer_id,owner_user_id,provider_user_id,accepted_total_ft,currency)
           values ($1,$2,$3,$4,$5,$6)`,
          [request.id,offer.id,user.id,offer.provider_user_id,offer.total_ft,offer.currency]
        );
        await client.query("commit");
        return send(res,200,{ok:true},origin);
      } catch (error) {
        await client.query("rollback");
        throw error;
      } finally {
        client.release();
      }
    }
    if (path === "/api/bookings" && req.method === "GET") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const rows = await pool.query(
        "select * from bookings where owner_user_id=$1 or provider_user_id=$1 order by created_at desc limit 100",[user.id]
      );
      return send(res,200,{bookings:rows.rows.map(bookingFromRow)},origin);
    }
    const careMatch = path.match(/^\/api\/bookings\/([0-9a-f-]{36})\/care$/i);
    if (careMatch && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const body = await readJson(req);
      const text = cleanText(body.careInstructions);
      if (text.length > 2000) return send(res,400,{error:"Care instructions are limited to 2000 characters"},origin);
      const rows = await pool.query("select * from bookings where id=$1",[careMatch[1]]);
      const booking = rows.rows[0];
      if (!booking) return send(res,404,{error:"Booking not found"},origin);
      if (booking.owner_user_id !== user.id && booking.provider_user_id !== user.id) return send(res,403,{error:"Not your booking"},origin);
      if (!["pending_confirmation","confirmed","in_progress"].includes(booking.status)) return send(res,409,{error:"Care instructions can no longer be changed"},origin);
      const saved = await pool.query("update bookings set care_instructions=$2,updated_at=now() where id=$1 returning *",[booking.id,text || null]);
      return send(res,200,{booking:bookingFromRow(saved.rows[0])},origin);
    }
    const bookingMatch = path.match(/^\/api\/bookings\/([0-9a-f-]{36})\/(confirm|complete|cancel)$/i);
    if (bookingMatch && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const action = bookingMatch[2].toLowerCase();
      const client = await pool.connect();
      try {
        await client.query("begin");
        const rows = await client.query("select * from bookings where id=$1 for update",[bookingMatch[1]]);
        const booking = rows.rows[0];
        if (!booking) throw new HttpError(404,"Booking not found");
        const isOwner = booking.owner_user_id === user.id;
        const isProvider = booking.provider_user_id === user.id;
        if (!isOwner && !isProvider) throw new HttpError(403,"Not your booking");
        if (action === "confirm") {
          if (booking.status !== "pending_confirmation") throw new HttpError(409,"Booking is not waiting for confirmation");
          if (!isProvider) throw new HttpError(403,"Only the provider can confirm a booking");
          await client.query("update bookings set status='confirmed',updated_at=now() where id=$1",[booking.id]);
        } else if (action === "complete") {
          if (booking.status !== "confirmed" && booking.status !== "in_progress") throw new HttpError(409,"Only confirmed bookings can be completed");
          if (!isOwner) throw new HttpError(403,"Only the owner can mark a booking completed");
          await client.query("update bookings set status='completed',completed_at=now(),updated_at=now() where id=$1",[booking.id]);
          await client.query("update requests set status='completed',updated_at=now() where id=$1",[booking.request_id]);
        } else {
          if (!["pending_confirmation","confirmed","in_progress"].includes(booking.status)) throw new HttpError(409,"Booking cannot be cancelled now");
          const next = isOwner ? "cancelled_by_owner" : "cancelled_by_provider";
          await client.query("update bookings set status=$2,updated_at=now() where id=$1",[booking.id,next]);
          await client.query("update requests set status='cancelled',updated_at=now() where id=$1",[booking.request_id]);
        }
        const updated = await client.query("select * from bookings where id=$1",[booking.id]);
        await client.query("commit");
        return send(res,200,{booking:bookingFromRow(updated.rows[0])},origin);
      } catch (error) {
        await client.query("rollback");
        throw error;
      } finally {
        client.release();
      }
    }
    if (path === "/api/offers" && req.method === "GET") {
      const requestId = url.searchParams.get("requestId");
      if (requestId && !/^[0-9a-f-]{36}$/i.test(requestId)) return send(res,400,{error:"Invalid requestId"},origin);
      const user = await currentUser(req);
      const visibility = user
        ? "(o.status in ('submitted','accepted') or o.provider_user_id=$2 or r.owner_user_id=$2)"
        : "o.status in ('submitted','accepted')";
      const rows = requestId
        ? await pool.query(`select o.* from offers o join requests r on r.id=o.request_id where o.request_id=$1 and ${visibility} order by o.total_ft asc`, user ? [requestId,user.id] : [requestId])
        : await pool.query(`select o.* from offers o join requests r on r.id=o.request_id where ${visibility.replaceAll("$2","$1")} order by o.created_at desc limit 200`, user ? [user.id] : []);
      return send(res,200,{offers:rows.rows.map(offerFromRow)},origin);
    }
    if (path === "/api/offers" && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const body = await readJson(req);
      if (!/^[0-9a-f-]{36}$/i.test(String(body.requestId || ""))) return send(res,400,{error:"requestId required"},origin);
      // Offer from the chosen role profile (a center account may offer as vet or walker).
      const profileRows = await pool.query(
        "select * from profiles where user_id=$1 and profile_type<>'owner' order by (profile_type=$2) desc, updated_at desc limit 1",
        [user.id, cleanText(body.profileType) || ""]
      );
      const profile = profileFromRow(profileRows.rows[0]);
      const completion = profileCompletion(profile, "provider");
      if (!completion.complete) return send(res,422,{error:"Minimum provider profile is incomplete",completion},origin);
      const offer = {...body, provider:profile.name, profileType:profile.type, experience:profile.experience};
      if (!validateOffer(offer)) {
        const noteLength = cleanText(offer.note).length;
        const termsLength = cleanText(offer.cancellation).length;
        const error = noteLength < 10 ? "Offer note needs at least 10 characters"
          : termsLength < 10 || termsLength > 300 ? "Cancellation terms need 10 to 300 characters"
          : "Offer prices must be zero or more";
        return send(res,400,{error},origin);
      }
      const reqRows = await pool.query("select * from requests where id=$1",[body.requestId]);
      const request = reqRows.rows[0];
      if (!request) return send(res,404,{error:"Request not found"},origin);
      if (request.owner_user_id === user.id) return send(res,409,{error:"You cannot send an offer on your own request"},origin);
      if (request.status !== "open") return send(res,409,{error:"This request is no longer open for offers"},origin);
      const existing = await pool.query("select status from offers where request_id=$1 and provider_user_id=$2",[body.requestId,user.id]);
      if (existing.rows[0] && !["submitted","declined","withdrawn"].includes(existing.rows[0].status)) {
        return send(res,409,{error:"This offer was already decided and cannot be changed"},origin);
      }
      const saved = await pool.query(
        `insert into offers(request_id,provider_profile_id,provider_user_id,provider_name,profile_type,experience_years,base_ft,extras_ft,medicine_ft,travel_ft,available_text,included_text,cancellation_terms)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         on conflict (request_id,provider_user_id) do update set provider_profile_id=excluded.provider_profile_id,provider_name=excluded.provider_name,profile_type=excluded.profile_type,experience_years=excluded.experience_years,status='submitted',base_ft=excluded.base_ft,extras_ft=excluded.extras_ft,medicine_ft=excluded.medicine_ft,travel_ft=excluded.travel_ft,available_text=excluded.available_text,included_text=excluded.included_text,cancellation_terms=excluded.cancellation_terms,updated_at=now()
         where offers.status in ('submitted','declined','withdrawn')
         returning *`,
        [body.requestId,profileRows.rows[0].id,user.id,profile.name,profile.type,profile.experience,
         Number(body.base),Number(body.extras||0),Number(body.medicine||0),Number(body.travel||0),
         cleanText(body.available)||null,cleanText(body.note),cleanText(body.cancellation)]
      );
      if (!saved.rows[0]) return send(res,409,{error:"This offer was already decided and cannot be changed"},origin);
      return send(res,201,{offer:offerFromRow(saved.rows[0])},origin);
    }
    const offerWithdraw = path.match(/^\/api\/offers\/([0-9a-f-]{36})\/withdraw$/i);
    if (offerWithdraw && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const rows = await pool.query("select * from offers where id=$1 and provider_user_id=$2 for update",[offerWithdraw[1],user.id]);
      const offer = rows.rows[0];
      if (!offer) return send(res,404,{error:"Offer not found or not yours"},origin);
      if (offer.status !== "submitted") return send(res,409,{error:"Only submitted offers can be withdrawn"},origin);
      await pool.query("update offers set status='withdrawn',updated_at=now() where id=$1",[offer.id]);
      return send(res,200,{ok:true},origin);
    }
    const offerDecline = path.match(/^\/api\/offers\/([0-9a-f-]{36})\/decline$/i);
    if (offerDecline && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const rows = await pool.query(
        "select o.* from offers o join requests r on r.id=o.request_id where o.id=$1 and r.owner_user_id=$2 and r.status='open' for update of o",
        [offerDecline[1],user.id]);
      const offer = rows.rows[0];
      if (!offer) return send(res,404,{error:"Offer not found on your open request"},origin);
      if (offer.status !== "submitted") return send(res,409,{error:"Only submitted offers can be declined"},origin);
      await pool.query("update offers set status='declined',updated_at=now() where id=$1",[offer.id]);
      return send(res,200,{ok:true},origin);
    }
    if (path === "/api/reviews" && req.method === "GET") {
      const rows = await pool.query("select * from reviews where status='published' order by created_at desc limit 200");
      return send(res,200,{reviews:rows.rows.map(reviewFromRow)},origin);
    }
    if (path === "/api/reviews" && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const body = await readJson(req);
      if (!/^[0-9a-f-]{36}$/i.test(String(body.bookingId || ""))) return send(res,400,{error:"A completed booking is required to review"},origin);
      const bookingRows = await pool.query("select * from bookings where id=$1",[body.bookingId]);
      const booking = bookingRows.rows[0];
      if (!booking) return send(res,404,{error:"Booking not found"},origin);
      if (booking.owner_user_id !== user.id && booking.provider_user_id !== user.id) return send(res,403,{error:"Only booking participants can review"},origin);
      if (booking.status !== "completed") return send(res,409,{error:"Reviews are only allowed after the booking is completed"},origin);
      // Names are copied from the booking's offer and request, never trusted from the browser.
      // The owner reviews the provider; the provider reviews the owner (provider_name is then the owner's name).
      const offerRows = await pool.query("select provider_name from offers where id=$1",[booking.offer_id]);
      const requestRows = await pool.query("select owner_name from requests where id=$1",[booking.request_id]);
      const providerName = booking.provider_user_id === user.id
        ? (requestRows.rows[0]?.owner_name || cleanText(body.providerName))
        : (offerRows.rows[0]?.provider_name || cleanText(body.providerName));
      const profileRows = await pool.query("select id,display_name from profiles where user_id=$1 and (($2::boolean and profile_type<>'owner') or (not $2::boolean and profile_type='owner')) order by updated_at desc limit 1",[user.id,booking.provider_user_id === user.id]);
      const reviewerName = profileRows.rows[0]?.display_name || cleanText(body.reviewerName);
      if (!validateReview({...body, reviewerName, providerName})) return send(res,400,{error:"Review needs your profile name, rating 1 to 5, title and at least 20 characters"},origin);
      const reviewId = /^[0-9a-f-]{36}$/i.test(String(body.id || "")) ? body.id : null;
      const saved = await pool.query(
        `insert into reviews(id,booking_id,request_id,reviewer_user_id,reviewer_profile_id,reviewer_name,provider_name,context,rating,title,body)
         values (coalesce($1::uuid, gen_random_uuid()),$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         on conflict (booking_id,reviewer_user_id) where booking_id is not null do update set rating=excluded.rating,title=excluded.title,body=excluded.body,context=excluded.context,updated_at=now()
         where reviews.id=excluded.id
         returning *`,
        [reviewId,booking.id,booking.request_id,user.id,profileRows.rows[0]?.id || null,reviewerName,providerName,
         cleanText(body.context)||null,Number(body.rating),cleanText(body.title),cleanText(body.body)]
      ).catch(error => {
        if (error.code === "23505") throw new HttpError(409,"You already reviewed this booking");
        throw error;
      });
      if (!saved.rows[0]) return send(res,409,{error:"You already reviewed this booking"},origin);
      return send(res,201,{review:reviewFromRow(saved.rows[0])},origin);
    }
    if (path === "/api/notifications" && req.method === "GET") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const rows = await pool.query(
        `select n.id, n.request_id, n.profile_type, r.title as request_title, r.city_name, r.service, n.created_at, n.read_at
         from notifications n join requests r on r.id = n.request_id
         where n.user_id=$1 and r.status='open' order by n.created_at desc limit 50`,[user.id]);
      return send(res,200,{notifications:rows.rows},origin);
    }
    if (path === "/api/notifications/read" && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      await pool.query("update notifications set read_at=now() where user_id=$1 and read_at is null",[user.id]);
      return send(res,200,{ok:true},origin);
    }
    if (path === "/api/reports" && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const body = await readJson(req);
      const targetTypes = ["request","offer","review","profile"];
      if (!targetTypes.includes(body.targetType) || !/^[0-9a-f-]{36}$/i.test(String(body.targetId || ""))) {
        return send(res,400,{error:"A valid targetType and targetId are required"},origin);
      }
      const reason = cleanText(body.reason);
      if (reason.length < 5 || reason.length > 1000) return send(res,400,{error:"Describe the problem in 5 to 1000 characters"},origin);
      const table = {request:"requests",offer:"offers",review:"reviews",profile:"profiles"}[body.targetType];
      const target = await pool.query(`select id from ${table} where id=$1`,[body.targetId]);
      if (!target.rows[0]) return send(res,404,{error:"Reported content not found"},origin);
      const saved = await pool.query(
        `insert into reports(reporter_user_id,target_type,target_id,reason) values ($1,$2,$3,$4)
         on conflict (reporter_user_id,target_type,target_id) do update set reason=excluded.reason,updated_at=now()
         returning id,status`,
        [user.id,body.targetType,body.targetId,reason]
      );
      return send(res,201,{report:saved.rows[0]},origin);
    }
    const reviewMatch = path.match(/^\/api\/reviews\/([0-9a-f-]{36})$/i);
    if (reviewMatch && (req.method === "PATCH" || req.method === "DELETE")) {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      if (req.method === "DELETE") {
        const deleted = await pool.query("delete from reviews where id=$1 and reviewer_user_id=$2",[reviewMatch[1],user.id]);
        return send(res,deleted.rowCount ? 200 : 404,{ok:Boolean(deleted.rowCount)},origin);
      }
      const body = await readJson(req);
      const existing = await pool.query("select reviewer_name,provider_name from reviews where id=$1 and reviewer_user_id=$2",[reviewMatch[1],user.id]);
      if (!existing.rows[0]) return send(res,404,{error:"Review not found or not yours"},origin);
      if (!validateReview({...body, reviewerName: existing.rows[0].reviewer_name, providerName: existing.rows[0].provider_name})) {
        return send(res,400,{error:"Review needs a rating 1 to 5, title and at least 20 characters"},origin);
      }
      const saved = await pool.query(
        `update reviews set context=$1,rating=$2,title=$3,body=$4,updated_at=now()
         where id=$5 and reviewer_user_id=$6 returning *`,
        [cleanText(body.context)||null,Number(body.rating),cleanText(body.title),cleanText(body.body),reviewMatch[1],user.id]
      );
      if (!saved.rows[0]) return send(res,404,{error:"Review not found or not yours"},origin);
      return send(res,200,{review:reviewFromRow(saved.rows[0])},origin);
    }
    return send(res,404,{error:"Not found"},origin);
  } catch (error) {
    if (error instanceof HttpError) return send(res, error.status, {error:error.message}, origin);
    if (error?.code === "23514" || error?.code === "23503" || error?.code === "23505") {
      return send(res, 409, {error:"Request conflicts with a PawBid rule"}, origin);
    }
    console.error(error);
    return send(res,500,{error:"Server error"},origin);
  }
});
if (process.env.RUN_MIGRATIONS_ON_START === "true") await migrate(pool);
if (process.env.RUN_SEEDS_ON_START === "true") await seed(pool);
server.listen(port, () => console.log(`PawBid API listening on ${port}`));
