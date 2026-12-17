"use client";

import {
  BarChart3,
  Check,
  Download,
  Eye,
  Filter,
  LineChart,
  PieChart,
  Plus,
  Save,
  Settings2,
  Table2,
} from "lucide-react";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const savedViews = [
  { id: "revenue", name: "Revenue by account", groupBy: "Account", metric: "Revenue" },
  { id: "pipeline", name: "Pipeline health", groupBy: "Stage", metric: "Open value" },
  { id: "service", name: "Service workload", groupBy: "Technician", metric: "Open jobs" },
] as const;

const chartTypes = [
  { id: "bar", label: "Bar", icon: BarChart3 },
  { id: "line", label: "Line", icon: LineChart },
  { id: "pie", label: "Donut", icon: PieChart },
  { id: "table", label: "Table", icon: Table2 },
] as const;

const reportRows = [
  { label: "Acme Services", revenue: 42_800, jobs: 8, margin: 61 },
  { label: "Northstar Labs", revenue: 38_200, jobs: 6, margin: 58 },
  { label: "Harbor Studio", revenue: 18_600, jobs: 4, margin: 44 },
  { label: "Brightline Co.", revenue: 31_400, jobs: 7, margin: 53 },
] as const;

type SavedViewId = (typeof savedViews)[number]["id"];
type ChartTypeId = (typeof chartTypes)[number]["id"];
type ReportRow = (typeof reportRows)[number];

interface ReportingBuilderProps {
  className?: string;
  interactive?: boolean;
}

