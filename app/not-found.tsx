import type { Metadata } from "next";
import NotFound from "@/components/lab/product/NotFound";

export const metadata: Metadata = { title: "Page not found · Finn Vangronsveld" };

export default function NotFoundPage() {
  return <NotFound />;
}
