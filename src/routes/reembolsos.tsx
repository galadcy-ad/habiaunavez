import { createFileRoute } from "@tanstack/react-router";
import { H2, LegalPage } from "@/components/legal/LegalPage";
import { LEGAL, supportContact } from "@/lib/legal-info";

export const Route = createFileRoute("/reembolsos")({
  head: () => ({
    meta: [
      { title: "Política de reembolsos — Había una vez" },
      { name: "description", content: "Garantía y reembolsos de Había una vez." },
    ],
  }),
  component: Refunds,
});

function Refunds() {
  return (
    <LegalPage title="Política de reembolsos">
      <H2>Garantía de {LEGAL.refundDays} días</H2>
      <p>
        Si no estás conforme con tu cuento, puedes pedir el reembolso total dentro de los{" "}
        {LEGAL.refundDays} días siguientes a la compra, sin tener que explicar el motivo.
      </p>

      <H2>Cómo pedirlo</H2>
      <ol className="list-decimal space-y-1 pl-5">
        <li>
          Entra a{" "}
          <a href="https://consumer.hotmart.com" className="underline" rel="noreferrer">
            consumer.hotmart.com
          </a>{" "}
          con el correo de tu compra.
        </li>
        <li>
          Busca tu compra de &ldquo;{LEGAL.brand}&rdquo; y elige la opción de solicitar reembolso.
        </li>
        <li>Hotmart procesa la devolución por el mismo medio con el que pagaste.</li>
      </ol>
      <p>
        El tiempo en que el dinero vuelve a tu cuenta depende de tu banco o medio de pago. Si tienes
        problemas para hacerlo, {supportContact()}.
      </p>

      <H2>Antes de pedir un reembolso</H2>
      <p>
        Si algo no salió como esperabas (por ejemplo, un nombre mal escrito o el libro no terminó de
        cargar), escríbenos primero: muchas veces lo resolvemos rápido.
      </p>

      <H2>Qué pasa con el libro</H2>
      <p>
        Al aprobarse el reembolso, el acceso al libro en {LEGAL.site}/mi-libro se desactiva. Los
        extras comprados se reembolsan junto con el libro.
      </p>
    </LegalPage>
  );
}
