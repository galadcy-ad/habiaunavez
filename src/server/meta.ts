/**
 * Lectura de métricas de Meta Ads para el dashboard interno.
 * Usa la variable META_ACCESS_TOKEN (token con permiso ads_read). Solo lee: nunca crea ni cambia anuncios.
 * Sin token, devuelve datos de ejemplo para poder ver el diseño.
 */
import type {
  DashAccount,
  DashBusiness,
  DashCampaign,
  DashLevel,
  DashOptions,
  DashReport,
  DashRow,
  Metrics,
} from "@/lib/dashboard-types";
import { emptyMetrics } from "@/lib/dashboard-types";

type Json = Record<string, unknown>;

export class MetaError extends Error {
  constructor(
    message: string,
    public code: string,
  ) {
    super(message);
  }
}

export function hasMetaToken(): boolean {
  return Boolean(process.env["META_ACCESS_TOKEN"]);
}

/** Versión de la API de Meta. Sin versión en la URL, Meta usa la de la app, que puede estar vencida. */
const DEFAULT_API_VERSION = "v26.0";

function baseUrl(): string {
  const version = process.env["META_API_VERSION"] || DEFAULT_API_VERSION;
  return `https://graph.facebook.com/${version}`;
}

async function graph(path: string, params: Record<string, string> = {}): Promise<Json> {
  const token = process.env["META_ACCESS_TOKEN"];
  if (!token) throw new MetaError("Falta META_ACCESS_TOKEN", "meta_token_missing");
  const url = new URL(`${baseUrl()}/${path}`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  const body = (await response.json().catch(() => ({}))) as Json;
  if (!response.ok || body["error"]) {
    const error = (body["error"] ?? {}) as Json;
    const code = Number(error["code"]);
    const message = String(error["message"] ?? `HTTP ${response.status}`);
    if (code === 190) throw new MetaError(message, "meta_token_invalid");
    if (code === 10 || code === 200 || code === 3) throw new MetaError(message, "meta_permission");
    if (code === 4 || code === 17 || code === 80000 || code === 80004)
      throw new MetaError(message, "meta_rate_limit");
    throw new MetaError(message, "meta_error");
  }
  return body;
}

/** Recorre las páginas de un listado (con tope, para no quedarse en un bucle). */
async function graphAll(
  path: string,
  params: Record<string, string>,
  maxPages = 6,
): Promise<Json[]> {
  const rows: Json[] = [];
  let after = "";
  for (let page = 0; page < maxPages; page += 1) {
    const body = await graph(path, after ? { ...params, after } : params);
    rows.push(...((body["data"] as Json[] | undefined) ?? []));
    const paging = (body["paging"] ?? {}) as Json;
    const next = ((paging["cursors"] ?? {}) as Json)["after"];
    if (!paging["next"] || !next) break;
    after = String(next);
  }
  return rows;
}

const ACCOUNT_FIELDS = "account_id,name,currency,account_status";

function toAccount(row: Json): DashAccount {
  return {
    id: String(row["account_id"] ?? "").replace(/^act_/, ""),
    name: String(row["name"] ?? "Sin nombre"),
    currency: String(row["currency"] ?? "USD"),
    active: Number(row["account_status"]) === 1,
  };
}

function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/** Portafolios fijos (los de un token de usuario del sistema no aparecen en me/businesses). */
const DEFAULT_BUSINESS_IDS = ["1239678113500246"];

function configuredBusinessIds(): string[] {
  const fromEnv = (process.env["META_BUSINESS_IDS"] ?? "")
    .split(",")
    .map(onlyDigits)
    .filter(Boolean);
  return fromEnv.length ? fromEnv : DEFAULT_BUSINESS_IDS;
}

async function businessAccounts(business: string): Promise<Json[]> {
  const params = { fields: ACCOUNT_FIELDS, limit: "100" };
  const [owned, client] = await Promise.all([
    graphAll(`${business}/owned_ad_accounts`, params).catch(() => [] as Json[]),
    graphAll(`${business}/client_ad_accounts`, params).catch(() => [] as Json[]),
  ]);
  return [...owned, ...client];
}

export async function loadOptions(businessId: string, accountId: string): Promise<DashOptions> {
  if (!hasMetaToken()) return demoOptions();
  const businessRows = await graphAll("me/businesses", { fields: "id,name", limit: "100" }).catch(
    () => [] as Json[],
  );
  const businesses: DashBusiness[] = businessRows.map((row) => ({
    id: String(row["id"]),
    name: String(row["name"] ?? "Sin nombre"),
  }));
  for (const id of configuredBusinessIds()) {
    if (businesses.some((item) => item.id === id)) continue;
    const info = await graph(id, { fields: "name" }).catch(() => null);
    businesses.push({ id, name: info ? String(info["name"] ?? id) : `Portafolio ${id}` });
  }
  const business = onlyDigits(businessId);
  let accountRows: Json[];
  if (business) {
    accountRows = await businessAccounts(business);
  } else {
    accountRows = await graphAll("me/adaccounts", { fields: ACCOUNT_FIELDS, limit: "100" }).catch(
      () => [] as Json[],
    );
    const lists = await Promise.all(businesses.map((item) => businessAccounts(item.id)));
    accountRows.push(...lists.flat());
  }
  const seen = new Set<string>();
  const accounts = accountRows
    .map(toAccount)
    .filter((account) => account.id && !seen.has(account.id) && seen.add(account.id))
    .sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
  const account = onlyDigits(accountId);
  let campaigns: DashCampaign[] = [];
  if (account) {
    const rows = await graphAll(`act_${account}/campaigns`, {
      fields: "id,name,objective,effective_status",
      limit: "200",
    });
    campaigns = rows.map((row) => ({
      id: String(row["id"]),
      name: String(row["name"] ?? ""),
      objective: String(row["objective"] ?? ""),
      status: String(row["effective_status"] ?? ""),
    }));
  }
  return { demo: false, businesses, accounts, campaigns };
}

const METRIC_FIELDS = [
  "spend",
  "impressions",
  "reach",
  "frequency",
  "clicks",
  "inline_link_clicks",
  "actions",
  "action_values",
  "video_play_actions",
  "video_p25_watched_actions",
  "video_p50_watched_actions",
  "video_p75_watched_actions",
  "video_p100_watched_actions",
  "video_thruplay_watched_actions",
].join(",");

function actionMap(value: unknown): Map<string, number> {
  const map = new Map<string, number>();
  for (const item of (value as Json[] | undefined) ?? []) {
    map.set(String(item["action_type"]), Number(item["value"]) || 0);
  }
  return map;
}

function firstOf(map: Map<string, number>, types: string[]): number {
  for (const type of types) {
    const value = map.get(type);
    if (value) return value;
  }
  return 0;
}

function videoCount(value: unknown): number {
  return ((value as Json[] | undefined) ?? []).reduce(
    (sum, item) => sum + (Number(item["value"]) || 0),
    0,
  );
}

function toMetrics(row: Json): Metrics {
  const actions = actionMap(row["actions"]);
  const values = actionMap(row["action_values"]);
  const purchaseTypes = ["omni_purchase", "purchase", "offsite_conversion.fb_pixel_purchase"];
  return {
    spend: Number(row["spend"]) || 0,
    impressions: Number(row["impressions"]) || 0,
    reach: Number(row["reach"]) || 0,
    frequency: Number(row["frequency"]) || 0,
    clicks: Number(row["clicks"]) || 0,
    linkClicks: Number(row["inline_link_clicks"]) || firstOf(actions, ["link_click"]),
    landingViews: firstOf(actions, ["omni_landing_page_view", "landing_page_view"]),
    viewContent: firstOf(actions, [
      "omni_view_content",
      "view_content",
      "offsite_conversion.fb_pixel_view_content",
    ]),
    addToCart: firstOf(actions, [
      "omni_add_to_cart",
      "add_to_cart",
      "offsite_conversion.fb_pixel_add_to_cart",
    ]),
    checkouts: firstOf(actions, [
      "omni_initiated_checkout",
      "initiate_checkout",
      "offsite_conversion.fb_pixel_initiate_checkout",
    ]),
    purchases: firstOf(actions, purchaseTypes),
    purchaseValue: firstOf(values, purchaseTypes),
    leads: firstOf(actions, [
      "lead",
      "onsite_conversion.lead_grouped",
      "offsite_conversion.fb_pixel_lead",
    ]),
    messages: firstOf(actions, [
      "onsite_conversion.messaging_conversation_started_7d",
      "onsite_conversion.total_messaging_connection",
    ]),
    firstReplies: firstOf(actions, ["onsite_conversion.messaging_first_reply"]),
    engagement: firstOf(actions, ["post_engagement", "page_engagement"]),
    reactions: firstOf(actions, ["post_reaction"]),
    comments: firstOf(actions, ["comment"]),
    shares: firstOf(actions, ["post"]),
    saves: firstOf(actions, ["onsite_conversion.post_save"]),
    videoPlays: videoCount(row["video_play_actions"]),
    video25: videoCount(row["video_p25_watched_actions"]),
    video50: videoCount(row["video_p50_watched_actions"]),
    video75: videoCount(row["video_p75_watched_actions"]),
    video100: videoCount(row["video_p100_watched_actions"]),
    thruplays: videoCount(row["video_thruplay_watched_actions"]),
  };
}

const DAY = 24 * 60 * 60 * 1000;

function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

function shiftDate(value: string, days: number): string {
  return new Date(Date.parse(value) + days * DAY).toISOString().slice(0, 10);
}

export type ReportRequest = {
  accountId: string;
  since: string;
  until: string;
  level: DashLevel;
  campaignIds: string[];
};

export async function loadReport(request: ReportRequest): Promise<DashReport> {
  const { since, until, level } = request;
  if (!isDate(since) || !isDate(until) || since > until) {
    throw new MetaError("Rango de fechas inválido", "bad_range");
  }
  if (!hasMetaToken()) return demoReport(request);
  const account = onlyDigits(request.accountId);
  if (!account) throw new MetaError("Falta la cuenta publicitaria", "account_missing");
  const campaignIds = request.campaignIds.map(onlyDigits).filter(Boolean).slice(0, 50);
  const days = Math.round((Date.parse(until) - Date.parse(since)) / DAY) + 1;
  const previousUntil = shiftDate(since, -1);
  const previousSince = shiftDate(previousUntil, -(days - 1));

  const base: Record<string, string> = { limit: "500" };
  if (campaignIds.length) {
    base["filtering"] = JSON.stringify([
      { field: "campaign.id", operator: "IN", value: campaignIds },
    ]);
  }
  const range = (from: string, to: string) => JSON.stringify({ since: from, until: to });
  const path = `act_${account}/insights`;
  const nameFields =
    level === "campaign"
      ? "campaign_id,campaign_name,objective"
      : level === "adset"
        ? "campaign_name,adset_id,adset_name,objective"
        : "campaign_name,adset_name,ad_id,ad_name,objective";

  const [totalRows, previousRows, dailyRows, levelRows, objectiveRows, demoRows, regionRows] =
    await Promise.all([
      graphAll(path, { ...base, fields: METRIC_FIELDS, time_range: range(since, until) }, 1),
      graphAll(
        path,
        { ...base, fields: METRIC_FIELDS, time_range: range(previousSince, previousUntil) },
        1,
      ),
      graphAll(path, {
        ...base,
        fields: METRIC_FIELDS,
        time_range: range(since, until),
        time_increment: "1",
      }),
      graphAll(path, {
        ...base,
        fields: `${nameFields},${METRIC_FIELDS}`,
        time_range: range(since, until),
        level,
      }),
      graphAll(path, {
        ...base,
        fields: `objective,${METRIC_FIELDS}`,
        time_range: range(since, until),
        level: "campaign",
      }),
      graphAll(path, {
        ...base,
        fields: METRIC_FIELDS,
        time_range: range(since, until),
        breakdowns: "age,gender",
      }).catch(() => [] as Json[]),
      graphAll(path, {
        ...base,
        fields: METRIC_FIELDS,
        time_range: range(since, until),
        breakdowns: "region",
      }).catch(() => [] as Json[]),
    ]);

  const rows: DashRow[] = levelRows.map((row) => ({
    id: String(row["ad_id"] ?? row["adset_id"] ?? row["campaign_id"] ?? ""),
    campaign: String(row["campaign_name"] ?? ""),
    adset: String(row["adset_name"] ?? ""),
    ad: String(row["ad_name"] ?? ""),
    objective: String(row["objective"] ?? ""),
    metrics: toMetrics(row),
  }));

  const byObjective: Record<string, Metrics> = {};
  for (const row of objectiveRows) {
    const objective = String(row["objective"] ?? "OTRO");
    byObjective[objective] = addMetrics(byObjective[objective] ?? emptyMetrics(), toMetrics(row));
  }

  const ages: Record<string, Metrics> = {};
  const genders: Record<string, Metrics> = {};
  for (const row of demoRows) {
    const metrics = toMetrics(row);
    const age = String(row["age"] ?? "?");
    const gender = String(row["gender"] ?? "unknown");
    ages[age] = addMetrics(ages[age] ?? emptyMetrics(), metrics);
    genders[gender] = addMetrics(genders[gender] ?? emptyMetrics(), metrics);
  }

  return {
    demo: false,
    since,
    until,
    previousSince,
    previousUntil,
    level,
    totals: totalRows[0] ? toMetrics(totalRows[0]) : emptyMetrics(),
    previous: previousRows[0] ? toMetrics(previousRows[0]) : emptyMetrics(),
    daily: dailyRows
      .map((row) => ({ date: String(row["date_start"]), metrics: toMetrics(row) }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    rows,
    byObjective,
    ages: Object.entries(ages).map(([label, metrics]) => ({ label, metrics })),
    genders: Object.entries(genders).map(([label, metrics]) => ({ label, metrics })),
    regions: regionRows.map((row) => ({
      label: String(row["region"] ?? "?"),
      metrics: toMetrics(row),
    })),
    updatedAt: new Date().toISOString(),
  };
}

/** Suma dos juegos de métricas. La frecuencia y el alcance sumados son aproximados. */
function addMetrics(a: Metrics, b: Metrics): Metrics {
  const sum = { ...a };
  for (const key of Object.keys(b) as (keyof Metrics)[]) sum[key] = a[key] + b[key];
  sum.frequency = sum.reach ? sum.impressions / sum.reach : 0;
  return sum;
}

// ---------- Datos por anuncio y día (dashboard-2) ----------

type ReachPair = { current: number; previous: number };

/** Filas por anuncio y día, más audiencia, países, alcance real y miniaturas. Solo lectura. */
export async function loadAdRows(accountId: string, since: string, until: string): Promise<Json> {
  if (!isDate(since) || !isDate(until) || since > until) {
    throw new MetaError("Rango de fechas inválido", "bad_range");
  }
  if (!hasMetaToken()) return { demo: true };
  const account = onlyDigits(accountId);
  if (!account) throw new MetaError("Falta la cuenta publicitaria", "account_missing");
  const days = Math.round((Date.parse(until) - Date.parse(since)) / DAY) + 1;
  // Rangos largos: se agrupa por semana o por mes para no traer miles de filas.
  const step = days <= 93 ? "1" : days <= 370 ? "7" : "monthly";
  const previousUntil = shiftDate(since, -1);
  const previousSince = shiftDate(previousUntil, -(days - 1));
  const range = (from: string, to: string) => JSON.stringify({ since: from, until: to });
  const path = `act_${account}/insights`;
  const current = range(since, until);
  const previous = range(previousSince, previousUntil);
  const quiet = () => [] as Json[];

  const adFields = `campaign_id,campaign_name,adset_id,adset_name,ad_id,ad_name,objective,${METRIC_FIELDS}`;
  const [daily, before, ageGender, regions, countries, accNow, accPrev, campNow, campPrev, ads] =
    await Promise.all([
      graphAll(
        path,
        { fields: adFields, time_range: current, time_increment: step, level: "ad", limit: "500" },
        40,
      ),
      graphAll(
        path,
        { fields: adFields, time_range: previous, level: "ad", limit: "500" },
        10,
      ).catch(quiet),
      graphAll(path, {
        fields: "reach",
        time_range: current,
        breakdowns: "age,gender",
        limit: "200",
      }).catch(quiet),
      graphAll(path, {
        fields: "reach",
        time_range: current,
        breakdowns: "region",
        limit: "500",
      }).catch(quiet),
      graphAll(path, {
        fields: "reach",
        time_range: current,
        breakdowns: "country",
        limit: "300",
      }).catch(quiet),
      graphAll(path, { fields: "reach", time_range: current }, 1).catch(quiet),
      graphAll(path, { fields: "reach", time_range: previous }, 1).catch(quiet),
      graphAll(path, {
        fields: "campaign_id,reach",
        time_range: current,
        level: "campaign",
        limit: "500",
      }).catch(quiet),
      graphAll(path, {
        fields: "campaign_id,reach",
        time_range: previous,
        level: "campaign",
        limit: "500",
      }).catch(quiet),
      graphAll(
        `act_${account}/ads`,
        { fields: "id,creative{thumbnail_url}", limit: "200" },
        5,
      ).catch(quiet),
    ]);

  const rows = [...before, ...daily].map((row) => {
    const metrics = toMetrics(row);
    const actions = actionMap(row["actions"]);
    return {
      date: String(row["date_start"]),
      adId: String(row["ad_id"]),
      ad: String(row["ad_name"] ?? ""),
      adsetId: String(row["adset_id"]),
      adset: String(row["adset_name"] ?? ""),
      campaignId: String(row["campaign_id"]),
      campaign: String(row["campaign_name"] ?? ""),
      objective: String(row["objective"] ?? ""),
      spend: metrics.spend,
      impressions: metrics.impressions,
      reach: metrics.reach,
      clicks: metrics.clicks,
      linkClicks: metrics.linkClicks,
      landingViews: metrics.landingViews,
      addToCart: metrics.addToCart,
      checkouts: metrics.checkouts,
      purchases: metrics.purchases,
      purchaseValue: metrics.purchaseValue,
      messages: metrics.messages,
      firstReplies: metrics.firstReplies,
      leadFormOpens: 0,
      leads: metrics.leads,
      appointments: firstOf(actions, [
        "schedule_total",
        "offsite_conversion.fb_pixel_schedule",
        "schedule_website",
      ]),
      engagement: metrics.engagement,
      videoPlays: metrics.videoPlays,
      video25: metrics.video25,
      video75: metrics.video75,
    };
  });

  const gender: Record<string, number> = {};
  const age: Record<string, number> = {};
  let audience = 0;
  for (const row of ageGender) {
    const reach = Number(row["reach"]) || 0;
    const g = String(row["gender"] ?? "unknown");
    const a = String(row["age"] ?? "?");
    gender[g] = (gender[g] ?? 0) + reach;
    age[a] = (age[a] ?? 0) + reach;
    audience += reach;
  }
  const percent = (map: Record<string, number>) =>
    Object.fromEntries(
      Object.entries(map).map(([key, value]) => [
        key,
        audience ? Math.round((value / audience) * 1000) / 10 : 0,
      ]),
    );

  const campaignReach: Record<string, ReachPair> = {};
  for (const row of campNow) {
    campaignReach[String(row["campaign_id"])] = { current: Number(row["reach"]) || 0, previous: 0 };
  }
  for (const row of campPrev) {
    const id = String(row["campaign_id"]);
    campaignReach[id] = {
      current: campaignReach[id]?.current ?? 0,
      previous: Number(row["reach"]) || 0,
    };
  }
  const thumbs: Record<string, string> = {};
  for (const ad of ads) {
    const url = ((ad["creative"] ?? {}) as Json)["thumbnail_url"];
    if (url) thumbs[String(ad["id"])] = String(url);
  }

  return {
    demo: false,
    since,
    until,
    previousSince,
    previousUntil,
    step,
    rows,
    breakdown: audience
      ? {
          gender: percent(gender),
          age: Object.fromEntries(
            Object.entries(percent(age)).sort(([a], [b]) => a.localeCompare(b)),
          ),
          regions: regions
            .map((row) => ({
              region: String(row["region"] ?? "?"),
              reach: Number(row["reach"]) || 0,
            }))
            .sort((a, b) => b.reach - a.reach)
            .slice(0, 12),
          countries: countries.map((row) => ({
            code: String(row["country"] ?? ""),
            reach: Number(row["reach"]) || 0,
          })),
        }
      : null,
    reach: {
      account: {
        current: Number(accNow[0]?.["reach"]) || 0,
        previous: Number(accPrev[0]?.["reach"]) || 0,
      },
      campaigns: campaignReach,
    },
    thumbs,
    updatedAt: new Date().toISOString(),
  };
}

// ---------- Datos de ejemplo (solo cuando no hay token) ----------

function demoOptions(): DashOptions {
  return {
    demo: true,
    businesses: [{ id: "1", name: "Portafolio de ejemplo" }],
    accounts: [{ id: "100", name: "Cuenta de ejemplo", currency: "USD", active: true }],
    campaigns: [
      { id: "11", name: "Ejemplo | Ventas", objective: "OUTCOME_SALES", status: "ACTIVE" },
      { id: "12", name: "Ejemplo | Mensajes", objective: "OUTCOME_ENGAGEMENT", status: "ACTIVE" },
      {
        id: "13",
        name: "Ejemplo | Clientes potenciales",
        objective: "OUTCOME_LEADS",
        status: "ACTIVE",
      },
    ],
  };
}

function demoMetrics(seed: number, kind: string): Metrics {
  const wave = 0.75 + 0.5 * Math.abs(Math.sin(seed * 1.7));
  const impressions = Math.round(9000 * wave);
  const linkClicks = Math.round(impressions * 0.012);
  const metrics: Metrics = {
    ...emptyMetrics(),
    spend: Math.round(impressions * 0.115) / 100,
    impressions,
    reach: Math.round(impressions * 0.6),
    frequency: 1.66,
    clicks: Math.round(linkClicks * 3.4),
    linkClicks,
    engagement: Math.round(impressions * 0.035),
    reactions: Math.round(impressions * 0.004),
    comments: Math.round(impressions * 0.0006),
    shares: Math.round(impressions * 0.0004),
    saves: Math.round(impressions * 0.0005),
    videoPlays: Math.round(impressions * 0.3),
    video25: Math.round(impressions * 0.05),
    video50: Math.round(impressions * 0.025),
    video75: Math.round(impressions * 0.012),
    video100: Math.round(impressions * 0.006),
    thruplays: Math.round(impressions * 0.02),
  };
  if (kind === "OUTCOME_SALES") {
    metrics.landingViews = Math.round(linkClicks * 0.8);
    metrics.viewContent = Math.round(linkClicks * 0.45);
    metrics.checkouts = Math.round(linkClicks * 0.09);
    metrics.purchases = Math.round(linkClicks * 0.035);
    metrics.purchaseValue = Math.round(metrics.purchases * 7.4 * 100) / 100;
  } else if (kind === "OUTCOME_LEADS") {
    metrics.landingViews = Math.round(linkClicks * 0.8);
    metrics.leads = Math.round(linkClicks * 0.18);
  } else {
    metrics.messages = Math.round(linkClicks * 0.45);
    metrics.firstReplies = Math.round(linkClicks * 0.3);
  }
  return metrics;
}

function demoReport(request: ReportRequest): DashReport {
  const { since, until, level } = request;
  const days = Math.min(Math.round((Date.parse(until) - Date.parse(since)) / DAY) + 1, 90);
  const previousUntil = shiftDate(since, -1);
  const previousSince = shiftDate(previousUntil, -(days - 1));
  const all = demoOptions().campaigns;
  const chosen = request.campaignIds.length
    ? all.filter((campaign) => request.campaignIds.includes(campaign.id))
    : all;
  const campaigns = chosen.length ? chosen : all;
  let totals = emptyMetrics();
  let previous = emptyMetrics();
  const daily = [];
  const byObjective: Record<string, Metrics> = {};
  const rows: DashRow[] = [];
  for (let day = 0; day < days; day += 1) {
    let dayTotal = emptyMetrics();
    campaigns.forEach((campaign, index) => {
      const metrics = demoMetrics(day + index * 3 + 1, campaign.objective);
      dayTotal = addMetrics(dayTotal, metrics);
      byObjective[campaign.objective] = addMetrics(
        byObjective[campaign.objective] ?? emptyMetrics(),
        metrics,
      );
      previous = addMetrics(previous, demoMetrics(day + index * 3 + 40, campaign.objective));
    });
    totals = addMetrics(totals, dayTotal);
    daily.push({ date: shiftDate(since, day), metrics: dayTotal });
  }
  campaigns.forEach((campaign) => {
    const total = byObjective[campaign.objective] ?? emptyMetrics();
    const parts = level === "campaign" ? [1] : [0.62, 0.28, 0.1];
    parts.forEach((share, index) => {
      const metrics = { ...total };
      for (const key of Object.keys(metrics) as (keyof Metrics)[]) {
        if (key !== "frequency") metrics[key] = Math.round(total[key] * share * 100) / 100;
      }
      rows.push({
        id: `${campaign.id}-${index}`,
        campaign: campaign.name,
        adset: level === "campaign" ? "" : `Conjunto ${level === "ad" ? 1 : index + 1}`,
        ad: level === "ad" ? `Anuncio ${index + 1}` : "",
        objective: campaign.objective,
        metrics,
      });
    });
  });
  const split = (labels: [string, number][]) =>
    labels.map(([label, share]) => {
      const metrics = { ...totals };
      for (const key of Object.keys(metrics) as (keyof Metrics)[]) {
        if (key !== "frequency") metrics[key] = Math.round(totals[key] * share);
      }
      return { label, metrics };
    });
  return {
    demo: true,
    since,
    until,
    previousSince,
    previousUntil,
    level,
    totals,
    previous,
    daily,
    rows,
    byObjective,
    ages: split([
      ["18-24", 0.18],
      ["25-34", 0.34],
      ["35-44", 0.24],
      ["45-54", 0.13],
      ["55-64", 0.08],
      ["65+", 0.03],
    ]),
    genders: split([
      ["female", 0.71],
      ["male", 0.27],
      ["unknown", 0.02],
    ]),
    regions: split([
      ["Pichincha", 0.31],
      ["Guayas", 0.27],
      ["Región Metropolitana", 0.2],
      ["Ciudad de México", 0.14],
      ["Nuevo León", 0.08],
    ]),
    updatedAt: new Date().toISOString(),
  };
}
