export type Severity = "critical" | "high" | "medium" | "low"
export type ThreatStatus = "active" | "resolved" | "investigating"
export type AgentStatus = "online" | "offline"
export type ScanStatus = "clean" | "threats_found" | "in_progress"

export interface ThreatAlert {
  id: string
  timestamp: string
  agentName: string
  agentId: string
  threatType: string
  severity: Severity
  aiConfidence?: number
  description: string
  status: ThreatStatus
  sourceIp?: string
  filePath?: string
}

export interface Agent {
  id: string
  hostname: string
  ip: string
  os: string
  distro: string
  status: AgentStatus
  lastSeen: string
  cpu: number
  memory: number
  disk: number
  version: string
}

export interface ScanRecord {
  id: string
  agentId: string
  agentName: string
  startTime: string
  duration: string
  findingsCount: number
  status: ScanStatus
  details?: string[]
}

export interface ThreatOverTimeData {
  date: string
  threats: number
  resolved: number
}

export interface ThreatCategoryData {
  category: string
  count: number
}

// --- Mock Data ---

export const threatAlerts: ThreatAlert[] = [
  {
    id: "THR-001",
    timestamp: "2026-02-14T08:23:11Z",
    agentName: "prod-web-01",
    agentId: "AGT-001",
    threatType: "Malware",
    severity: "critical",
    description: "Trojan binary detected in /tmp/.hidden/payload.elf - matches signature TrojanLinux.Agent.AX",
    status: "active",
    sourceIp: "198.51.100.23",
    filePath: "/tmp/.hidden/payload.elf",
  },
  {
    id: "THR-002",
    timestamp: "2026-02-14T07:45:02Z",
    agentName: "db-server-03",
    agentId: "AGT-003",
    threatType: "Intrusion Attempt",
    severity: "high",
    description: "SSH brute force attack detected - 847 failed login attempts from external IP in the last hour",
    status: "investigating",
    sourceIp: "203.0.113.42",
  },
  {
    id: "THR-003",
    timestamp: "2026-02-14T06:12:30Z",
    agentName: "prod-web-02",
    agentId: "AGT-002",
    threatType: "Suspicious Process",
    severity: "medium",
    description: "Unexpected cron job scheduling reverse shell attempt to unknown external endpoint",
    status: "active",
    filePath: "/var/spool/cron/crontabs/www-data",
  },
  {
    id: "THR-004",
    timestamp: "2026-02-14T05:58:17Z",
    agentName: "prod-web-01",
    agentId: "AGT-001",
    threatType: "Network Anomaly",
    severity: "high",
    description: "Unusual outbound traffic spike detected - 2.4GB data exfiltration to external C2 server",
    status: "active",
    sourceIp: "192.0.2.100",
  },
  {
    id: "THR-005",
    timestamp: "2026-02-14T04:30:45Z",
    agentName: "staging-app-01",
    agentId: "AGT-004",
    threatType: "Privilege Escalation",
    severity: "critical",
    description: "Local privilege escalation exploit attempt detected via CVE-2026-1234 kernel vulnerability",
    status: "investigating",
    filePath: "/tmp/exploit_poc",
  },
  {
    id: "THR-006",
    timestamp: "2026-02-13T22:15:33Z",
    agentName: "db-server-03",
    agentId: "AGT-003",
    threatType: "Malware",
    severity: "medium",
    description: "Cryptominer process detected consuming excessive CPU resources",
    status: "resolved",
    filePath: "/var/tmp/.xmrig",
  },
  {
    id: "THR-007",
    timestamp: "2026-02-13T19:48:22Z",
    agentName: "prod-web-02",
    agentId: "AGT-002",
    threatType: "Network Anomaly",
    severity: "low",
    description: "DNS query to known suspicious domain detected - possible phishing callback",
    status: "resolved",
    sourceIp: "10.0.1.15",
  },
  {
    id: "THR-008",
    timestamp: "2026-02-13T16:05:11Z",
    agentName: "prod-web-01",
    agentId: "AGT-001",
    threatType: "Suspicious Process",
    severity: "low",
    description: "Unrecognized binary executed from world-writable directory",
    status: "resolved",
    filePath: "/tmp/debug_tool",
  },
  {
    id: "THR-009",
    timestamp: "2026-02-13T14:22:00Z",
    agentName: "monitoring-01",
    agentId: "AGT-005",
    threatType: "Intrusion Attempt",
    severity: "medium",
    description: "Port scan detected from internal network targeting management interfaces",
    status: "resolved",
    sourceIp: "10.0.2.50",
  },
  {
    id: "THR-010",
    timestamp: "2026-02-13T11:30:45Z",
    agentName: "staging-app-01",
    agentId: "AGT-004",
    threatType: "Malware",
    severity: "high",
    description: "Rootkit signatures detected in kernel module - possible system compromise",
    status: "resolved",
    filePath: "/lib/modules/rootkit.ko",
  },
]

