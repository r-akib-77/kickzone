import type { Metadata } from "next";
import GalleryGrid from "@/components/gallery/GalleryGrid";
import { SectionHeading } from "@/components/ui/SectionHeading";

export const metadata: Metadata = {
  title: "Gallery | Kick-Zone Mirpur 12",
  description: "Photos from the Kick-Zone outdoor football turf in Mirpur 12, Dhaka.",
};

export default function GalleryPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <SectionHeading
        as="h1"
        kicker="Gallery"
        title={<>FEEL THE TURF.</>}
        sub="Photos from the Kick-Zone turf in Mirpur 12, Dhaka. Tap any photo for the fullscreen lightbox."
      />
      <div className="mt-8">
        <GalleryGrid />
      </div>
    </div>
  );
}
