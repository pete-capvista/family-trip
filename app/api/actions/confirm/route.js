import { db, getTrip } from "../../../lib/db";

function cleanEvent(event = {}) {
  return {
    date: event.date || null,
    time: event.time || null,
    title: event.title || null,
    location: event.location || null,
    status: event.status || "Planned",
    notes: event.notes || null,
    latitude: event.latitude ?? null,
    longitude: event.longitude ?? null
  };
}

export async function POST(req) {
  try {
    const { proposal } = await req.json();
    if (!proposal?.operations?.length) return Response.json({ error: "No proposed changes" }, { status: 400 });
    const sql = db();
    const trip = await getTrip();
    if (!trip) throw new Error("Trip not found");

    for (const op of proposal.operations) {
      if (op.action === "add_event" && op.event?.title && op.event?.date) {
        const e = cleanEvent(op.event);
        await sql`
          insert into events (trip_id, event_date, event_time, title, location, status, notes, latitude, longitude)
          values (${trip.id}, ${e.date}, ${e.time}, ${e.title}, ${e.location}, ${e.status}, ${e.notes}, ${e.latitude}, ${e.longitude})
        `;
      }

      if (op.action === "update_event" && op.match_title) {
        const match = trip.events.find(e => e.title.toLowerCase().includes(op.match_title.toLowerCase()));
        if (match) {
          const patch = { ...match, ...Object.fromEntries(Object.entries(op.event || {}).filter(([,v]) => v !== null)) };
          await sql`
            update events set
              event_date = ${patch.date}, event_time = ${patch.time || null}, title = ${patch.title},
              location = ${patch.location || null}, status = ${patch.status || "Planned"}, notes = ${patch.notes || null},
              latitude = ${patch.latitude ?? null}, longitude = ${patch.longitude ?? null}, updated_at = now()
            where id = ${match.id}
          `;
        }
      }

      if (op.action === "delete_event" && op.match_title) {
        const match = trip.events.find(e => e.title.toLowerCase().includes(op.match_title.toLowerCase()));
        if (match) await sql`delete from events where id = ${match.id}`;
      }

      if (op.action === "add_idea" && op.idea?.title) {
        await sql`
          insert into ideas (trip_id, title, destination, category, notes)
          values (${trip.id}, ${op.idea.title}, ${op.idea.dest || null}, ${op.idea.cat || null}, ${op.idea.notes || null})
        `;
      }

      if (op.action === "delete_idea" && op.match_title) {
        const match = trip.ideas.find(i => i.title.toLowerCase().includes(op.match_title.toLowerCase()));
        if (match) await sql`delete from ideas where id = ${match.id}`;
      }
    }

    return Response.json({ ok: true, trip: await getTrip() });
  } catch (error) {
    console.error(error);
    return Response.json({ error: error.message || "Could not apply proposed changes" }, { status: 500 });
  }
}
