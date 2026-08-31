import { getTrip } from "../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const trip = await getTrip();
    if (!trip) return Response.json({ error: "Trip not found" }, { status: 404 });
    return Response.json(trip, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not load the shared trip database." }, { status: 500 });
  }
}
