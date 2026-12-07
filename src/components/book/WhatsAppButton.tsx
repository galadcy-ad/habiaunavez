import { MessageCircle } from "lucide-react";
import { whatsappUrl } from "@/lib/contact";

export function WhatsAppButton({ message, label }: { message: string; label: string }) {
  return (
    <a
      href={whatsappUrl(message)}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1fa855] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-transform hover:-translate-y-0.5"
    >
      <MessageCircle className="h-5 w-5" /> {label}
    </a>
  );
}
