import http from "node:http";
import { createPool, migrate, seed } from "./db.mjs";
import {
  cleanText, hashPassword, profileCompletion, signToken, tokenHash,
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

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024 * 1024) throw new Error("Request body too large");
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function currentUser(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const payload = verifyToken(token, jwtSecret);
  if (!payload?.sub) return null;
  const session = await pool.query(
    `select u.id,u.email from sessions s join users u on u.id=s.user_id
     where s.token_hash=$1 and s.user_id=$2 and s.revoked_at is null and s.expires_at > now()`,
    [tokenHash(token), payload.sub]
  );
  return session.rows[0] ? {...session.rows[0], token} : null;
}

function listValue(value) {
  if (Array.isArray(value)) return value.map(cleanText).filter(Boolean);
  return cleanText(value).split(",").map(cleanText).filter(Boolean);
}

function profileFromRow(row) {
  if (!row) return null;
  return {
    id: row.id, type: row.profile_type, name: row.display_name, country: row.country_code,
    city: row.city_name, languages: (row.languages || []).join(", "), experience: row.experience_years,
    services: (row.services || []).join(", "), about: row.about || "", petName: row.pet_name || "",
    petType: row.pet_type || "", petAge: row.pet_age_years, petWeight: row.pet_weight_kg,
    petTemperament: row.pet_temperament || "", minimumComplete: row.minimum_complete
  };
}

function requestFromRow(row) {
  return {
    id: row.id, owner: row.owner_name, petName: row.pet_name, petType: row.pet_type,
    service: row.service, title: row.title, details: row.details, country: row.country_code,
    city: row.city_name, district: row.district || "", locationType: row.location_type,
    date: row.preferred_date ? String(row.preferred_date).slice(0,10) : "",
    budgetMin: Number(row.budget_min_ft), budgetMax: Number(row.budget_max_ft),
    status: row.status, acceptedOfferId: row.accepted_offer_id, createdAt: row.created_at
  };
}

function offerFromRow(row) {
  return {
    id: row.id, requestId: row.request_id, provider: row.provider_name, profileType: row.profile_type,
    experience: row.experience_years, base: Number(row.base_ft), extras: Number(row.extras_ft),
    medicine: Number(row.medicine_ft), travel: Number(row.travel_ft), total: Number(row.total_ft),
    available: row.available_text || "", note: row.included_text, status: row.status, createdAt: row.created_at
  };
}

