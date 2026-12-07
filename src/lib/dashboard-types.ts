/** Tipos y cálculos compartidos del dashboard de Meta Ads. */

export type Metrics = {
  spend: number;
  impressions: number;
  reach: number;
  frequency: number;
  clicks: number;
  linkClicks: number;
  landingViews: number;
  viewContent: number;
  addToCart: number;
  checkouts: number;
  purchases: number;
  purchaseValue: number;
  leads: number;
  messages: number;
  firstReplies: number;
  engagement: number;
  reactions: number;
  comments: number;
  shares: number;
  saves: number;
  videoPlays: number;
  video25: number;
  video50: number;
  video75: number;
  video100: number;
  thruplays: number;
};

export function emptyMetrics(): Metrics {
  return {
    spend: 0,
    impressions: 0,
    reach: 0,
    frequency: 0,
    clicks: 0,
    linkClicks: 0,
    landingViews: 0,
    viewContent: 0,
    addToCart: 0,
    checkouts: 0,
    purchases: 0,
    purchaseValue: 0,
    leads: 0,
    messages: 0,
    firstReplies: 0,
    engagement: 0,
    reactions: 0,
    comments: 0,
    shares: 0,
    saves: 0,
    videoPlays: 0,
    video25: 0,
    video50: 0,
    video75: 0,
    video100: 0,
    thruplays: 0,
  };
}

export type DashLevel = "campaign" | "adset" | "ad";
export type DashBusiness = { id: string; name: string };
export type DashAccount = { id: string; name: string; currency: string; active: boolean };
export type DashCampaign = { id: string; name: string; objective: string; status: string };
export type DashOptions = {
  demo: boolean;
  businesses: DashBusiness[];
  accounts: DashAccount[];
  campaigns: DashCampaign[];
};
export type DashRow = {
  id: string;
  campaign: string;
  adset: string;
  ad: string;
  objective: string;
  metrics: Metrics;
};
export type Slice = { label: string; metrics: Metrics };
export type DashReport = {
  demo: boolean;
  since: string;
  until: string;
  previousSince: string;
  previousUntil: string;
  level: DashLevel;
  totals: Metrics;
  previous: Metrics;
  daily: { date: string; metrics: Metrics }[];
  rows: DashRow[];
  byObjective: Record<string, Metrics>;
  ages: Slice[];
  genders: Slice[];
  regions: Slice[];
  updatedAt: string;
};

/** Tipo de embudo según el objetivo final de la campaña. */
export type FunnelKind = "ventas" | "mensajes" | "leads" | "trafico";

export const FUNNEL_LABEL: Record<FunnelKind, string> = {
  ventas: "Ventas",
  mensajes: "Mensajes",
  leads: "Clientes potenciales",
  trafico: "Tráfico",
};

const SALES = ["OUTCOME_SALES", "CONVERSIONS", "PRODUCT_CATALOG_SALES"];
const LEADS = ["OUTCOME_LEADS", "LEAD_GENERATION"];
const MESSAGES = ["MESSAGES", "OUTCOME_ENGAGEMENT", "POST_ENGAGEMENT"];

/** Embudo que corresponde a un objetivo de Meta, afinado con los resultados reales. */
export function kindOf(objective: string, metrics: Metrics): FunnelKind {
  if (SALES.includes(objective)) {
    // Campaña de ventas que cierra por chat: sin compras en el píxel pero con conversaciones.
    return !metrics.purchases && !metrics.checkouts && metrics.messages ? "mensajes" : "ventas";
  }
  if (LEADS.includes(objective)) {
    return !metrics.leads && metrics.messages ? "mensajes" : "leads";
  }
  if (MESSAGES.includes(objective)) return metrics.messages ? "mensajes" : "trafico";
  if (metrics.purchases) return "ventas";
  if (metrics.leads) return "leads";
  if (metrics.messages) return "mensajes";
  return "trafico";
}

/** Elige el embudo automáticamente: el del objetivo que más inversión tiene en lo seleccionado. */
export function detectKind(byObjective: Record<string, Metrics>, totals: Metrics): FunnelKind {
  const spendByKind = new Map<FunnelKind, number>();
  for (const [objective, metrics] of Object.entries(byObjective)) {
    const kind = kindOf(objective, metrics);
    spendByKind.set(kind, (spendByKind.get(kind) ?? 0) + metrics.spend + 0.0001);
  }
  let best: FunnelKind | null = null;
  let bestSpend = -1;
  for (const [kind, spend] of spendByKind) {
    if (spend > bestSpend) {
      best = kind;
      bestSpend = spend;
    }
  }
  return best ?? kindOf("", totals);
}

/** Resultado final de cada embudo. */
export function resultOf(kind: FunnelKind, metrics: Metrics): number {
  if (kind === "ventas") return metrics.purchases;
  if (kind === "mensajes") return metrics.messages;
  if (kind === "leads") return metrics.leads;
  return metrics.landingViews || metrics.linkClicks;
}

export const RESULT_LABEL: Record<FunnelKind, string> = {
  ventas: "Compras",
  mensajes: "Mensajes iniciados",
  leads: "Clientes potenciales",
  trafico: "Visitas a la página",
};

export const COST_LABEL: Record<FunnelKind, string> = {
  ventas: "Costo por compra",
  mensajes: "Costo por mensaje",
  leads: "Costo por cliente potencial",
  trafico: "Costo por visita",
};

export type FunnelStep = { label: string; value: number };

export function funnelSteps(kind: FunnelKind, m: Metrics): FunnelStep[] {
  const top: FunnelStep[] = [
    { label: "Impresiones", value: m.impressions },
    { label: "Alcance", value: m.reach },
    { label: "Clics en el enlace", value: m.linkClicks },
  ];
  if (kind === "ventas") {
    return [
      ...top,
      { label: "Visitas a la página", value: m.landingViews },
      { label: "Vieron el producto", value: m.viewContent },
      { label: "Inicios de pago", value: m.checkouts },
      { label: "Compras", value: m.purchases },
    ];
  }
  if (kind === "mensajes") {
    return [
      ...top,
      { label: "Mensajes iniciados", value: m.messages },
      ...(m.firstReplies ? [{ label: "Primeras respuestas", value: m.firstReplies }] : []),
    ];
  }
  if (kind === "leads") {
    return [
      ...top,
      ...(m.landingViews ? [{ label: "Visitas a la página", value: m.landingViews }] : []),
      { label: "Clientes potenciales", value: m.leads },
    ];
  }
  return [...top, { label: "Visitas a la página", value: m.landingViews }];
}

export function ratio(a: number, b: number): number {
  return b ? a / b : 0;
}
