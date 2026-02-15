import "server-only"
import { z } from "zod"

const envSchema = z.object({
  ELASTIC_URL: z.string().url(),
  ELASTIC_API_KEY: z.string().min(1),
  PROCESS_INDEX: z.string().min(1),
})

export function getServerEnv() {
  return envSchema.parse({
    ELASTIC_URL: process.env.ELASTIC_URL,
    ELASTIC_API_KEY: process.env.ELASTIC_API_KEY,
    PROCESS_INDEX: process.env.PROCESS_INDEX,
  })
}
