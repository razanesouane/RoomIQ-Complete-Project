const encoder = new TextEncoder();
const DAY = 24 * 60 * 60 * 1000;

function reply(data, status = 200) {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}

function failure(status, error) {
  return reply({ error }, status);
}

function randomHex(size) {
  return [...crypto.getRandomValues(new Uint8Array(size))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(value) {
  return new Uint8Array(value.match(/.{2}/g).map((pair) => parseInt(pair, 16)));
}

async function digestHex(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: fromHex(salt), iterations: 100000 },
    key,
    256,
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function equalHex(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function validDate(value) {
  if (!/^\d{4}-\d\d-\d\d$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function overlaps(a, ad, b, bd) {
  const minutes = (time) => {
    const [hours, mins] = time.split(":").map(Number);
    return hours * 60 + mins;
  };
  return minutes(a) < minutes(b) + bd && minutes(b) < minutes(a) + ad;
}

function roomOut(room) {
  return { ...room, features: JSON.parse(room.features), active: Boolean(room.active) };
}

function bookingOut(booking) {
  return {
    id: booking.id,
    roomId: booking.room_id,
    roomName: booking.room_name,
    building: booking.building,
    bookingDate: booking.booking_date,
    start: booking.start_time,
    duration: booking.duration,
    people: booking.people,
    status: booking.status,
    code: booking.code,
    email: booking.email,
  };
}

async function all(db, sql, ...values) {
  return (await db.prepare(sql).bind(...values).all()).results;
}

async function first(db, sql, ...values) {
  return db.prepare(sql).bind(...values).first();
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function getUser(request, db) {
  const match = /^Bearer ([\w-]+)$/.exec(request.headers.get("authorization") || "");
  if (!match) return null;
  const tokenHash = await digestHex(match[1]);
  return first(
    db,
    "SELECT u.id,u.email,u.name,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?",
    tokenHash,
    Date.now(),
  );
}

async function issue(user, db) {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  await db.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)")
    .bind(await digestHex(token), user.id, Date.now() + 14 * DAY).run();
  return token;
}

async function listedBookings(db, where, values = []) {
  const rows = await all(
    db,
    `SELECT b.*,r.name room_name,r.building,u.email FROM bookings b JOIN rooms r ON r.id=b.room_id JOIN users u ON u.id=b.user_id ${where} ORDER BY b.booking_date,b.start_time`,
    ...values,
  );
  return rows.map(bookingOut);
}

async function api(request, env) {
  const { pathname, searchParams } = new URL(request.url);
  const db = env.DB;

  if (request.method === "GET" && pathname === "/api/health") {
    return reply({ ok: true, service: "RoomIQ", database: "Cloudflare D1" });
  }

  if (request.method === "POST" && pathname === "/api/auth/register") {
    const body = await readJson(request);
    if (!body) return failure(400, "Request body must be valid JSON.");
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return failure(400, "Enter a valid email address.");
    if (password.length < 10 || password.length > 200) return failure(400, "Password must be at least 10 characters.");
    const salt = randomHex(16);
    const hash = await passwordHash(password, salt);
    const user = {
      id: crypto.randomUUID(),
      email,
      name: email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      role: "student",
    };
    try {
      await db.prepare("INSERT INTO users(id,email,name,salt,password_hash,role,created_at) VALUES(?,?,?,?,?,?,?)")
        .bind(user.id, email, user.name, salt, hash, user.role, new Date().toISOString()).run();
    } catch {
      return failure(409, "That email already has an account. Sign in instead.");
    }
    return reply({ token: await issue(user, db), user }, 201);
  }

  if (request.method === "POST" && pathname === "/api/auth/login") {
    const body = await readJson(request);
    if (!body) return failure(400, "Request body must be valid JSON.");
    const email = String(body.email || "").trim().toLowerCase();
    const user = await first(db, "SELECT id,email,name,role,salt,password_hash FROM users WHERE email=?", email);
    if (!user || !equalHex(user.password_hash, await passwordHash(String(body.password || ""), user.salt))) {
      return failure(401, "Email or password is incorrect.");
    }
    return reply({ token: await issue(user, db), user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  }

  if (request.method === "POST" && pathname === "/api/auth/logout") {
    const match = /^Bearer ([\w-]+)$/.exec(request.headers.get("authorization") || "");
    if (match) await db.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digestHex(match[1])).run();
    return reply({ ok: true });
  }

  if (!pathname.startsWith("/api/")) return null;
  const user = await getUser(request, db);
  if (!user) return failure(401, "Sign in to continue.");

  if (request.method === "GET" && pathname === "/api/me") {
    return reply({ user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  }

  if (request.method === "GET" && pathname === "/api/rooms") {
    const query = String(searchParams.get("q") || "").toLowerCase();
    let rooms = (await all(db, "SELECT * FROM rooms WHERE active=1 ORDER BY building,name")).map(roomOut);
    if (query) rooms = rooms.filter((room) => `${room.name} ${room.building} ${room.floor} ${room.features.join(" ")}`.toLowerCase().includes(query));
    return reply(rooms);
  }

  if (request.method === "GET" && pathname === "/api/availability") {
    const date = String(searchParams.get("date") || "");
    const start = String(searchParams.get("start") || "");
    const duration = Number(searchParams.get("duration"));
    const people = Number(searchParams.get("people"));
    const roomId = String(searchParams.get("roomId") || "");
    if (!validDate(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || !Number.isInteger(duration) || duration < 30 || !Number.isInteger(people) || people < 1) {
      return failure(400, "Choose a valid date, time, duration, and group size.");
    }
    const rooms = await all(db, "SELECT * FROM rooms WHERE active=1 AND capacity>=? ORDER BY building,name", people);
    const bookings = await all(db, "SELECT room_id,start_time,duration FROM bookings WHERE booking_date=? AND status IN('upcoming','checkedin')", date);
    const free = (id, time) => !bookings.some((booking) => booking.room_id === id && overlaps(time, duration, booking.start_time, booking.duration));
    const alternatives = rooms.filter((room) => room.id !== roomId && free(room.id, start)).slice(0, 4).map(roomOut);
    const slots = [];
    for (let minute = 480; minute <= 1260 && slots.length < 8; minute += 30) {
      const time = `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
      if (time !== start && minute + duration <= 1440 && free(roomId, time)) slots.push(time);
    }
    const selectedRoom = roomId ? await first(db, "SELECT id FROM rooms WHERE id=? AND active=1", roomId) : null;
    return reply({ rooms: alternatives, slots: selectedRoom ? slots : [] });
  }

  if (request.method === "GET" && pathname === "/api/bookings") {
    return reply(await listedBookings(db, "WHERE b.user_id=?", [user.id]));
  }

  if (request.method === "POST" && pathname === "/api/bookings") {
    const body = await readJson(request);
    if (!body) return failure(400, "Request body must be valid JSON.");
    const room = await first(db, "SELECT * FROM rooms WHERE id=? AND active=1", String(body.roomId || ""));
    if (!room) return failure(404, "That room is not available.");
    const date = String(body.date || "");
    const start = String(body.start || "");
    const duration = Number(body.duration);
    const people = Number(body.people);
    if (!validDate(date) || date < new Date().toISOString().slice(0, 10)) return failure(400, "Choose a valid date that is today or later.");
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || !Number.isInteger(duration) || duration < 30 || duration > 240 || !Number.isInteger(people) || people < 1 || people > room.capacity) {
      return failure(400, "Check the time, duration, and group size.");
    }
    const startMinutes = Number(start.slice(0, 2)) * 60 + Number(start.slice(3));
    if (startMinutes + duration > 1440) return failure(400, "Choose a time and duration that fit within the same day.");
    const conflicts = await all(db, "SELECT start_time,duration FROM bookings WHERE room_id=? AND booking_date=? AND status IN('upcoming','checkedin')", room.id, date);
    if (conflicts.some((booking) => overlaps(start, duration, booking.start_time, booking.duration))) {
      return failure(409, "That room is already reserved at that time. Choose another time.");
    }
    const id = crypto.randomUUID();
    const code = `RIQ-${randomHex(3).toUpperCase()}`;
    await db.prepare("INSERT INTO bookings(id,user_id,room_id,booking_date,start_time,duration,people,status,code,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)")
      .bind(id, user.id, room.id, date, start, duration, people, "upcoming", code, new Date().toISOString()).run();
    return reply({ id, roomId: room.id, roomName: room.name, building: room.building, bookingDate: date, start, duration, people, status: "upcoming", code, email: user.email }, 201);
  }

  const cancelMatch = /^\/api\/bookings\/([\w-]+)\/cancel$/.exec(pathname);
  if (request.method === "POST" && cancelMatch) {
    const booking = await first(db, "SELECT id FROM bookings WHERE id=? AND user_id=? AND status='upcoming'", cancelMatch[1], user.id);
    if (!booking) return failure(404, "Upcoming booking not found.");
    await db.prepare("UPDATE bookings SET status='cancelled' WHERE id=?").bind(booking.id).run();
    return reply({ ok: true });
  }

  return failure(404, "API route not found.");
}

export default {
  async fetch(request, env) {
    try {
      const response = await api(request, env);
      if (response) return response;
      const url = new URL(request.url);
      if (url.pathname === "/") url.pathname = "/app.html";
      if (request.method !== "GET" && request.method !== "HEAD") return failure(405, "Method not allowed.");
      if (url.pathname !== "/app.html" && !url.pathname.startsWith("/assets/")) return failure(404, "Not found.");
      return env.ASSETS.fetch(new Request(url.toString(), { method: request.method, headers: request.headers }));
    } catch (error) {
      console.error(error);
      return failure(500, "A server error occurred.");
    }
  },
};
