import { z } from "zod";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";
export const healthUrl = `${apiUrl.replace(/\/+$/, "")}/health`;

const healthResponse = z.object({ data: z.object({ status: z.literal("ok") }) });

export async function checkHealth(signal: AbortSignal) {
  const start = performance.now();
  const response = await fetch(healthUrl, {
    cache: "no-store",
    signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
  });

  if (!response.ok) throw new Error(`Health check returned HTTP ${response.status}.`);
  healthResponse.parse(await response.json());

  return {
    time: new Date().toLocaleTimeString(),
    duration: Math.round(performance.now() - start),
  };
}
