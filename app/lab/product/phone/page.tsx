import type { Metadata } from "next";
import PhonePreview from "@/components/lab/product/PhonePreview";

export const metadata: Metadata = { title: "Phone model preview", robots: { index: false } };

export default function Page() {
  return <PhonePreview />;
}
