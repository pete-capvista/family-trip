import { db } from "../../lib/db";

async function tripId(sql) {
  const rows = await sql`select id from trips where slug = 'family-trip-2026' limit 1`;
  if (!rows.length) throw new Error("Trip not found");
  return rows[0].id;
}

export async function POST(req) {
  try {
    const body = await req.json();
    const sql = db();
    const tid = await tripId(sql);
    const rows = await sql`
      insert into events (trip_id, stop_id, event_date, event_time, title, location, status, notes, latitude, longitude)
      values (
        ${tid}, ${body.stop_id || null}, ${body.date}, ${body.time || null}, ${body.title},
        ${body.location || null}, ${body.status || "Planned"}, ${body.notes || null},
        ${body.latitude === "" || body.latitude == null ? null : Number(body.latitude)}, ${body.longitude === "" || body.longitude == null ? null : Number(body.longitude)}
      )
      returning id
    `;
    return Response.json({ ok: true, id: rows[0].id });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error.message || "Could not create event" }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const body = await req.json();
    if (!body.id) return Response.json({ error: "Event id is required" }, { status: 400 });
    const sql = db();
    await sql`
      update events set
        stop_id = ${body.stop_id || null},
        event_date = ${body.date},
        event_time = ${body.time || null},
        title = ${body.title},
        location = ${body.location || null},
        status = ${body.status || "Planned"},
        notes = ${body.notes || null},
        latitude = ${body.latitude === "" || body.latitude == null ? null : Number(body.latitude)},
        longitude = ${body.longitude === "" || body.longitude == null ? null : Number(body.longitude)},
        updated_at = now()
      where id = ${body.id}
    `;
    return Response.json({ ok: true });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error.message || "Could not update event" }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const { id } = await req.json();
    if (!id) return Response.json({ error: "Event id is required" }, { status: 400 });
    const sql = db();
    await sql`delete from events where id = ${id}`;
    return Response.json({ ok: true });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error.message || "Could not delete event" }, { status: 500 });
  }
}