export function ReportingBuilder({ className, interactive = false }: ReportingBuilderProps) {
  const [selectedViewId, setSelectedViewId] = useState<SavedViewId>("revenue");
  const [chartType, setChartType] = useState<ChartTypeId>("bar");
  const [includeDrafts, setIncludeDrafts] = useState(false);
  const [dateRange, setDateRange] = useState("This quarter");
  const [lastRun, setLastRun] = useState("Report ready");

  const selectedView = savedViews.find((view) => view.id === selectedViewId) ?? savedViews[0];
  const totalRevenue = reportRows.reduce((sum, row) => sum + row.revenue, 0);
  const totalJobs = reportRows.reduce((sum, row) => sum + row.jobs, 0);
  const averageMargin = Math.round(reportRows.reduce((sum, row) => sum + row.margin, 0) / reportRows.length);
  const sortedRows = useMemo(
    () =>
      [...reportRows].sort((a, b) => (selectedView.metric === "Open jobs" ? b.jobs - a.jobs : b.revenue - a.revenue)),
    [selectedView.metric],
  );

  const runReport = () => {
    if (!interactive) {
      return;
    }

    setLastRun(`Ran ${selectedView.name} for ${dateRange.toLowerCase()}`);
  };

  return (
    <div className={cn("bg-background grid min-h-[620px] grid-cols-[275px_1fr_310px]", className)}>
      <aside className="border-border bg-muted/35 border-r p-5">
        <Badge appearance="outline" className="border-[#D15ABB]/20 bg-[#D15ABB]/10 text-[#8b1f6a]" size="sm">
          Reporting
        </Badge>
        <h3 className="mt-3 text-2xl font-bold tracking-tight">Reporting Builder</h3>
        <p className="text-muted-foreground mt-1 text-sm">Saved views, metrics, and configurable charts.</p>

        <div className="mt-6 space-y-3">
          {savedViews.map((view) => (
            <button
              className={cn(
                "border-border bg-background w-full rounded-2xl border p-4 text-left shadow-sm transition",
                interactive && "hover:border-[#D15ABB]/35",
                selectedView.id === view.id && "bg-card border-[#D15ABB]/45 shadow-md",
              )}
              disabled={!interactive}
              key={view.id}
              onClick={() => setSelectedViewId(view.id)}
              type="button"
            >
              <div className="text-sm font-semibold">{view.name}</div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Group: {view.groupBy}</span>
                <Badge appearance="outline" size="sm" variant="secondary">
                  {view.metric}
                </Badge>
              </div>
            </button>
          ))}
        </div>

        <button
          className={cn(buttonVariants({ variant: "outline" }), "mt-5 w-full rounded-full")}
          disabled={!interactive}
          type="button"
        >
          <Plus className="size-4" />
          New view
        </button>
      </aside>

      <section className="p-6">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h3 className="text-3xl font-bold tracking-tight">{selectedView.name}</h3>
            <p className="text-muted-foreground mt-1 text-sm">
              Grouped by {selectedView.groupBy} - showing {selectedView.metric.toLowerCase()}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              className={cn(buttonVariants({ variant: "outline" }), "h-10 rounded-full px-4")}
              disabled={!interactive}
              type="button"
            >
              <Save className="size-4" />
              Save
            </button>
            <button
              className={cn(buttonVariants({ variant: "primary" }), "h-10 rounded-full px-5")}
              disabled={!interactive}
              onClick={runReport}
              type="button"
            >
              <Eye className="size-4" />
              Run report
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-4">
          <Metric label="Revenue" value={`$${Math.round(totalRevenue / 1000)}K`} />
          <Metric label="Open jobs" value={String(totalJobs)} />
          <Metric label="Avg. margin" value={`${averageMargin}%`} />
        </div>

        <div className="border-border bg-card mt-5 rounded-[1.75rem] border p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h4 className="font-semibold">Chart block</h4>
              <p className="text-muted-foreground text-sm">Switch views and configure output.</p>
            </div>
            <div className="border-border bg-background flex rounded-full border p-1">
              {chartTypes.map((type) => (
                <button
                  aria-label={`${type.label} chart`}
                  className={cn(
                    "text-muted-foreground rounded-full px-3 py-2 transition",
                    chartType === type.id && "bg-[#D15ABB] text-white",
                  )}
                  disabled={!interactive}
                  key={type.id}
                  onClick={() => setChartType(type.id)}
                  type="button"
                >
                  <type.icon className="size-4" />
                </button>
              ))}
            </div>
          </div>

          <ReportVisualization chartType={chartType} rows={sortedRows} />
        </div>

        <div className="border-border bg-card mt-5 rounded-2xl border shadow-sm">
          <div className="border-border bg-muted/35 text-muted-foreground grid grid-cols-[1.3fr_0.8fr_0.8fr_0.8fr] border-b px-4 py-3 text-[0.68rem] font-medium tracking-[0.16em] uppercase">
            <span>Group</span>
            <span>Revenue</span>
            <span>Jobs</span>
            <span>Margin</span>
          </div>
          {sortedRows.map((row) => (
            <div
              className="border-border grid grid-cols-[1.3fr_0.8fr_0.8fr_0.8fr] items-center border-b px-4 py-3 text-sm last:border-b-0"
              key={row.label}
            >
              <span className="font-semibold">{row.label}</span>
              <span>${row.revenue.toLocaleString()}</span>
              <span className="text-muted-foreground">{row.jobs}</span>
              <span>{row.margin}%</span>
            </div>
          ))}
        </div>
      </section>

      <aside className="border-border bg-muted/35 border-l p-5">
        <div className="border-border bg-card rounded-2xl border p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Settings2 className="size-4 text-[#8b1f6a]" />
            Report settings
          </div>

          <div className="mt-5 space-y-4">
            <SettingBlock label="Date range">
              {["This month", "This quarter", "Year to date"].map((range) => (
                <button
                  className={cn(
                    "border-border rounded-full border px-3 py-2 text-xs font-medium transition",
                    dateRange === range
                      ? "bg-[#D15ABB] text-white"
                      : "bg-background text-muted-foreground hover:bg-muted",
                  )}
                  disabled={!interactive}
                  key={range}
                  onClick={() => setDateRange(range)}
                  type="button"
                >
                  {range}
                </button>
              ))}
            </SettingBlock>

            <button
              className="border-border bg-background flex w-full items-center justify-between rounded-2xl border p-4 text-left"
              disabled={!interactive}
              onClick={() => setIncludeDrafts((current) => !current)}
              type="button"
            >
              <span>
                <span className="block text-sm font-semibold">Include draft records</span>
                <span className="text-muted-foreground mt-1 block text-xs">Toggle records not yet finalized.</span>
              </span>
              <span
                className={cn(
                  "border-border flex size-6 items-center justify-center rounded-md border",
                  includeDrafts && "border-[#D15ABB] bg-[#D15ABB] text-white",
                )}
              >
                {includeDrafts && <Check className="size-4" />}
              </span>
            </button>
          </div>
        </div>

        <div className="border-border bg-card mt-4 rounded-2xl border p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Filter className="text-muted-foreground size-4" />
            Output
          </div>
          <div className="mt-4 space-y-3 text-sm">
            <OutputRow label="Chart" value={chartTypes.find((type) => type.id === chartType)?.label ?? "Bar"} />
            <OutputRow label="Group" value={selectedView.groupBy} />
            <OutputRow label="Drafts" value={includeDrafts ? "Included" : "Excluded"} />
          </div>
          <button
            className={cn(buttonVariants({ variant: "outline" }), "mt-5 w-full rounded-full")}
            disabled={!interactive}
            type="button"
          >
            <Download className="size-4" />
            Export CSV
          </button>
        </div>

        <div className="border-border bg-card mt-4 rounded-2xl border p-5 shadow-sm">
          <div className="text-muted-foreground text-sm">Last action</div>
          <p className="mt-2 text-sm font-medium">{lastRun}</p>
        </div>
      </aside>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-border bg-card rounded-2xl border p-4 shadow-sm">
      <div className="text-muted-foreground text-sm">{label}</div>
      <div className="mt-3 text-2xl font-bold">{value}</div>
    </div>
  );
}

function ReportVisualization({ chartType, rows }: { chartType: ChartTypeId; rows: ReportRow[] }) {
  if (chartType === "pie") {
    return (
      <div className="mt-6 flex h-56 items-center justify-center">
        <div className="relative flex size-40 items-center justify-center rounded-full bg-[conic-gradient(#D15ABB_0_42%,#8b5cf6_42%_70%,#f59e0b_70%_86%,#10b981_86%_100%)]">
          <div className="bg-card flex size-24 items-center justify-center rounded-full font-bold">100%</div>
        </div>
      </div>
    );
  }

  if (chartType === "line") {
    return (
      <div className="border-border mt-6 flex h-56 items-end gap-5 border-b px-4">
        {rows.map((row, index) => (
          <div className="flex flex-1 flex-col items-center gap-2" key={row.label}>
            <div className="w-full rounded-t-xl bg-[#D15ABB]" style={{ height: `${70 + index * 24}px` }} />
            <span className="text-muted-foreground text-xs">{index + 1}</span>
          </div>
        ))}
      </div>
    );
  }

  if (chartType === "table") {
    return (
      <div className="mt-6 grid gap-3">
        {rows.map((row) => (
          <div
            className="border-border bg-background flex items-center justify-between rounded-xl border p-3 text-sm"
            key={row.label}
          >
            <span className="font-medium">{row.label}</span>
            <span className="text-muted-foreground">${row.revenue.toLocaleString()}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="border-border mt-6 flex h-56 items-end gap-4 border-b px-4">
      {rows.map((row) => (
        <div className="flex flex-1 flex-col items-center gap-2" key={row.label}>
          <div className="w-full rounded-t-xl bg-[#D15ABB]" style={{ height: `${row.revenue / 260}px` }} />
          <span className="text-muted-foreground max-w-20 truncate text-xs">{row.label.split(" ")[0]}</span>
        </div>
      ))}
    </div>
  );
}

function SettingBlock({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div>
      <div className="text-muted-foreground mb-2 text-xs font-medium tracking-[0.16em] uppercase">{label}</div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function OutputRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
