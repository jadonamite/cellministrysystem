import type { Metadata } from "next";
import { FrontPage } from "@/components/site/front/FrontPage";
import { Takeover } from "@/components/site/front/Takeover";
import { JoinUs } from "@/components/site/join-us";
import { Excerpts } from "@/components/site/excerpts";
import { ListenIn } from "@/components/site/listen-in";
import { LiveEvent } from "@/components/site/live-event";
import { Gallery } from "@/components/site/gallery";
import { SiteFooter } from "@/components/site/footer";
import { galleryNow } from "@/lib/gallery-source";

export const metadata: Metadata = {
  title: "BLWZONEG",
  description: "BLW Campus Ministry, Zone G: services, messages, events and moments from the zone.",
};

// re-rendered hourly, so the gallery picks up new uploads and its next rotation
export const revalidate = 3600;

// opening and photo hero, the cream sections, then the footer rising over the gallery
export default async function LandingPage() {
  const photos = await galleryNow();
  return (
    <>
      <FrontPage photos={photos.map((p) => (p.image.kind === "local" ? p.image.src.src : `/gallery-photo/${p.image.id}/480`))} />
      <JoinUs />
      <Excerpts />
      <ListenIn />
      <LiveEvent />
      <Takeover under={<Gallery photos={photos} />} over={<SiteFooter landing />} />
    </>
  );
}
