import { createFileRoute } from "@tanstack/react-router";
import { H2, LegalPage } from "@/components/legal/LegalPage";
import { LEGAL, supportContact } from "@/lib/legal-info";

export const Route = createFileRoute("/terminos")({
  head: () => ({
    meta: [
      { title: "Términos y condiciones — Había una vez" },
      { name: "description", content: "Términos y condiciones de compra y uso de Había una vez." },
    ],
  }),
  component: Terms,
});

function Terms() {
  return (
    <LegalPage title="Términos y condiciones">
      <p>
        Estos términos regulan el uso del sitio {LEGAL.site} y la compra de los cuentos digitales de{" "}
        {LEGAL.brand}, una marca de {LEGAL.owner} ({LEGAL.country}). Al usar el sitio o comprar un
        cuento aceptas estos términos.
      </p>

      <H2>1. Qué ofrecemos</H2>
      <p>
        Creamos un libro infantil digital, ilustrado y bilingüe (español e inglés), a partir de las
        respuestas que nos das en el cuestionario: nombre, edad, apariencia, personalidad y
        preferencias de la historia. El texto y las ilustraciones se generan con herramientas de
        inteligencia artificial, por lo que cada libro es único y puede presentar pequeñas
        variaciones de estilo entre una página y otra.
      </p>

      <H2>2. Vista previa y compra</H2>
      <p>
        Antes de pagar puedes ver gratis la portada y las primeras páginas de tu cuento. El libro
        completo se libera al confirmarse el pago. Los extras opcionales (versión para colorear y
        personajes adicionales) solo se incluyen si los eliges y los pagas.
      </p>
      <p>
        Los pagos se procesan a través de Hotmart, que actúa como plataforma de pago. Al pagar
        aceptas también los términos de Hotmart. Nosotros no recibimos ni guardamos los datos de tu
        tarjeta.
      </p>

      <H2>3. Entrega</H2>
      <p>
        El libro es un producto digital. Al confirmarse el pago se abre en la página{" "}
        <a href="/mi-libro" className="underline">
          {LEGAL.site}/mi-libro
        </a>
        , donde puedes leerlo y descargarlo en PDF las veces que quieras ingresando el correo con el
        que compraste. Normalmente está listo en pocos minutos. No enviamos libros impresos.
      </p>

      <H2>4. Tu responsabilidad sobre los datos</H2>
      <p>
        Debes ser mayor de edad y ser madre, padre, tutor o familiar autorizado del niño o niña para
        quien creas el cuento. No ingreses datos que no sean necesarios para la historia (por
        ejemplo, apellidos, direcciones o documentos). No uses el servicio para crear contenido
        ofensivo, que dañe a terceros o que infrinja derechos de otras personas.
      </p>

      <H2>5. Uso del libro</H2>
      <p>
        El libro es para uso personal y familiar: puedes leerlo, imprimirlo en casa y regalarlo. No
        está permitido revenderlo, distribuirlo comercialmente ni usar sus ilustraciones con fines
        comerciales. La marca, el diseño del sitio y los textos de esta página pertenecen a{" "}
        {LEGAL.owner}.
      </p>

      <H2>6. Garantía y reembolsos</H2>
      <p>
        Tienes {LEGAL.refundDays} días de garantía desde la compra. Los detalles están en nuestra{" "}
        <a href="/reembolsos" className="underline">
          política de reembolsos
        </a>
        .
      </p>

      <H2>7. Limitación de responsabilidad</H2>
      <p>
        Hacemos todo lo posible para que el servicio funcione sin interrupciones, pero puede haber
        demoras por causas técnicas o de proveedores externos. Si tu libro no se entrega, te
        ayudamos a resolverlo o te devolvemos el dinero dentro del plazo de garantía. Nuestra
        responsabilidad se limita al valor que pagaste por el libro.
      </p>

      <H2>8. Cambios</H2>
      <p>
        Podemos actualizar estos términos. La versión vigente es la publicada en esta página, con su
        fecha de actualización.
      </p>

      <H2>9. Contacto</H2>
      <p>Para cualquier consulta sobre tu compra, {supportContact()}.</p>
    </LegalPage>
  );
}
