import { createFileRoute } from "@tanstack/react-router";
import { H2, LegalPage } from "@/components/legal/LegalPage";
import { LEGAL, supportContact } from "@/lib/legal-info";

export const Route = createFileRoute("/privacidad")({
  head: () => ({
    meta: [
      { title: "Política de privacidad — Había una vez" },
      { name: "description", content: "Cómo Había una vez usa y protege tus datos." },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <LegalPage title="Política de privacidad">
      <p>
        En {LEGAL.brand} ({LEGAL.owner}, {LEGAL.country}) cuidamos los datos que nos confías,
        especialmente los de los niños y niñas para quienes se crean los cuentos. Esta política
        explica qué datos usamos, para qué y con quién los compartimos.
      </p>

      <H2>1. Datos que recogemos</H2>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <strong>Datos del cuento:</strong> nombre de pila del niño o niña, rango de edad, género,
          rasgos de apariencia (piel, cabello, ojos), personalidad, temática y escenario elegidos,
          dedicatoria y, si los agregas, nombres y descripción de personajes extra.
        </li>
        <li>
          <strong>Datos de contacto:</strong> tu correo electrónico, para entregarte el libro y que
          puedas volver a abrirlo, y tu número de WhatsApp, para ayudarte con tu libro o tu pago.
        </li>
        <li>
          <strong>Datos de compra:</strong> Hotmart nos confirma el pago, el correo y el teléfono
          del comprador y la oferta comprada. No recibimos datos de tu tarjeta.
        </li>
        <li>
          <strong>Datos de navegación:</strong> dirección IP (para evitar abusos del servicio) y
          datos del píxel de Meta, descritos más abajo.
        </li>
      </ul>
      <p>No pedimos fotos, apellidos, direcciones ni documentos de identidad.</p>

      <H2>2. Para qué los usamos</H2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Escribir e ilustrar tu cuento personalizado.</li>
        <li>Entregarte el libro y permitirte descargarlo de nuevo.</li>
        <li>Confirmar pagos, gestionar reembolsos y darte soporte.</li>
        <li>Medir el resultado de nuestros anuncios y mejorar el sitio.</li>
      </ul>
      <p>No vendemos tus datos ni los usamos para crear perfiles de los niños.</p>

      <H2>3. Con quién los compartimos</H2>
      <p>Solo con los proveedores necesarios para prestar el servicio:</p>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <strong>Anthropic (Claude) y Google (Gemini):</strong> reciben los datos del cuento para
          generar el texto y las ilustraciones.
        </li>
        <li>
          <strong>Hotmart:</strong> procesa el pago y nos avisa cuando se aprueba.
        </li>
        <li>
          <strong>Vercel y Upstash:</strong> alojan el sitio y guardan tu pedido y tu libro.
        </li>
        <li>
          <strong>Meta:</strong> recibe datos de navegación mediante el píxel (ver punto 4).
        </li>
      </ul>
      <p>Estos proveedores pueden procesar datos fuera de {LEGAL.country}.</p>

      <H2>4. Píxel de Meta y cookies</H2>
      <p>
        Usamos el píxel de Meta para saber qué anuncios funcionan. Registra eventos como visitar la
        página, ver la vista previa o iniciar el pago, junto con datos técnicos de tu navegador. No
        enviamos a Meta los datos del niño o niña. Puedes limitar este seguimiento desde la
        configuración de anuncios de tu cuenta de Facebook o Instagram y desde tu navegador.
      </p>

      <H2>5. Cuánto tiempo los guardamos</H2>
      <p>
        Guardamos tu pedido y tu libro mientras puedas necesitar descargarlo, por un máximo de 2
        años, salvo que nos pidas borrarlos antes. Los datos de pago los conserva Hotmart según sus
        propias políticas.
      </p>

      <H2>6. Tus derechos</H2>
      <p>
        Puedes pedir acceder a tus datos, corregirlos o eliminarlos, incluido el libro creado,
        conforme a la Ley Orgánica de Protección de Datos Personales del Ecuador y a la ley
        aplicable en tu país. Para hacerlo, {supportContact()} indicando el correo con el que
        compraste.
      </p>

      <H2>7. Menores de edad</H2>
      <p>
        El servicio está dirigido a personas adultas que crean un cuento para un niño o niña. Los
        menores no deben usar el sitio por su cuenta.
      </p>

      <H2>8. Cambios</H2>
      <p>
        Si cambiamos esta política, publicaremos la nueva versión en esta página con su fecha de
        actualización.
      </p>
    </LegalPage>
  );
}
