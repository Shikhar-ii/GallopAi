import "server-only"

const JINA_API_URL = "https://api.jina.ai/v1/embeddings"
const JINA_MODEL = process.env.JINA_MODEL_ID || "jina-embeddings-v3"

const ATTACK_TECHNIQUES = [
  "T1059 Command and Scripting Interpreter",
  "T1047 Windows Management Instrumentation for remote execution",
  "T1021 Remote Services lateral movement using SSH or RDP",
  "T1053 Scheduled Task or Cron persistence",
  "T1569 Service Execution for persistence or privilege escalation",
  "T1071 Application layer protocol C2 beaconing",
  "T1105 Ingress Tool Transfer via curl or wget",
  "T1486 Data Encrypted for Impact ransomware behavior",
  "T1547 Boot or Logon Autostart persistence",
  "T1055 Process Injection into running binaries",
  "T1210 Exploitation of Remote Services",
  "T1566 Phishing payload execution chain",
  "T1496 Resource Hijacking crypto miner startup",
  "T1036 Masquerading as system binaries",
  "T1027 Obfuscated or encoded command execution",
  "T1048 Exfiltration over alternative protocol",
  "T1003 Credential Dumping access to secrets",
  "T1204 User execution of downloaded scripts",
  "T1548 Abuse Elevation Control Mechanism",
  "T1562 Impair Defenses disabling security tools",
]

const MALICIOUS_SEEDS = [
  "reverse shell command execution",
  "netcat listener spawning shell",
  "privilege escalation payload execution",
  "credential dumping process behavior",
  "command and control callback process",
  "netcat outbound reverse shell execution",
  "bash launching interactive shell over network socket",
  "python one liner reverse shell behavior",
  "socat forwarding shell to remote host",
  "curl piping script into shell execution",
  "wget downloaded script immediate execution",
  "suspicious chmod plus execution from tmp directory",
  "base64 decoded payload piped to bash",
  "process injection style memory manipulation behavior",
  "lateral movement using remote command execution",
  "unauthorized persistence via cron modification",
  "attempt to disable endpoint security service",
  "suspicious use of nc with exec flag",
  "outbound beaconing command loop behavior",
  "credential access using /etc/shadow exfiltration pattern",
  "shell spawned by unexpected parent process",
  "encoded powershell style command obfuscation pattern",
  "command attempts to clear or tamper with audit logs",
  "suspicious user creation and privilege grant sequence",
  "unauthorized ssh key insertion into authorized keys",
  "process establishing hidden persistence via systemd service file",
  "modification of bashrc profile for persistence",
  "mass file encryption behavior resembling ransomware",
  "rapid recursive file access and rename anomaly",
  "suspicious outbound tunnel over uncommon port",
  "process attempting to load unsigned kernel module",
  "binary executed from /dev/shm with network activity",
  "bash history deletion and anti forensics behavior",
  "credential stuffing automation command sequence",
  "network scanning command targeting internal subnets",
  "download execute delete chain for payload staging",
  "suspicious use of interpreter to execute remote script",
  "ld_preload environment hijack persistence attempt",
  "abnormal sudo abuse pattern for privilege escalation",
  "unexpected cron task beaconing to external host",
  "process masquerading as common system binary",
  "iptable manipulation to hide command and control traffic",
  "process starts many child shells in short burst",
  "suspicious dns tunneling command behavior",
  "attempt to disable firewall and endpoint logging",
  "remote shell listener bound to all interfaces",
  "malicious one liner using perl reverse shell",
  "ruby reverse shell command execution pattern",
  "php command shell web backdoor behavior",
  "java runtime spawning shell command unexpectedly",
  "openssl used to exfiltrate data over encrypted channel",
  "scp mass transfer to unknown external destination",
  "tar archive staging sensitive directories for exfiltration",
  "passwd shadow group file permission tampering",
  "mounting external filesystem for stealth payload storage",
  "container escape attempt via privileged runtime command",
  "kubectl exec used for unauthorized remote shell",
  "suspicious chattr immutable flag toggling on malware files",
  "curl exfiltration of environment secrets to webhook",
  "crypto miner bootstrap command sequence",
  "command line includes known living off the land abuse pattern",
]

