import HomeSections from "@/components/HomeSections";
import Christmas from "./Christmas";

export default function HomePreview({ serverNow, drops }) {
  return (
    <main className="section-flow">
      <Christmas serverNow={serverNow} drops={drops} />

      <HomeSections />
    </main>
  );
}