export const agents: Agent[] = [
  {
    id: "AGT-001",
    hostname: "prod-web-01",
    ip: "10.0.1.10",
    os: "Linux 6.1.0",
    distro: "Ubuntu 24.04 LTS",
    status: "online",
    lastSeen: "2026-02-14T08:30:00Z",
    cpu: 45,
    memory: 62,
    disk: 38,
    version: "1.4.2",
  },
  {
    id: "AGT-002",
    hostname: "prod-web-02",
    ip: "10.0.1.11",
    os: "Linux 6.1.0",
    distro: "Ubuntu 24.04 LTS",
    status: "online",
    lastSeen: "2026-02-14T08:29:45Z",
    cpu: 32,
    memory: 48,
    disk: 55,
    version: "1.4.2",
  },
  {
    id: "AGT-003",
    hostname: "db-server-03",
    ip: "10.0.2.20",
    os: "Linux 5.15.0",
    distro: "Debian 12 Bookworm",
    status: "online",
    lastSeen: "2026-02-14T08:28:30Z",
    cpu: 78,
    memory: 85,
    disk: 71,
    version: "1.4.1",
  },
  {
    id: "AGT-004",
    hostname: "staging-app-01",
    ip: "10.0.3.10",
    os: "Linux 6.5.0",
    distro: "Fedora 40",
    status: "offline",
    lastSeen: "2026-02-14T02:15:00Z",
    cpu: 0,
    memory: 0,
    disk: 42,
    version: "1.3.8",
  },
  {
    id: "AGT-005",
    hostname: "monitoring-01",
    ip: "10.0.4.5",
    os: "Linux 6.1.0",
    distro: "Rocky Linux 9.3",
    status: "online",
    lastSeen: "2026-02-14T08:30:02Z",
    cpu: 12,
    memory: 34,
    disk: 28,
    version: "1.4.2",
  },
]

export const scanHistory: ScanRecord[] = [
  {
    id: "SCN-001",
    agentId: "AGT-001",
    agentName: "prod-web-01",
    startTime: "2026-02-14T08:00:00Z",
    duration: "4m 32s",
    findingsCount: 2,
    status: "threats_found",
    details: [
      "Trojan binary in /tmp/.hidden/payload.elf",
      "Suspicious outbound connection to 192.0.2.100:4444",
    ],
  },
  {
    id: "SCN-002",
    agentId: "AGT-002",
    agentName: "prod-web-02",
    startTime: "2026-02-14T08:00:00Z",
    duration: "3m 18s",
    findingsCount: 1,
    status: "threats_found",
    details: ["Unauthorized cron job detected for www-data user"],
  },
  {
    id: "SCN-003",
    agentId: "AGT-003",
    agentName: "db-server-03",
    startTime: "2026-02-14T08:00:00Z",
    duration: "5m 47s",
    findingsCount: 0,
    status: "clean",
  },
  {
    id: "SCN-004",
    agentId: "AGT-005",
    agentName: "monitoring-01",
    startTime: "2026-02-14T08:00:00Z",
    duration: "2m 11s",
    findingsCount: 0,
    status: "clean",
  },
  {
    id: "SCN-005",
    agentId: "AGT-001",
    agentName: "prod-web-01",
    startTime: "2026-02-14T04:00:00Z",
    duration: "4m 15s",
    findingsCount: 1,
    status: "threats_found",
    details: ["Suspicious process execution from /tmp directory"],
  },
  {
    id: "SCN-006",
    agentId: "AGT-004",
    agentName: "staging-app-01",
    startTime: "2026-02-14T02:00:00Z",
    duration: "6m 02s",
    findingsCount: 1,
    status: "threats_found",
    details: ["Privilege escalation attempt detected"],
  },
  {
    id: "SCN-007",
    agentId: "AGT-002",
    agentName: "prod-web-02",
    startTime: "2026-02-14T04:00:00Z",
    duration: "3m 05s",
    findingsCount: 0,
    status: "clean",
  },
  {
    id: "SCN-008",
    agentId: "AGT-003",
    agentName: "db-server-03",
    startTime: "2026-02-14T04:00:00Z",
    duration: "5m 33s",
    findingsCount: 1,
    status: "threats_found",
    details: ["Cryptominer process /var/tmp/.xmrig detected"],
  },
  {
    id: "SCN-009",
    agentId: "AGT-005",
    agentName: "monitoring-01",
    startTime: "2026-02-14T04:00:00Z",
    duration: "2m 08s",
    findingsCount: 0,
    status: "clean",
  },
  {
    id: "SCN-010",
    agentId: "AGT-001",
    agentName: "prod-web-01",
    startTime: "2026-02-13T20:00:00Z",
    duration: "4m 28s",
    findingsCount: 0,
    status: "clean",
  },
]

export const threatsOverTime: ThreatOverTimeData[] = [
  { date: "Feb 8", threats: 3, resolved: 3 },
  { date: "Feb 9", threats: 5, resolved: 4 },
  { date: "Feb 10", threats: 2, resolved: 3 },
  { date: "Feb 11", threats: 8, resolved: 6 },
  { date: "Feb 12", threats: 4, resolved: 5 },
  { date: "Feb 13", threats: 6, resolved: 4 },
  { date: "Feb 14", threats: 7, resolved: 2 },
]

export const threatsByCategory: ThreatCategoryData[] = [
  { category: "Malware", count: 12 },
  { category: "Intrusion", count: 8 },
  { category: "Suspicious Process", count: 6 },
  { category: "Network Anomaly", count: 5 },
  { category: "Privilege Escalation", count: 3 },
]

// Stats
export const dashboardStats = {
  totalAgents: agents.length,
  onlineAgents: agents.filter((a) => a.status === "online").length,
  activeThreats: threatAlerts.filter((t) => t.status === "active").length,
  scansToday: scanHistory.filter((s) => s.startTime.startsWith("2026-02-14")).length,
  healthScore: 72,
}