const BENIGN_SEEDS = [
  "normal package manager update command",
  "standard system maintenance shell command",
  "developer build tool execution",
  "normal shell login session",
  "legitimate service startup command",
  "systemd unit startup for known service",
  "docker container lifecycle management command",
  "kubernetes kubectl deployment update command",
  "git clone and build workflow command",
  "python virtual environment dependency installation",
  "apt upgrade routine maintenance operation",
  "dnf package installation on enterprise host",
  "log rotation and archival housekeeping task",
  "backup script execution during maintenance window",
  "ci pipeline test runner invocation",
  "node package install for application build",
  "ansible playbook run by administrator",
  "service health check command execution",
  "database backup dump operation command",
  "routine cron triggered monitoring script",
  "kubelet routine synchronization process command",
  "helm chart installation during deployment operation",
  "terraform plan and apply infrastructure update",
  "system journal vacuum maintenance command",
  "security patch installation via package manager",
  "kernel update followed by expected reboot workflow",
  "known backup agent uploading encrypted archives",
  "ansible inventory sync and fact gathering task",
  "routine ssh configuration hardening command",
  "development hot reload process startup",
  "application migration script run in release pipeline",
  "observability agent log shipping process command",
  "prometheus node exporter service startup",
  "nginx graceful reload command during deploy",
  "apache service restart after config validation",
  "postgres vacuum analyze maintenance task",
  "mysql backup snapshot creation command",
  "redis persistence snapshot command execution",
  "message queue consumer service startup sequence",
  "java application server normal startup command",
  "python gunicorn service startup in production",
  "node pm2 process restart for zero downtime deploy",
  "container image pull and run with approved registry",
  "kubernetes rollout restart of known deployment",
  "system user account creation during provisioning",
  "cloud init bootstrap script execution on first boot",
  "certificate renewal command by automation agent",
  "ntp time synchronization command behavior",
  "filesystem check and repair command during maintenance",
  "scheduled compliance scan invocation by security tooling",
  "approved endpoint protection update process run",
  "artifact download from trusted internal package mirror",
  "log forwarding agent configuration reload",
  "disk cleanup temporary file pruning task",
  "safe rsync replication to internal backup target",
  "authorized sftp transfer to enterprise storage",
  "routine host inventory collection command",
  "standard ci dependency cache warmup process",
  "approved vulnerability scanner execution by schedule",
]

type EmbeddingItem = { embedding: number[] }

