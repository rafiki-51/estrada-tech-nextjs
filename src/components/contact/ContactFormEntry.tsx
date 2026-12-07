"use client";

import { useSearchParams } from "next/navigation";
import { parseContactContext } from "@/lib/contact/navigation";
import { ContactForm } from "./ContactForm";

export function ContactFormEntry() {
  const query = useSearchParams();
  return <ContactForm context={parseContactContext(query)} />;
}
