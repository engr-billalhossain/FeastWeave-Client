"use client";

import { useState, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { usePrefersReducedMotion } from "@/components/ui/motion";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatMinor, reportDate, type Overview, type Ranking } from "@/lib/analytics";
import { Counter } from "./metric-card";

const colors = {
  Pending: "#cd8b2b",
  "Awaiting Payment": "#b46236",
  Confirmed: "#416e9d",
  Preparation: "#8065a2",
  "In Progress": "#297e86",
  Completed: "#24634b",
  Rejected: "#ac4a40",
  Cancelled: "#79857f",
} satisfies Record<keyof Overview["statusCounts"], string>;
const green = colors.Completed;
const amber = colors.Pending;
const axis = { tickLine: false, axisLine: false, tick: { fill: "#55655e", fontSize: 12 } };
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 2 });
const panel = "gap-4 border-[#e2e8e1] p-5 sm:p-6";
const heading = "font-heading text-lg font-bold tracking-tight text-primary";

function Hint({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="max-w-52 space-y-1 rounded-xl bg-forest-deep px-3.5 py-3 text-xs leading-relaxed wrap-anywhere text-white shadow-lg">
      <p className="font-semibold text-champagne">{title}</p>
      {children}
    </div>
  );
}

function NoSeries({ children }: { children: ReactNode }) {
  return (
    <p className="grid min-h-44 flex-1 place-items-center rounded-xl bg-secondary/50 p-5 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

function MonthlyTable({ rows }: { rows: Overview["monthly"] }) {
  return (
    <Table label="Monthly bookings and payments in BDT" className="whitespace-nowrap">
      <TableHeader>
        <TableRow>
          {["Month", "Bookings", "Successful transactions", "Gross", "Refunds", "Net"].map(
            (label) => (
              <TableHead key={label}>{label}</TableHead>
            ),
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.month}>
            <TableHead scope="row">{reportDate(row.month, true)}</TableHead>
            <TableCell>{row.bookingCount}</TableCell>
            <TableCell>{row.successfulCount}</TableCell>
            <TableCell>{formatMinor(row.grossReceivedMinor)}</TableCell>
            <TableCell>{formatMinor(row.refundedMinor)}</TableCell>
            <TableCell>{formatMinor(row.netMinor)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

type ChartProps = { report: Overview; detailed: boolean };
type Month = Overview["monthly"][number];

function MonthlyActivity({ report, detailed }: ChartProps) {
  const hasMoney = report.successfulCount > 0 || report.refundedMinor !== "0";
  const [money, setMoney] = useState(hasMoney);
  const reduced = usePrefersReducedMotion();
  const title = money
    ? report.scope === "Customer"
      ? "Monthly payments"
      : "Monthly revenue"
    : "Monthly bookings";
  const animation = { isAnimationActive: !reduced, animationDuration: 420, animationBegin: 0 };
  return (
    <Card className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={heading}>{title}</h2>
        <div role="group" aria-label="Monthly chart" className="flex rounded-xl bg-secondary p-1">
          {["Payments", "Bookings"].map((label, index) => (
            <Button
              key={label}
              variant="ghost"
              size="sm"
              aria-pressed={money === (index === 0)}
              className="aria-pressed:bg-white aria-pressed:shadow-sm"
              onClick={() => setMoney(index === 0)}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
      {money ? (
        <dl className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground tabular-nums">
          {[
            { label: "Gross", amount: report.grossReceivedMinor, color: green },
            { label: "Refunds", amount: report.refundedMinor, color: amber },
            { label: "Net", amount: report.netMinor, color: null },
          ].map(({ label, amount, color }) => (
            <div key={label}>
              <dt className="flex items-center gap-1.5">
                {color && (
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-sm"
                    style={{ backgroundColor: color }}
                  />
                )}
                {label}
              </dt>
              <dd className="mt-1 text-sm font-semibold wrap-anywhere text-primary">
                <Counter value={amount} />
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-sm text-muted-foreground">
          Bookings by request date, across all stages.
        </p>
      )}
      {(money ? hasMoney : report.bookingCount > 0) ? (
        <div className="min-w-0">
          <ResponsiveContainer width="100%" height={224} minWidth={0}>
            <BarChart
              data={report.monthly}
              aria-label={title}
              margin={{ left: 0, right: 6, bottom: 0, top: 8 }}
            >
              <CartesianGrid vertical={false} stroke="#dfe7e1" strokeDasharray="3 4" />
              <XAxis
                {...axis}
                dataKey="month"
                minTickGap={18}
                tickMargin={10}
                tickFormatter={(month) => reportDate(month, true)}
              />
              <YAxis
                {...axis}
                width={50}
                allowDecimals={money}
                tickFormatter={(value) => compact.format(value)}
              />
              <Tooltip
                isAnimationActive={false}
                cursor={{ fill: "#f1f5f2" }}
                content={({ active, activeIndex }) => {
                  const row = report.monthly[Number(activeIndex)];
                  return active && row ? (
                    <Hint title={reportDate(row.month, true)}>
                      <p>Bookings · {row.bookingCount}</p>
                      <p>Successful payments · {row.successfulCount}</p>
                      <p>Gross · {formatMinor(row.grossReceivedMinor)}</p>
                      <p>Refunds · {formatMinor(row.refundedMinor)}</p>
                      <p>Net · {formatMinor(row.netMinor)}</p>
                    </Hint>
                  ) : null;
                }}
              />
              {money ? (
                <>
                  <Bar
                    {...animation}
                    name="Gross (BDT)"
                    dataKey={(row: Month) => Number(row.grossReceivedMinor) / 100}
                    fill={green}
                    maxBarSize={44}
                    radius={[5, 5, 0, 0]}
                  />
                  <Bar
                    {...animation}
                    name="Refunds (BDT)"
                    dataKey={(row: Month) => Number(row.refundedMinor) / 100}
                    fill={amber}
                    maxBarSize={44}
                    radius={[5, 5, 0, 0]}
                  />
                </>
              ) : (
                <Bar
                  {...animation}
                  name="Bookings"
                  dataKey="bookingCount"
                  fill={green}
                  maxBarSize={50}
                  radius={[5, 5, 0, 0]}
                />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <NoSeries>
          {money
            ? "No payments or refunds were verified in this period."
            : "No bookings were requested in this period."}
        </NoSeries>
      )}
      <p className="text-xs leading-relaxed text-muted-foreground">
        {money
          ? "Gross includes all verified payments. Net subtracts each refund in the month it was reversed."
          : "The table also shows verified payments and refunds by their own reporting dates."}
      </p>
      <details open={detailed}>
        <summary className="cursor-pointer py-2 text-sm font-semibold text-primary">
          Monthly data table
        </summary>
        <MonthlyTable rows={report.monthly} />
      </details>
    </Card>
  );
}

function StatusDistribution({ report }: { report: Overview }) {
  const reduced = usePrefersReducedMotion();
  const rows = (Object.keys(colors) as (keyof typeof colors)[]).map((status) => ({
    status,
    count: report.statusCounts[status],
    fill: colors[status],
  }));
  return (
    <Card className={panel}>
      <div>
        <h2 className={heading}>Booking status</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Current stage of requests made in this period.
        </p>
      </div>
      {report.bookingCount ? (
        <div className="@container flex flex-1 flex-col justify-center">
          <div className="grid items-center gap-4 @min-[370px]:grid-cols-2">
            <div className="relative min-w-0">
              <ResponsiveContainer width="100%" height={210} minWidth={0}>
                <PieChart aria-label="Booking status distribution">
                  <Pie
                    data={rows}
                    dataKey="count"
                    nameKey="status"
                    innerRadius="70%"
                    outerRadius="96%"
                    startAngle={90}
                    endAngle={-270}
                    strokeWidth={2}
                    isAnimationActive={!reduced}
                    animationBegin={0}
                    animationDuration={460}
                  />
                  <Tooltip
                    isAnimationActive={false}
                    content={({ active, payload }) =>
                      active && payload[0] ? (
                        <Hint title={String(payload[0].name)}>
                          {payload[0].value} of {report.bookingCount} bookings
                        </Hint>
                      ) : null
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
              <div
                className="pointer-events-none absolute inset-0 grid content-center text-center text-xs text-muted-foreground"
                aria-hidden="true"
              >
                <strong className="font-heading text-2xl text-primary">
                  {report.bookingCount}
                </strong>
                Bookings
              </div>
            </div>
            <table
              aria-label="Bookings by status"
              className="w-full text-left text-sm tabular-nums"
            >
              <thead className="sr-only">
                <tr>
                  <th>Status</th>
                  <th>Bookings</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((row) => (
                  <tr key={row.status}>
                    <th scope="row" className="py-2 font-normal">
                      <span
                        className="mr-2 inline-block size-2.5 rounded-full"
                        style={{ backgroundColor: row.fill }}
                      />
                      {row.status}
                    </th>
                    <td className="text-right font-semibold text-primary">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <NoSeries>No bookings were requested in this period.</NoSeries>
      )}
    </Card>
  );
}

function RankingTable({ rows, managers = false }: { rows: Ranking; managers?: boolean }) {
  return (
    <Table label={managers ? "Bookings by manager" : "Accepted bookings by package"}>
      <TableHeader>
        <TableRow>
          <TableHead>{managers ? "Business" : "Package"}</TableHead>
          <TableHead className="text-right">{managers ? "Bookings" : "Accepted"}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableHead scope="row" className="wrap-anywhere whitespace-normal">
              {row.name}
            </TableHead>
            <TableCell className="text-right">{row.count}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function PopularPackages({ rows }: { rows: Ranking }) {
  const reduced = usePrefersReducedMotion();
  return (
    <Card className={panel}>
      <div>
        <h2 className={heading}>Popular packages</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Top five by accepted bookings, including those awaiting payment.
        </p>
      </div>
      {rows.length ? (
        <>
          <ResponsiveContainer
            width="100%"
            height={Math.max(150, rows.length * 46 + 32)}
            minWidth={0}
          >
            <BarChart
              layout="vertical"
              data={rows}
              aria-label="Most booked packages"
              margin={{ right: 20 }}
            >
              <CartesianGrid horizontal={false} strokeDasharray="3 4" stroke="#dfe7e1" />
              <XAxis {...axis} type="number" allowDecimals={false} />
              <YAxis
                {...axis}
                type="category"
                dataKey="name"
                width={110}
                interval={0}
                tickFormatter={(name: string) =>
                  name.length > 14 ? name.slice(0, 13) + "…" : name
                }
              />
              <Tooltip
                isAnimationActive={false}
                cursor={{ fill: "#f1f5f2" }}
                content={({ active, activeIndex }) => {
                  const row = rows[Number(activeIndex)];
                  return active && row ? (
                    <Hint title={row.name}>
                      {row.count} accepted {row.count === 1 ? "booking" : "bookings"}
                    </Hint>
                  ) : null;
                }}
              />
              <Bar
                dataKey="count"
                name="Accepted bookings"
                fill={green}
                radius={[0, 5, 5, 0]}
                maxBarSize={23}
                label={{ position: "right", fontSize: 12, fill: green }}
                isAnimationActive={!reduced}
                animationBegin={0}
                animationDuration={420}
              />
            </BarChart>
          </ResponsiveContainer>
          <details>
            <summary className="cursor-pointer py-2 text-sm font-semibold text-primary">
              Package data table
            </summary>
            <RankingTable rows={rows} />
          </details>
        </>
      ) : (
        <NoSeries>No accepted bookings in this period.</NoSeries>
      )}
    </Card>
  );
}

export default function AnalyticsCharts({ report, detailed }: ChartProps) {
  return (
    <>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <MonthlyActivity report={report} detailed={detailed} />
        <StatusDistribution report={report} />
      </div>
      {report.scope !== "Customer" && (
        <div className={report.scope === "Admin" ? "grid gap-5 xl:grid-cols-2" : ""}>
          <PopularPackages rows={report.popularPackages} />
          {report.scope === "Admin" && (
            <Card className={panel}>
              <h2 className={heading}>Bookings by manager</h2>
              {report.byManager.length ? (
                <div className="max-h-80 overflow-y-auto">
                  <RankingTable rows={report.byManager} managers />
                </div>
              ) : (
                <NoSeries>No managers received bookings in this period.</NoSeries>
              )}
            </Card>
          )}
        </div>
      )}
    </>
  );
}
