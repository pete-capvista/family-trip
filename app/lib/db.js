import { neon } from "@neondatabase/serverless";

export function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  return neon(process.env.DATABASE_URL);
}

export async function getTrip(slug = "family-trip-2026") {
  const sql = db();
  const trips = await sql`
    select id, slug, name, year
    from trips
    where slug = ${slug}
    limit 1
  `;
  if (!trips.length) return null;
  const trip = trips[0];

  const [stops, events, ideas] = await Promise.all([
    sql`
      select id, name,
             to_char(start_date, 'YYYY-MM-DD') as start_date,
             to_char(end_date, 'YYYY-MM-DD') as end_date,
             note, sort_order, latitude, longitude
      from stops
      where trip_id = ${trip.id}
      order by sort_order, start_date nulls last
    `,
    sql`
      select e.id, e.stop_id,
             to_char(e.event_date, 'YYYY-MM-DD') as date,
             case when e.event_time is null then '' else to_char(e.event_time, 'HH24:MI') end as time,
             e.title, e.location, e.latitude, e.longitude,
             e.status, e.notes, e.sort_order,
             s.name as destination
      from events e
      left join stops s on s.id = e.stop_id
      where e.trip_id = ${trip.id}
      order by e.event_date, e.event_time nulls last, e.sort_order
    `,
    sql`
      select i.id, i.stop_id, i.title,
             coalesce(i.destination, s.name) as dest,
             i.category as cat, i.notes, i.latitude, i.longitude
      from ideas i
      left join stops s on s.id = i.stop_id
      where i.trip_id = ${trip.id}
      order by i.created_at
    `
  ]);

  return { ...trip, stops, events, ideas };
}
