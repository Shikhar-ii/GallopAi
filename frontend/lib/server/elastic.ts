import "server-only"
import { Client } from "@elastic/elasticsearch"
import { getServerEnv } from "@/lib/server/env"

let client: Client | null = null

export function getElasticClient() {
  if (client) return client

  const env = getServerEnv()
  client = new Client({
    node: env.ELASTIC_URL,
    auth: {
      apiKey: env.ELASTIC_API_KEY,
    },
  })

  return client
}
