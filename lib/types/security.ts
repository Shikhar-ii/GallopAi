export type Severity = "critical" | "high" | "medium" | "low"
export type ThreatStatus = "active" | "resolved" | "investigating"

export interface ThreatAlert {
  id: string
  timestamp: string
  agentName: string
  agentId: string
  threatType: string
  severity: Severity
  aiConfidence?: number
  aiLabel?: string
  aiModelId?: string
  description: string
  status: ThreatStatus
  remediationAction?: string
  remediationDurationMs?: number
  sourceIp?: string
  filePath?: string
}

export interface ThreatOverTimeData {
  date: string
  threats: number
}

export interface ThreatCategoryData {
  category: string
  count: number
}

export interface OverviewStats {
  totalAgents: number
  onlineAgents: number
  activeThreats: number
  scansToday: number
  healthScore: number
}

export interface AgentSummary {
  id: string
  hostname: string
  status: "online" | "offline"
  lastSeen: string
  threatCount: number
}
