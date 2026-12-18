"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CircleCheck, CircleX, LoaderCircle, RefreshCw } from "lucide-react";
import { motion } from "motion/react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from "recharts";

import { RefreshForm } from "@/components/refresh-form";
import { Button } from "@/components/ui/button";
import { checkHealth, healthUrl } from "@/lib/health";

type Sample = Awaited<ReturnType<typeof checkHealth>>;

export function HealthPanel() {
  const [seconds, setSeconds] = useState(30);
  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: ["health", healthUrl],
    queryFn: async ({ signal, client, queryKey }) => {
      const sample = await checkHealth(signal);
      const previous = client.getQueryData<Sample[]>(queryKey) ?? [];
      return [...previous.slice(-11), sample];
    },
    retry: false,
    refetchInterval: seconds * 1000,
  });

  const latest = data?.at(-1);

  return (
    <motion.section
      initial={{ y: 6 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="rounded-2xl border bg-card p-5 shadow-sm sm:p-8"
      aria-labelledby="health-status"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div role="status">
          <h2
            id="health-status"
            className="flex items-center gap-2 font-heading text-xl font-bold text-primary"
          >
            {isPending ? (
              <>
                <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />
                Checking API
              </>
            ) : isError ? (
              <>
                <CircleX aria-hidden="true" className="text-destructive" />
                API unavailable
              </>
            ) : (
              <>
                <CircleCheck aria-hidden="true" className="text-chart-1" />
                API online
              </>
            )}
          </h2>
          {isError && (
            <p className="mt-2 max-w-sm text-sm text-destructive">
              Check that the server is running and the client origin is allowed.
            </p>
          )}
        </div>
        <Button onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw aria-hidden="true" className={isFetching ? "motion-safe:animate-spin" : ""} />
          Check now
        </Button>
      </div>

      <div className="my-6 grid items-center gap-5 rounded-xl bg-secondary p-5 sm:grid-cols-[auto_1fr] sm:gap-10 sm:p-6">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Last response</p>
          <p className="mt-1 font-heading text-4xl font-bold text-primary tabular-nums">
            {latest ? (
              <>
                {latest.duration} <span className="text-lg">ms</span>
              </>
            ) : (
              "—"
            )}
          </p>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">
            {latest?.time ?? "No successful checks yet"}
          </p>
        </div>
        {data && (
          <div className="min-w-0">
            <div aria-hidden="true">
              <ResponsiveContainer width="100%" height={112}>
                <BarChart data={data} accessibilityLayer={false}>
                  <CartesianGrid vertical={false} stroke="var(--input)" strokeOpacity={0.3} />
                  <XAxis dataKey="time" hide />
                  <Tooltip cursor={false} />
                  <Bar
                    dataKey="duration"
                    name="Response time"
                    unit=" ms"
                    fill="var(--chart-1)"
                    maxBarSize={28}
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <table className="sr-only">
              <caption>Recent successful API checks</caption>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Response time in milliseconds</th>
                </tr>
              </thead>
              <tbody>
                {data.map((sample, index) => (
                  <tr key={index}>
                    <td>{sample.time}</td>
                    <td>{sample.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <RefreshForm seconds={seconds} onSave={setSeconds} />
    </motion.section>
  );
}
