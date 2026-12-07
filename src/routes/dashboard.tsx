import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { RefreshCw } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getBetaCode, setBetaCode } from "@/lib/book-client";
import {
  COST_LABEL,
  detectKind,
  FUNNEL_LABEL,
  funnelSteps,
  ratio,
  RESULT_LABEL,
  resultOf,
} from "@/lib/dashboard-types";
import type {
  DashLevel,
  DashOptions,
  DashReport,
  DashRow,
  FunnelKind,
  Metrics,
  Slice,
} from "@/lib/dashboard-types";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [{ title: "Dashboard — Meta Ads" }, { name: "robots", content: "noindex" }],
  }),
  component: Dashboard,
});

const BLUES = ["#1877f2", "#4c9bff", "#7db8ff", "#a9d0ff", "#cfe4ff", "#5b6b85"];
const SAVED_KEY = "hu_dashboard_seleccion";

const ERRORS: Record<string, string> = {
  meta_token_invalid:
    "El token de Meta venció o no es válido. Hay que generar uno nuevo y pegarlo en Vercel.",
  meta_permission: "El token de Meta no tiene permiso para leer esta cuenta (falta ads_read).",
  meta_rate_limit:
    "Meta pidió esperar un momento por exceso de consultas. Intenta en unos minutos.",
  account_missing: "Elige una cuenta publicitaria.",
  bad_range: "El rango de fechas no es válido.",
};

class NeedsCode extends Error {}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const response = await fetch("/api/admin/meta", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-beta-code": getBetaCode() },
    body: JSON.stringify(body),
  });
  if (response.status === 401) throw new NeedsCode();
  const data = (await response.json().catch(() => ({}))) as T & { error?: string; detail?: string };
  if (!response.ok)
    throw new Error(ERRORS[data.error ?? ""] ?? data.detail ?? "No se pudo leer Meta.");
  return data;
}

// ---------- Fechas ----------

function iso(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return iso(date);
}

const PRESETS: { id: string; label: string; range: () => [string, string] }[] = [
  { id: "hoy", label: "Hoy", range: () => [daysAgo(0), daysAgo(0)] },
  { id: "ayer", label: "Ayer", range: () => [daysAgo(1), daysAgo(1)] },
  { id: "7", label: "Últimos 7 días", range: () => [daysAgo(6), daysAgo(0)] },
  { id: "14", label: "Últimos 14 días", range: () => [daysAgo(13), daysAgo(0)] },
  { id: "30", label: "Últimos 30 días", range: () => [daysAgo(29), daysAgo(0)] },
  {
    id: "mes",
    label: "Este mes",
    range: () => {
      const first = new Date();
      first.setDate(1);
      return [iso(first), daysAgo(0)];
    },
  },
  { id: "rango", label: "Rango propio", range: () => [daysAgo(6), daysAgo(0)] },
];

// ---------- Formato ----------

function useFormat(currency: string) {
  return useMemo(() => {
    const money = new Intl.NumberFormat("es-EC", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 2,
    });
    const number = new Intl.NumberFormat("es-EC", { maximumFractionDigits: 0 });
    return {
      money: (value: number) => money.format(value || 0),
      int: (value: number) => number.format(Math.round(value || 0)),
      pct: (value: number) => `${((value || 0) * 100).toFixed(2).replace(".", ",")} %`,
      dec: (value: number) => (value || 0).toFixed(2).replace(".", ","),
      compact: (value: number) =>
        value >= 1000
          ? `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)} mil`
          : number.format(value),
    };
  }, [currency]);
}

type Format = ReturnType<typeof useFormat>;

function shortDate(value: string): string {
  const [, month, day] = value.split("-");
  const names = [
    "ene",
    "feb",
    "mar",
    "abr",
    "may",
    "jun",
    "jul",
    "ago",
    "sep",
    "oct",
    "nov",
    "dic",
  ];
  return `${Number(day)} ${names[Number(month) - 1] ?? ""}`;
}

// ---------- Piezas visuales ----------

const CARD = "rounded-xl border border-white/10 bg-[#161b26] p-4";
const SELECT =
  "h-10 rounded-lg border border-white/15 bg-[#1b2130] px-3 text-sm text-white outline-none focus:border-[#1877f2] max-w-full";