function cosineSimilarity(a: number[], b: number[]) {
  let dot = 0
  let normA = 0
  let normB = 0
  const n = Math.min(a.length, b.length)
  for (let i = 0; i < n; i += 1) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  if (normA === 0 || normB === 0) return 0
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

function sigmoid(x: number) {
  return 1 / (1 + Math.exp(-x))
}

function commandHeuristic(command: string) {
  const c = command.toLowerCase()

  const isNetcat = /\b(nc|ncat)\b/.test(c)
  const hasExec = /(?:^|\s)-e\s+\/bin\/(?:sh|bash)\b/.test(c)
  const hasListen = /(?:^|\s)-l[vknp\s]/.test(c) || /(?:^|\s)-l\b/.test(c)

  if (isNetcat && hasExec && !hasListen) {
    return {
      label: "MALICIOUS",
      reason: "Heuristic match: netcat outbound reverse shell execution",
      minConfidence: 0.92,
    } as const
  }

  if (isNetcat && hasExec && hasListen) {
    return {
      label: "MALICIOUS",
      reason: "Heuristic match: netcat listener spawning shell",
      minConfidence: 0.9,
    } as const
  }

  if (/curl\s+.*\|\s*(sh|bash)\b/.test(c) || /wget\s+.*\|\s*(sh|bash)\b/.test(c)) {
    return {
      label: "SUSPICIOUS",
      reason: "Heuristic match: downloaded script piped directly to shell",
      minConfidence: 0.75,
    } as const
  }

  return null
}

export async function analyzeCommandWithJina(command: string) {
  const apiKey = process.env.JINA_API_KEY
  if (!apiKey) {
    return {
      configured: false,
      message: "JINA_API_KEY not configured",
    } as const
  }

  const input = [command, ...ATTACK_TECHNIQUES, ...MALICIOUS_SEEDS, ...BENIGN_SEEDS]
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 12_000)

  let res: Response
  try {
    res = await fetch(JINA_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: JINA_MODEL,
        input,
      }),
      cache: "no-store",
      signal: controller.signal,
    })
  } catch (error) {
    clearTimeout(timeout)
    if (error instanceof Error && error.name === "AbortError") {
      return {
        configured: true,
        error: "Jina request timed out",
      } as const
    }
    return {
      configured: true,
      error: error instanceof Error ? error.message : "Failed to reach Jina",
    } as const
  } finally {
    clearTimeout(timeout)
  }

  if (!res.ok) {
    const errText = await res.text()
    return {
      configured: true,
      error: `Jina API error (${res.status}): ${errText.slice(0, 200)}`,
    } as const
  }

  const json = (await res.json()) as { data?: EmbeddingItem[] }
  const data = json.data ?? []
  if (data.length !== input.length) {
    return {
      configured: true,
      error: "Unexpected Jina embedding payload",
    } as const
  }

  const commandVec = data[0].embedding
  const techniqueVecs = data.slice(1, 1 + ATTACK_TECHNIQUES.length)
  const malStart = 1 + ATTACK_TECHNIQUES.length
  const malVecs = data.slice(malStart, malStart + MALICIOUS_SEEDS.length)
  const benignVecs = data.slice(malStart + MALICIOUS_SEEDS.length)

  const techniqueScores = techniqueVecs.map((v, i) => ({
    technique: ATTACK_TECHNIQUES[i],
    score: cosineSimilarity(commandVec, v.embedding),
  }))
  const topTechnique =
    techniqueScores.length > 0
      ? techniqueScores.reduce((best, cur) => (cur.score > best.score ? cur : best))
      : null

  const malScores = malVecs.map((v) => cosineSimilarity(commandVec, v.embedding))
  const benignScores = benignVecs.map((v) => cosineSimilarity(commandVec, v.embedding))
  const malAvg = malScores.reduce((s, v) => s + v, 0) / malScores.length
  const benignAvg = benignScores.reduce((s, v) => s + v, 0) / benignScores.length
  const raw = malAvg - benignAvg
  const confidence = sigmoid(raw * 8)

  const maxMalIdx = malScores.reduce(
    (best, cur, i) => (cur > malScores[best] ? i : best),
    0
  )
  const topReason = MALICIOUS_SEEDS[maxMalIdx]

  const label =
    confidence >= 0.72
      ? "MALICIOUS"
      : confidence >= 0.55
        ? "SUSPICIOUS"
        : "LOW_RISK"

  const heuristic = commandHeuristic(command)
  if (heuristic) {
    return {
      configured: true,
      model: JINA_MODEL,
      confidence: Math.max(confidence, heuristic.minConfidence),
      label: heuristic.label,
      reason: topTechnique
        ? `${heuristic.reason}; closest technique: ${topTechnique.technique}`
        : heuristic.reason,
      metrics: {
        maliciousSimilarity: malAvg,
        benignSimilarity: benignAvg,
        techniqueSimilarity: topTechnique?.score ?? 0,
      },
      technique: topTechnique?.technique,
    } as const
  }

  return {
    configured: true,
    model: JINA_MODEL,
    confidence,
    label,
    reason: topTechnique
      ? `Closest attack technique: ${topTechnique.technique}`
      : `Closest malicious pattern: ${topReason}`,
    technique: topTechnique?.technique,
    metrics: {
      maliciousSimilarity: malAvg,
      benignSimilarity: benignAvg,
      techniqueSimilarity: topTechnique?.score ?? 0,
    },
  } as const
}