function reviewFromRow(row) {
  return {
    id: row.id, reviewerName: row.reviewer_name, providerName: row.provider_name,
    context: row.context || "", rating: row.rating, title: row.title, body: row.body,
    requestId: row.request_id, createdAt: row.created_at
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
      return send(res,200,{user:{id:user.id,email:user.email}},origin);
    }

    if (path === "/api/profiles" && req.method === "GET") {
      const rows = await pool.query("select * from profiles order by updated_at desc limit 200");
      return send(res,200,{profiles:rows.rows.map(profileFromRow)},origin);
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
      const mode = body.type === "owner" ? "owner" : "provider";
      const completion = profileCompletion(body, mode);
      if (!body.type || !cleanText(body.name) || !/^[A-Z]{2}$/.test(cleanText(body.country)) || !cleanText(body.city)) {
        return send(res,400,{error:"Profile type, name, country and city are required",completion},origin);
      }
      await pool.query("insert into countries(code,name_en,active) values ($1,$1,false) on conflict (code) do nothing",[body.country]);
      const saved = await pool.query(
        `insert into profiles(user_id,profile_type,display_name,country_code,city_name,languages,experience_years,services,about,pet_name,pet_type,pet_age_years,pet_weight_kg,pet_temperament,minimum_complete,updated_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,now())
         on conflict (user_id,profile_type) do update set display_name=excluded.display_name,country_code=excluded.country_code,city_name=excluded.city_name,languages=excluded.languages,experience_years=excluded.experience_years,services=excluded.services,about=excluded.about,pet_name=excluded.pet_name,pet_type=excluded.pet_type,pet_age_years=excluded.pet_age_years,pet_weight_kg=excluded.pet_weight_kg,pet_temperament=excluded.pet_temperament,minimum_complete=excluded.minimum_complete,updated_at=now()
         returning *`,
        [user.id,body.type,cleanText(body.name),body.country,cleanText(body.city),listValue(body.languages),
         body.experience === "" || body.experience == null ? null : Number(body.experience),listValue(body.services),
         cleanText(body.about),cleanText(body.petName) || null,body.petType || null,
         body.petAge === "" || body.petAge == null ? null : Number(body.petAge),
         body.petWeight === "" || body.petWeight == null ? null : Number(body.petWeight),
         cleanText(body.petTemperament) || null,completion.complete]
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
      const saved = await pool.query(
        `insert into pets(owner_profile_id,owner_user_id,name,pet_type,breed,age_years,weight_kg,temperament,medical_notes)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *`,
        [profile.rows[0].id,user.id,cleanText(body.name),body.petType,cleanText(body.breed)||null,
         body.ageYears == null ? null : Number(body.ageYears),body.weightKg == null ? null : Number(body.weightKg),
         cleanText(body.temperament)||null,cleanText(body.medicalNotes)||null]
      );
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
      const rows = await pool.query("select * from requests where status in ('open','accepted') order by created_at desc limit 200");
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
      if (!validateRequest(request)) return send(res,400,{error:"Invalid request"},origin);
      await pool.query("insert into countries(code,name_en,active) values ($1,$1,false) on conflict (code) do nothing",[request.country]);
      const saved = await pool.query(
        `insert into requests(owner_profile_id,owner_user_id,owner_name,pet_name,pet_type,service,title,details,country_code,city_name,district,location_type,preferred_date,budget_min_ft,budget_max_ft)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning *`,
        [profileRows.rows[0].id,user.id,profile.name,cleanText(request.petName),request.petType,request.service,
         cleanText(request.title),cleanText(request.details),request.country,cleanText(request.city),
         cleanText(request.district)||null,request.locationType,request.date||null,Number(request.budgetMin),Number(request.budgetMax)]
      );
      return send(res,201,{request:requestFromRow(saved.rows[0])},origin);
    }

    const requestMatch = path.match(/^\/api\/requests\/([0-9a-f-]{36})$/i);
    if (requestMatch && req.method === "GET") {
      const rows = await pool.query("select * from requests where id=$1",[requestMatch[1]]);
      if (!rows.rows[0]) return send(res,404,{error:"Request not found"},origin);
      return send(res,200,{request:requestFromRow(rows.rows[0])},origin);
    }

    const acceptMatch = path.match(/^\/api\/requests\/([0-9a-f-]{36})\/accept$/i);
    if (acceptMatch && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const body = await readJson(req);
      const client = await pool.connect();
      try {
        await client.query("begin");
        const reqRows = await client.query("select * from requests where id=$1 and owner_user_id=$2 for update",[acceptMatch[1],user.id]);
        if (!reqRows.rows[0]) throw Object.assign(new Error("Request not found or not yours"),{status:404});
        const offerRows = await client.query("select * from offers where id=$1 and request_id=$2",[body.offerId,acceptMatch[1]]);
        if (!offerRows.rows[0]) throw Object.assign(new Error("Offer not found"),{status:404});
        const offer = offerRows.rows[0];
        await client.query("update offers set status='declined',updated_at=now() where request_id=$1 and id<>$2 and status='submitted'",[acceptMatch[1],body.offerId]);
        await client.query("update offers set status='accepted',updated_at=now() where id=$1",[body.offerId]);
        await client.query("update requests set status='accepted',accepted_offer_id=$1,updated_at=now() where id=$2",[body.offerId,acceptMatch[1]]);
        await client.query(
          `insert into bookings(request_id,offer_id,owner_user_id,provider_user_id,accepted_total_ft,currency)
           values ($1,$2,$3,$4,$5,$6) on conflict (request_id) do update set offer_id=excluded.offer_id,provider_user_id=excluded.provider_user_id,accepted_total_ft=excluded.accepted_total_ft,updated_at=now()`,
          [acceptMatch[1],body.offerId,user.id,offer.provider_user_id,offer.total_ft,offer.currency]
        );
        await client.query("commit");
        return send(res,200,{ok:true},origin);
      } catch (error) {
        await client.query("rollback");
        return send(res,error.status || 400,{error:error.message},origin);
      } finally {
        client.release();
      }
    }

    if (path === "/api/offers" && req.method === "GET") {
      const requestId = url.searchParams.get("requestId");
      const rows = requestId
        ? await pool.query("select * from offers where request_id=$1 order by total_ft asc",[requestId])
        : await pool.query("select * from offers where status in ('submitted','accepted') order by created_at desc limit 200");
      return send(res,200,{offers:rows.rows.map(offerFromRow)},origin);
    }

    if (path === "/api/offers" && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const body = await readJson(req);
      const profileRows = await pool.query(
        "select * from profiles where user_id=$1 and profile_type<>'owner' order by updated_at desc limit 1",[user.id]
      );
      const profile = profileFromRow(profileRows.rows[0]);
      const completion = profileCompletion(profile, "provider");
      if (!completion.complete) return send(res,422,{error:"Minimum provider profile is incomplete",completion},origin);
      const offer = {...body, provider:profile.name, profileType:profile.type, experience:profile.experience};
      if (!validateOffer(offer) || !body.requestId) return send(res,400,{error:"Invalid offer"},origin);
      const saved = await pool.query(
        `insert into offers(request_id,provider_profile_id,provider_user_id,provider_name,profile_type,experience_years,base_ft,extras_ft,medicine_ft,travel_ft,available_text,included_text)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         on conflict (request_id,provider_user_id) do update set base_ft=excluded.base_ft,extras_ft=excluded.extras_ft,medicine_ft=excluded.medicine_ft,travel_ft=excluded.travel_ft,available_text=excluded.available_text,included_text=excluded.included_text,status='submitted',updated_at=now()
         returning *`,
        [body.requestId,profileRows.rows[0].id,user.id,profile.name,profile.type,profile.experience,
         Number(body.base),Number(body.extras||0),Number(body.medicine||0),Number(body.travel||0),
         cleanText(body.available)||null,cleanText(body.note)]
      );
      return send(res,201,{offer:offerFromRow(saved.rows[0])},origin);
    }

    if (path === "/api/reviews" && req.method === "GET") {
      const rows = await pool.query("select * from reviews where status='published' order by created_at desc limit 200");
      return send(res,200,{reviews:rows.rows.map(reviewFromRow)},origin);
    }

    if (path === "/api/reviews" && req.method === "POST") {
      const user = await currentUser(req);
      if (!user) return send(res,401,{error:"Sign in required"},origin);
      const body = await readJson(req);
      if (!validateReview(body)) return send(res,400,{error:"Review needs provider, rating 1 to 5, title and at least 20 characters"},origin);
      const saved = await pool.query(
        `insert into reviews(request_id,reviewer_user_id,reviewer_name,provider_name,context,rating,title,body)
         values ($1,$2,$3,$4,$5,$6,$7,$8) returning *`,
        [body.requestId || null,user.id,cleanText(body.reviewerName),cleanText(body.providerName),
         cleanText(body.context)||null,Number(body.rating),cleanText(body.title),cleanText(body.body)]
      );
      return send(res,201,{review:reviewFromRow(saved.rows[0])},origin);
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
      if (!validateReview(body)) return send(res,400,{error:"Invalid review"},origin);
      const saved = await pool.query(
        `update reviews set provider_name=$1,context=$2,rating=$3,title=$4,body=$5,updated_at=now()
         where id=$6 and reviewer_user_id=$7 returning *`,
        [cleanText(body.providerName),cleanText(body.context)||null,Number(body.rating),cleanText(body.title),cleanText(body.body),reviewMatch[1],user.id]
      );
      if (!saved.rows[0]) return send(res,404,{error:"Review not found or not yours"},origin);
      return send(res,200,{review:reviewFromRow(saved.rows[0])},origin);
    }

    return send(res,404,{error:"Not found"},origin);
  } catch (error) {
    console.error(error);
    return send(res,500,{error:"Server error"},origin);
  }
});

if (process.env.RUN_MIGRATIONS_ON_START === "true") await migrate(pool);
if (process.env.RUN_SEEDS_ON_START === "true") await seed(pool);

server.listen(port, () => console.log(`PawBid API listening on ${port}`));
