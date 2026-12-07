import { MessageCircle } from "lucide-react";
import { whatsappUrl } from "@/lib/contact";

/** Botón flotante de WhatsApp para pedir ayuda desde cualquier parte de la página. */
export function WhatsAppFloat({ message }: { message: string }) {
  return (
    <a
      href={whatsappUrl(message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Pedir ayuda por WhatsApp"
      className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 rounded-full bg-[#1fa855] px-4 py-3 text-sm font-bold text-white shadow-lg transition-transform hover:-translate-y-0.5 print:hidden"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">¿Necesitas ayuda?</span>
    </a>
  );
}
