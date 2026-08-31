import "./styles.css";
import "maplibre-gl/dist/maplibre-gl.css";
export const metadata = { title: "Smith Family Adventure 2026", description: "Private family travel hub" };
export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
