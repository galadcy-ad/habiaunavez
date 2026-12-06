/** Datos del negocio que aparecen en las páginas legales. */
export const LEGAL = {
  brand: "Había una vez",
  owner: "Galadcy",
  country: "Ecuador",
  site: "habiaunavez.myri3.com",
  /** Correo de soporte. Vacío: se indica responder el correo de confirmación de Hotmart. */
  supportEmail: "galadcy@gmail.com",
  updatedAt: "6 de diciembre de 2026",
  refundDays: 7,
} as const;

export function supportContact(): string {
  return LEGAL.supportEmail
    ? `escríbenos a ${LEGAL.supportEmail}`
    : "responde el correo de confirmación de tu compra que te envía Hotmart";
}