function Card({
  title,
  children,
  className = "",
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`${CARD} ${className}`}>
      {title ? <h2 className="mb-3 text-sm font-semibold text-white/90">{title}</h2> : null}
      {children}
    </section>
  );
}

/** Tarjeta de un indicador, con variación frente al periodo anterior y su curva diaria. */
function Kpi(props: {
  label: string;
  value: string;
  now: number;
  before: number;
  lowerIsBetter?: boolean;
  series: number[];
  color: string;
}) {
  const change = props.before ? (props.now - props.before) / props.before : null;
  const good = change === null ? true : props.lowerIsBetter ? change <= 0 : change >= 0;
  const data = props.series.map((value, index) => ({ index, value }));
  return (
    <div className={`${CARD} overflow-hidden`}>
      <p className="text-xs text-white/60">{props.label}</p>
      <p className="mt-1 text-2xl font-bold text-white">{props.value}</p>
      <p className={`text-xs ${good ? "text-emerald-400" : "text-rose-400"}`}>
        {change === null
          ? "Sin periodo anterior"
          : `${change >= 0 ? "▲" : "▼"} ${Math.abs(change * 100)
              .toFixed(1)
              .replace(".", ",")} % vs. periodo anterior`}
      </p>
      <div className="-mx-4 -mb-4 mt-2 h-10">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <Area
              type="monotone"
              dataKey="value"
              stroke={props.color}
              fill={props.color}
              fillOpacity={0.18}
              strokeWidth={1.5}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Embudo dibujado: cada franja es un paso; el ancho baja de forma pareja para que se lea bien. */
function Funnel({ kind, metrics, format }: { kind: FunnelKind; metrics: Metrics; format: Format }) {
  const steps = funnelSteps(kind, metrics);
  const height = 62;
  const width = 300;
  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${steps.length * height}`}
        className="mx-auto w-full max-w-xs"
        role="img"
      >
        <title>Embudo de {FUNNEL_LABEL[kind]}</title>
        {steps.map((step, index) => {
          const top = width * (1 - index * (0.62 / steps.length));
          const bottom = width * (1 - (index + 1) * (0.62 / steps.length));
          const y = index * height;
          const points = [
            [(width - top) / 2, y],
            [(width + top) / 2, y],
            [(width + bottom) / 2, y + height - 3],
            [(width - bottom) / 2, y + height - 3],
          ]
            .map((point) => point.join(","))
            .join(" ");
          return (
            <g key={step.label}>
              <polygon
                points={points}
                fill={BLUES[0]}
                opacity={1 - index * (0.55 / steps.length)}
              />
              <text
                x={width / 2}
                y={y + 22}
                textAnchor="middle"
                fontSize="11"
                fill="#fff"
                opacity="0.9"
              >
                {step.label}
              </text>
              <text
                x={width / 2}
                y={y + 44}
                textAnchor="middle"
                fontSize="19"
                fontWeight="700"
                fill="#fff"
              >
                {format.compact(step.value)}
              </text>
            </g>
          );
        })}
      </svg>
      <ul className="mt-4 space-y-1.5 text-xs">
        {steps.slice(1).map((step, index) => (
          <li key={step.label} className="flex justify-between gap-3 text-white/70">
            <span>
              {steps[index]?.label} → {step.label}
            </span>
            <span className="font-semibold text-white">
              {format.pct(ratio(step.value, steps[index]?.value ?? 0))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-[#1b2130] px-3 py-2">
      <p className="text-[11px] text-white/55">{label}</p>
      <p className="text-base font-semibold text-white">{value}</p>
    </div>
  );
}

function Donut({ data, format }: { data: { name: string; value: number }[]; format: Format }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (!total)
    return <p className="py-10 text-center text-sm text-white/50">Sin datos en este periodo.</p>;
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="52%"
            outerRadius="82%"
            stroke="none"
            isAnimationActive={false}
          >
            {data.map((item, index) => (
              <Cell key={item.name} fill={BLUES[index % BLUES.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{ background: "#0f131c", border: "1px solid #334", borderRadius: 8 }}
            itemStyle={{ color: "#fff" }}
            formatter={(value: number) => [`${format.int(value)} (${format.pct(value / total)})`]}
          />
          <Legend wrapperStyle={{ fontSize: 11, color: "#cbd5e1" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

const GENDER: Record<string, string> = { male: "Hombres", female: "Mujeres", unknown: "Sin dato" };

function topSlices(
  slices: Slice[],
  pick: (metrics: Metrics) => number,
  rename?: Record<string, string>,
) {
  const items = slices
    .map((slice) => ({ name: rename?.[slice.label] ?? slice.label, value: pick(slice.metrics) }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);
  if (items.length <= 6) return items;
  const rest = items.slice(5).reduce((sum, item) => sum + item.value, 0);
  return [...items.slice(0, 5), { name: "Otros", value: rest }];
}

// ---------- Tabla ----------

type Column = {
  key: string;
  label: string;
  value: (m: Metrics) => number;
  show: (v: number, f: Format) => string;
};

function columnsFor(kind: FunnelKind): Column[] {
  const money = (value: number, format: Format) => format.money(value);
  const cost = (value: number, format: Format) => (value ? format.money(value) : "—");
  const int = (value: number, format: Format) => format.int(value);
  const pct = (value: number, format: Format) => format.pct(value);
  const columns: Column[] = [
    { key: "spend", label: "Inversión", value: (m) => m.spend, show: money },
    { key: "result", label: RESULT_LABEL[kind], value: (m) => resultOf(kind, m), show: int },
    {
      key: "cpr",
      label: COST_LABEL[kind],
      value: (m) => ratio(m.spend, resultOf(kind, m)),
      show: cost,
    },
    { key: "impressions", label: "Impresiones", value: (m) => m.impressions, show: int },
    { key: "reach", label: "Alcance", value: (m) => m.reach, show: int },
    {
      key: "frequency",
      label: "Frecuencia",
      value: (m) => ratio(m.impressions, m.reach),
      show: (v, f) => f.dec(v),
    },
    { key: "cpm", label: "CPM", value: (m) => ratio(m.spend, m.impressions) * 1000, show: money },
    { key: "linkClicks", label: "Clics enlace", value: (m) => m.linkClicks, show: int },
    {
      key: "ctr",
      label: "CTR enlace",
      value: (m) => ratio(m.linkClicks, m.impressions),
      show: pct,
    },
    { key: "cpc", label: "CPC enlace", value: (m) => ratio(m.spend, m.linkClicks), show: cost },
    { key: "clicks", label: "Clics (todos)", value: (m) => m.clicks, show: int },
    { key: "landingViews", label: "Visitas página", value: (m) => m.landingViews, show: int },
  ];
  if (kind === "ventas") {
    columns.push(
      { key: "viewContent", label: "Vieron producto", value: (m) => m.viewContent, show: int },
      { key: "addToCart", label: "Agregaron al carrito", value: (m) => m.addToCart, show: int },
      { key: "checkouts", label: "Inicios de pago", value: (m) => m.checkouts, show: int },
      {
        key: "purchaseValue",
        label: "Valor de compras",
        value: (m) => m.purchaseValue,
        show: money,
      },
      {
        key: "roas",
        label: "ROAS",
        value: (m) => ratio(m.purchaseValue, m.spend),
        show: (v, f) => f.dec(v),
      },
    );
  }
  if (kind === "mensajes") {
    columns.push(
      {
        key: "firstReplies",
        label: "Primeras respuestas",
        value: (m) => m.firstReplies,
        show: int,
      },
      {
        key: "msgRate",
        label: "Clic → mensaje",
        value: (m) => ratio(m.messages, m.linkClicks),
        show: pct,
      },
    );
  }
  if (kind === "leads") {
    columns.push({
      key: "leadRate",
      label: "Clic → cliente potencial",
      value: (m) => ratio(m.leads, m.linkClicks),
      show: pct,
    });
  }
  columns.push(
    { key: "engagement", label: "Interacciones", value: (m) => m.engagement, show: int },
    { key: "video25", label: "Video 25%", value: (m) => m.video25, show: int },
    { key: "video75", label: "Video 75%", value: (m) => m.video75, show: int },
    { key: "thruplays", label: "ThruPlays", value: (m) => m.thruplays, show: int },
  );
  return columns;
}

function rowName(row: DashRow, level: DashLevel): string {
  if (level === "ad") return row.ad;
  if (level === "adset") return row.adset;
  return row.campaign;
}

function Table(props: { rows: DashRow[]; level: DashLevel; kind: FunnelKind; format: Format }) {
  const columns = useMemo(() => columnsFor(props.kind), [props.kind]);
  const [sort, setSort] = useState({ key: "spend", down: true });
  const column = columns.find((item) => item.key === sort.key) ?? columns[0];
  const rows = useMemo(
    () =>
      [...props.rows].sort((a, b) => {
        const diff = (column?.value(a.metrics) ?? 0) - (column?.value(b.metrics) ?? 0);
        return sort.down ? -diff : diff;
      }),
    [props.rows, column, sort.down],
  );
  const title = props.level === "ad" ? "Anuncio" : props.level === "adset" ? "Conjunto" : "Campaña";
  if (!rows.length)
    return <p className="py-8 text-center text-sm text-white/50">Sin datos en este periodo.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max text-left text-xs">
        <thead>
          <tr className="border-b border-white/10 text-white/60">
            <th className="sticky left-0 bg-[#161b26] py-2 pr-3 font-medium">{title}</th>
            {columns.map((item) => (
              <th key={item.key} className="px-3 py-2 text-right font-medium">
                <button
                  type="button"
                  className="cursor-pointer hover:text-white"
                  onClick={() =>
                    setSort({ key: item.key, down: sort.key === item.key ? !sort.down : true })
                  }
                >
                  {item.label}
                  {sort.key === item.key ? (sort.down ? " ▼" : " ▲") : ""}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-white/5 text-white/85">
              <td className="sticky left-0 max-w-[16rem] bg-[#161b26] py-2 pr-3">
                <p className="truncate font-medium text-white" title={rowName(row, props.level)}>
                  {rowName(row, props.level) || "Sin nombre"}
                </p>
                {props.level !== "campaign" ? (
                  <p className="truncate text-[10px] text-white/45" title={row.campaign}>
                    {props.level === "ad" ? `${row.adset} · ` : ""}
                    {row.campaign}
                  </p>
                ) : null}
              </td>
              {columns.map((item) => (
                <td key={item.key} className="px-3 py-2 text-right tabular-nums">
                  {item.show(item.value(row.metrics), props.format)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------- Página ----------

type Saved = { businessId: string; accountId: string; level: DashLevel; preset: string };

function readSaved(): Partial<Saved> {
  try {
    return JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? "{}") as Partial<Saved>;
  } catch {
    return {};
  }
}

function Dashboard() {
  const [needsCode, setNeedsCode] = useState(false);
  const [code, setCode] = useState("");
  const [options, setOptions] = useState<DashOptions | null>(null);
  const [report, setReport] = useState<DashReport | null>(null);
  const [businessId, setBusinessId] = useState("");
  const [accountId, setAccountId] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [level, setLevel] = useState<DashLevel>("ad");
  const [preset, setPreset] = useState("7");
  const [since, setSince] = useState(daysAgo(6));
  const [until, setUntil] = useState(daysAgo(0));
  const [funnelChoice, setFunnelChoice] = useState<FunnelKind | "auto">("auto");
  const [tab, setTab] = useState<"resumen" | "detalle">("resumen");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  const fail = useCallback((failure: unknown) => {
    if (failure instanceof NeedsCode) setNeedsCode(true);
    else setError(failure instanceof Error ? failure.message : "No se pudo leer Meta.");
  }, []);

  // Primera carga: recupera la última selección guardada en este navegador.
  useEffect(() => {
    const saved = readSaved();
    setCode(getBetaCode());
    if (saved.businessId) setBusinessId(saved.businessId);
    if (saved.accountId) setAccountId(saved.accountId);
    if (saved.level) setLevel(saved.level);
    if (saved.preset && saved.preset !== "rango") {
      const found = PRESETS.find((item) => item.id === saved.preset);
      if (found) {
        const [from, to] = found.range();
        setPreset(found.id);
        setSince(from);
        setUntil(to);
      }
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(
      SAVED_KEY,
      JSON.stringify({ businessId, accountId, level, preset }),
    );
  }, [ready, businessId, accountId, level, preset]);

  // Portafolios, cuentas y campañas.
  useEffect(() => {
    if (!ready || needsCode) return;
    let active = true;
    setError("");
    call<DashOptions>({ action: "options", businessId, accountId })
      .then((data) => {
        if (!active) return;
        setOptions(data);
        if (!data.accounts.some((account) => account.id === accountId)) {
          setAccountId(data.accounts.length === 1 || data.demo ? (data.accounts[0]?.id ?? "") : "");
          setCampaignId("");
        }
      })
      .catch((failure: unknown) => active && fail(failure));
    return () => {
      active = false;
    };
  }, [ready, needsCode, businessId, accountId, fail]);

  const loadReport = useCallback(() => {
    if (!accountId) {
      setReport(null);
      return;
    }
    setLoading(true);
    setError("");
    call<DashReport>({
      action: "report",
      accountId,
      since,
      until,
      level,
      campaignIds: campaignId ? [campaignId] : [],
    })
      .then(setReport)
      .catch(fail)
      .finally(() => setLoading(false));
  }, [accountId, since, until, level, campaignId, fail]);

  useEffect(() => {
    if (ready && !needsCode) loadReport();
  }, [ready, needsCode, loadReport]);

  const account = options?.accounts.find((item) => item.id === accountId);
  const format = useFormat(account?.currency ?? "USD");
  const autoKind = useMemo(
    () => (report ? detectKind(report.byObjective, report.totals) : "trafico"),
    [report],
  );
  const kind: FunnelKind = funnelChoice === "auto" ? autoKind : funnelChoice;

  if (needsCode) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0d1117] px-4 text-white">
        <form
          className={`${CARD} w-full max-w-sm`}
          onSubmit={(event) => {
            event.preventDefault();
            setBetaCode(code.trim());
            setNeedsCode(false);
          }}
        >
          <h1 className="text-lg font-bold">Dashboard</h1>
          <p className="mt-1 text-sm text-white/60">Escribe el código de acceso interno.</p>
          <input
            type="password"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            className={`${SELECT} mt-3 w-full`}
            autoFocus
          />
          <button
            type="submit"
            className="mt-3 h-10 w-full cursor-pointer rounded-lg bg-[#1877f2] font-semibold"
          >
            Entrar
          </button>
        </form>
      </div>
    );
  }

  const totals = report?.totals;
  const previous = report?.previous;
  const series = (pick: (metrics: Metrics) => number) =>
    (report?.daily ?? []).map((day) => pick(day.metrics));
  const result = totals ? resultOf(kind, totals) : 0;
  const bestRows = report
    ? topSlices(
        report.rows.map((row) => ({
          label: rowName(row, report.level) || "Sin nombre",
          metrics: row.metrics,
        })),
        (metrics) => resultOf(kind, metrics),
      )
    : [];

  return (
    <div className="min-h-screen bg-[#0d1117] px-3 py-5 text-white sm:px-6">
      <div className="mx-auto w-full max-w-7xl">
        <header className={`${CARD} flex flex-col gap-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold">Dashboard de Meta Ads</h1>
              <p className="text-xs text-white/55">
                {account ? account.name : "Elige una cuenta publicitaria"}
                {report
                  ? ` · Embudo de ${FUNNEL_LABEL[kind]}${funnelChoice === "auto" ? " (automático)" : ""}`
                  : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={loadReport}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-[#1877f2] px-4 text-sm font-semibold"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Actualizar
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col gap-1 text-[11px] text-white/55">
              Portafolio comercial
              <select
                className={SELECT}
                value={businessId}
                onChange={(event) => {
                  setBusinessId(event.target.value);
                  setAccountId("");
                  setCampaignId("");
                }}
              >
                <option value="">Todos</option>
                {options?.businesses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-white/55">
              Cuenta publicitaria
              <select
                className={SELECT}
                value={accountId}
                onChange={(event) => {
                  setAccountId(event.target.value);
                  setCampaignId("");
                }}
              >
                <option value="">Elegir cuenta</option>
                {options?.accounts.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                    {item.active ? "" : " (inactiva)"}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-white/55">
              Campaña
              <select
                className={SELECT}
                value={campaignId}
                onChange={(event) => setCampaignId(event.target.value)}
              >
                <option value="">Todas las campañas</option>
                {options?.campaigns.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-white/55">
              Ver por
              <select
                className={SELECT}
                value={level}
                onChange={(event) => setLevel(event.target.value as DashLevel)}
              >
                <option value="campaign">Campañas</option>
                <option value="adset">Conjuntos de anuncios</option>
                <option value="ad">Anuncios</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-white/55">
              Fechas
              <select
                className={SELECT}
                value={preset}
                onChange={(event) => {
                  const found = PRESETS.find((item) => item.id === event.target.value);
                  if (!found) return;
                  setPreset(found.id);
                  if (found.id !== "rango") {
                    const [from, to] = found.range();
                    setSince(from);
                    setUntil(to);
                  }
                }}
              >
                {PRESETS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            {preset === "rango" ? (
              <>
                <label className="flex flex-col gap-1 text-[11px] text-white/55">
                  Desde
                  <input
                    type="date"
                    className={SELECT}
                    value={since}
                    max={until}
                    onChange={(event) => event.target.value && setSince(event.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-1 text-[11px] text-white/55">
                  Hasta
                  <input
                    type="date"
                    className={SELECT}
                    value={until}
                    min={since}
                    onChange={(event) => event.target.value && setUntil(event.target.value)}
                  />
                </label>
              </>
            ) : null}
            <label className="flex flex-col gap-1 text-[11px] text-white/55">
              Embudo
              <select
                className={SELECT}
                value={funnelChoice}
                onChange={(event) => setFunnelChoice(event.target.value as FunnelKind | "auto")}
              >
                <option value="auto">Automático según el objetivo</option>
                <option value="ventas">Ventas</option>
                <option value="mensajes">Mensajes</option>
                <option value="leads">Clientes potenciales</option>
                <option value="trafico">Tráfico</option>
              </select>
            </label>
          </div>
          <div className="flex gap-2">
            {(["resumen", "detalle"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className={`h-9 cursor-pointer rounded-lg px-4 text-sm font-semibold ${
                  tab === item ? "bg-[#1877f2] text-white" : "bg-[#1b2130] text-white/70"
                }`}
              >
                {item === "resumen" ? "Resumen" : "Detalle"}
              </button>
            ))}
          </div>
        </header>

        {options?.demo ? (
          <p className="mt-3 rounded-lg border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
            Estos son datos de ejemplo. Para ver tus cuentas reales falta pegar el token de Meta en
            Vercel (variable META_ACCESS_TOKEN) y volver a desplegar.
          </p>
        ) : null}
        {error ? (
          <p className="mt-3 rounded-lg border border-rose-400/40 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </p>
        ) : null}
        {!accountId && options && !error ? (
          <p className="mt-6 text-center text-sm text-white/60">
            Elige una cuenta publicitaria para ver sus métricas.
          </p>
        ) : null}
        {accountId && !report && loading ? (
          <p className="mt-6 text-center text-sm text-white/60">Leyendo métricas de Meta…</p>
        ) : null}

        {report && totals && previous && tab === "resumen" ? (
          <div className={`mt-4 space-y-4 ${loading ? "opacity-60" : ""}`}>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Kpi
                label="Inversión"
                value={format.money(totals.spend)}
                now={totals.spend}
                before={previous.spend}
                series={series((m) => m.spend)}
                color="#f87171"
              />
              <Kpi
                label={RESULT_LABEL[kind]}
                value={format.int(result)}
                now={result}
                before={resultOf(kind, previous)}
                series={series((m) => resultOf(kind, m))}
                color="#34d399"
              />
              <Kpi
                label={COST_LABEL[kind]}
                value={format.money(ratio(totals.spend, result))}
                now={ratio(totals.spend, result)}
                before={ratio(previous.spend, resultOf(kind, previous))}
                lowerIsBetter
                series={series((m) => ratio(m.spend, resultOf(kind, m)))}
                color="#60a5fa"
              />
              {kind === "ventas" ? (
                <Kpi
                  label="ROAS (retorno de la inversión)"
                  value={format.dec(ratio(totals.purchaseValue, totals.spend))}
                  now={ratio(totals.purchaseValue, totals.spend)}
                  before={ratio(previous.purchaseValue, previous.spend)}
                  series={series((m) => ratio(m.purchaseValue, m.spend))}
                  color="#c084fc"
                />
              ) : (
                <Kpi
                  label="Alcance"
                  value={format.int(totals.reach)}
                  now={totals.reach}
                  before={previous.reach}
                  series={series((m) => m.reach)}
                  color="#c084fc"
                />
              )}
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <Card title={`Embudo de ${FUNNEL_LABEL[kind]}`}>
                <Funnel kind={kind} metrics={totals} format={format} />
              </Card>
              <div className="space-y-4 lg:col-span-2">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Stat
                    label="CPC enlace"
                    value={format.money(ratio(totals.spend, totals.linkClicks))}
                  />
                  <Stat
                    label="CTR enlace"
                    value={format.pct(ratio(totals.linkClicks, totals.impressions))}
                  />
                  <Stat
                    label="CPM"
                    value={format.money(ratio(totals.spend, totals.impressions) * 1000)}
                  />
                  <Stat
                    label="Frecuencia"
                    value={format.dec(ratio(totals.impressions, totals.reach))}
                  />
                  {kind === "ventas" ? (
                    <>
                      <Stat label="Valor de compras" value={format.money(totals.purchaseValue)} />
                      <Stat
                        label="Ticket promedio"
                        value={format.money(ratio(totals.purchaseValue, totals.purchases))}
                      />
                      <Stat
                        label="Costo por inicio de pago"
                        value={format.money(ratio(totals.spend, totals.checkouts))}
                      />
                      <Stat
                        label="Clic → compra"
                        value={format.pct(ratio(totals.purchases, totals.linkClicks))}
                      />
                    </>
                  ) : null}
                  {kind === "mensajes" ? (
                    <>
                      <Stat
                        label="Clic → mensaje"
                        value={format.pct(ratio(totals.messages, totals.linkClicks))}
                      />
                      <Stat label="Primeras respuestas" value={format.int(totals.firstReplies)} />
                    </>
                  ) : null}
                  {kind === "leads" ? (
                    <Stat
                      label="Clic → cliente potencial"
                      value={format.pct(ratio(totals.leads, totals.linkClicks))}
                    />
                  ) : null}
                </div>
                <Card title={`Inversión y ${RESULT_LABEL[kind].toLowerCase()} por día`}>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={report.daily.map((day) => ({
                          date: shortDate(day.date),
                          inversion: Math.round(day.metrics.spend * 100) / 100,
                          resultado: resultOf(kind, day.metrics),
                        }))}
                      >
                        <CartesianGrid stroke="#ffffff14" vertical={false} />
                        <XAxis
                          dataKey="date"
                          tick={{ fill: "#94a3b8", fontSize: 11 }}
                          stroke="#ffffff22"
                        />
                        <YAxis
                          yAxisId="left"
                          tick={{ fill: "#94a3b8", fontSize: 11 }}
                          stroke="#ffffff22"
                          width={40}
                        />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          allowDecimals={false}
                          tick={{ fill: "#94a3b8", fontSize: 11 }}
                          stroke="#ffffff22"
                          width={32}
                        />
                        <Tooltip
                          contentStyle={{
                            background: "#0f131c",
                            border: "1px solid #334",
                            borderRadius: 8,
                          }}
                          labelStyle={{ color: "#fff" }}
                        />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="inversion"
                          name="Inversión"
                          stroke="#34d399"
                          strokeWidth={2}
                          isAnimationActive={false}
                          dot={false}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="resultado"
                          name={RESULT_LABEL[kind]}
                          stroke="#4c9bff"
                          strokeWidth={2}
                          isAnimationActive={false}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <Card title={`Mejores por ${RESULT_LABEL[kind].toLowerCase()}`}>
                <Donut data={bestRows} format={format} />
              </Card>
              <Card title="Tabla completa (toca un título para ordenar)" className="lg:col-span-2">
                <Table rows={report.rows} level={report.level} kind={kind} format={format} />
              </Card>
            </div>
          </div>
        ) : null}

        {report && totals && tab === "detalle" ? (
          <div className={`mt-4 space-y-4 ${loading ? "opacity-60" : ""}`}>
            <div className="grid gap-4 lg:grid-cols-3">
              <Card title="Género (por alcance)">
                <Donut data={topSlices(report.genders, (m) => m.reach, GENDER)} format={format} />
              </Card>
              <Card title="Rango de edad (por alcance)">
                <Donut data={topSlices(report.ages, (m) => m.reach)} format={format} />
              </Card>
              <Card title="Regiones">
                <div className="max-h-64 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-white/60">
                        <th className="py-2 font-medium">Región</th>
                        <th className="py-2 text-right font-medium">Alcance</th>
                        <th className="py-2 text-right font-medium">Inversión</th>
                        <th className="py-2 text-right font-medium">{RESULT_LABEL[kind]}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...report.regions]
                        .sort((a, b) => b.metrics.reach - a.metrics.reach)
                        .map((region) => (
                          <tr key={region.label} className="border-b border-white/5">
                            <td className="py-1.5">{region.label}</td>
                            <td className="py-1.5 text-right tabular-nums">
                              {format.int(region.metrics.reach)}
                            </td>
                            <td className="py-1.5 text-right tabular-nums">
                              {format.money(region.metrics.spend)}
                            </td>
                            <td className="py-1.5 text-right tabular-nums">
                              {format.int(resultOf(kind, region.metrics))}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
            <Card title="Todas las métricas del periodo">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                <Stat label="Inversión" value={format.money(totals.spend)} />
                <Stat label="Impresiones" value={format.int(totals.impressions)} />
                <Stat label="Alcance" value={format.int(totals.reach)} />
                <Stat
                  label="Frecuencia"
                  value={format.dec(ratio(totals.impressions, totals.reach))}
                />
                <Stat
                  label="CPM"
                  value={format.money(ratio(totals.spend, totals.impressions) * 1000)}
                />
                <Stat label="Clics (todos)" value={format.int(totals.clicks)} />
                <Stat label="Clics en el enlace" value={format.int(totals.linkClicks)} />
                <Stat
                  label="CTR enlace"
                  value={format.pct(ratio(totals.linkClicks, totals.impressions))}
                />
                <Stat
                  label="CPC enlace"
                  value={format.money(ratio(totals.spend, totals.linkClicks))}
                />
                <Stat label="Visitas a la página" value={format.int(totals.landingViews)} />
                <Stat label="Vieron el producto" value={format.int(totals.viewContent)} />
                <Stat label="Agregaron al carrito" value={format.int(totals.addToCart)} />
                <Stat label="Inicios de pago" value={format.int(totals.checkouts)} />
                <Stat label="Compras" value={format.int(totals.purchases)} />
                <Stat label="Valor de compras" value={format.money(totals.purchaseValue)} />
                <Stat label="ROAS" value={format.dec(ratio(totals.purchaseValue, totals.spend))} />
                <Stat
                  label="Costo por compra"
                  value={format.money(ratio(totals.spend, totals.purchases))}
                />
                <Stat label="Clientes potenciales" value={format.int(totals.leads)} />
                <Stat
                  label="Costo por cliente potencial"
                  value={format.money(ratio(totals.spend, totals.leads))}
                />
                <Stat label="Mensajes iniciados" value={format.int(totals.messages)} />
                <Stat
                  label="Costo por mensaje"
                  value={format.money(ratio(totals.spend, totals.messages))}
                />
                <Stat label="Primeras respuestas" value={format.int(totals.firstReplies)} />
                <Stat label="Interacciones" value={format.int(totals.engagement)} />
                <Stat label="Reacciones" value={format.int(totals.reactions)} />
                <Stat label="Comentarios" value={format.int(totals.comments)} />
                <Stat label="Compartidos" value={format.int(totals.shares)} />
                <Stat label="Guardados" value={format.int(totals.saves)} />
                <Stat label="Reproducciones de video" value={format.int(totals.videoPlays)} />
                <Stat label="Video al 25%" value={format.int(totals.video25)} />
                <Stat label="Video al 50%" value={format.int(totals.video50)} />
                <Stat label="Video al 75%" value={format.int(totals.video75)} />
                <Stat label="Video al 100%" value={format.int(totals.video100)} />
                <Stat label="ThruPlays" value={format.int(totals.thruplays)} />
                <Stat
                  label="Retención de video (25%)"
                  value={format.pct(ratio(totals.video25, totals.videoPlays))}
                />
              </div>
            </Card>
          </div>
        ) : null}

        {report ? (
          <p className="mt-4 text-center text-[11px] text-white/40">
            {shortDate(report.since)} a {shortDate(report.until)}, comparado con{" "}
            {shortDate(report.previousSince)} a {shortDate(report.previousUntil)}. Actualizado{" "}
            {new Date(report.updatedAt).toLocaleString("es-EC", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
            .
          </p>
        ) : null}
      </div>
    </div>
  );
}
