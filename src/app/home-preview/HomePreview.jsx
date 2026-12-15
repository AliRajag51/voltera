import HomeSections from "@/components/HomeSections";
import Christmas from "./Christmas";

export default function HomePreview({ serverNow }) {
  return (
    <main className="section-flow">
      <Christmas serverNow={serverNow} />

      <HomeSections />
    </main>
  );
}
