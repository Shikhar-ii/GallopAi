use anyhow::Result;
use libbpf_rs::RingBufferBuilder;
use once_cell::sync::Lazy;
use serde::{Deserialize, Serialize};
use std::env;
use std::fs;
use std::os::raw::c_char;
use std::sync::Mutex;
use std::time::Instant;
use tokio::process::Command as TokioCommand;
use tokio::sync::mpsc;
use tokio::time::timeout;
use tokio::time::{sleep, Duration};
use tracing::{error, info};

mod bpf_skel;
use bpf_skel::ExecsnoopSkelBuilder;
use libbpf_rs::skel::OpenSkel;
use libbpf_rs::skel::Skel;
use libbpf_rs::skel::SkelBuilder;

static SERVER_URL: Lazy<String> = Lazy::new(|| {
    env::var("SERVER_URL").unwrap_or_else(|_| "https://api.joingallop.com".to_string())
});
static HOST_ID: Lazy<String> = Lazy::new(|| {
    hostname::get()
        .unwrap_or_default()
        .to_string_lossy()
        .to_string()
});
static MODEL: Lazy<String> =
    Lazy::new(|| env::var("OPENAI_MODEL").unwrap_or_else(|_| "gpt-4o-mini".to_string()));
static SUPPRESS_UNTIL: Lazy<Mutex<Option<Instant>>> = Lazy::new(|| Mutex::new(None));

#[derive(Serialize, Clone, Debug)]
struct ProcessDoc {
    #[serde(rename = "@timestamp")]
    timestamp: String,
    host: Host,
    process: Process,
    event: Event,
    user: User,
}

#[derive(Serialize, Clone, Debug)]
struct Host {
    id: String,
}

#[derive(Serialize, Clone, Debug)]
struct Process {
    pid: i32,  // host pid (killable on host)
    ppid: i32, // host ppid
    tid: i32,
    pid_ns: i32,
    ppid_ns: i32,
    pid_host: i32,
    ppid_host: i32,
    name: String,
    command_line: String,
}

#[derive(Serialize, Clone, Debug)]
struct Event {
    kind: String,
    category: Vec<String>,
    action: String,
}

#[derive(Serialize, Clone, Debug)]
struct User {
    id: u32,
    gid: u32,
}

#[derive(Debug, Deserialize)]
struct AgentCommand {
    id: uuid::Uuid,
    agent_id: String,
    instruction: String,
}

#[derive(Debug, Serialize)]
struct AgentResultPayload {
    id: uuid::Uuid,
    agent_id: String,
    output: String,
    status: String,
}

async fn bulk_ingest(docs: &[ProcessDoc]) -> Result<()> {
    if docs.is_empty() {
        return Ok(());
    }
    let client = reqwest::Client::new();
    let mut req = client
        .post(format!("{}/v1/ingest/processes", *SERVER_URL))
        .json(&docs);
    let resp = req.send().await?;
    let status = resp.status();
    if !status.is_success() {
        let text = resp.text().await.unwrap_or_default();
        anyhow::bail!("bulk ingest failed: {} {}", status, text);
    }
    Ok(())
}

async fn process_ingest_loop(mut rx: mpsc::Receiver<ProcessDoc>) {
    let mut batch: Vec<ProcessDoc> = Vec::with_capacity(64);
    let mut last_flush = tokio::time::Instant::now();
    loop {
        let timeout = tokio::time::sleep(Duration::from_millis(200));
        tokio::pin!(timeout);
        tokio::select! {
            maybe_doc = rx.recv() => {
                if let Some(doc) = maybe_doc {
                    info!("process event pid={} name={} cmdline=\"{}\" ppid={} uid={} gid={}",
                        doc.process.pid,
                        doc.process.name,
                        doc.process.command_line,
                        doc.process.ppid,
                        doc.user.id,
                        doc.user.gid,
                    );
                    info!("host_pid={} host_ppid={} ns_pid={} ns_ppid={}",
                        doc.process.pid_host,
                        doc.process.ppid_host,
                        doc.process.pid,
                        doc.process.ppid,
                    );
                    batch.push(doc);
                    if batch.len() >= 50 {
                        if let Err(e) = bulk_ingest(&batch).await {
                            error!("bulk ingest error: {e:?}");
                        }
                        batch.clear();
                        last_flush = tokio::time::Instant::now();
                    }
                    continue;
                } else {
                    // channel closed: flush remaining and exit
                    if let Err(e) = bulk_ingest(&batch).await {
                        error!("bulk ingest error on shutdown: {e:?}");
                    }
                    break;
                }
            }
            _ = &mut timeout => {
                if !batch.is_empty() && last_flush.elapsed() >= Duration::from_millis(200) {
                    if let Err(e) = bulk_ingest(&batch).await {
                        error!("bulk ingest error: {e:?}");
                    }
                    batch.clear();
                    last_flush = tokio::time::Instant::now();
                }
            }
        }
    }
}

async fn codex_connector() {
    loop {
        info!("codex connector heartbeat");
        sleep(Duration::from_secs(15)).await;
    }
}

async fn command_loop() {
    let mut running = true;
    while running {
        match fetch_commands().await {
            Ok(cmds) => {
                for cmd in cmds.into_iter().filter(|c| c.agent_id == *HOST_ID) {
                    info!(
                        "command received id={} agent={} instr=\"{}\"",
                        cmd.id, cmd.agent_id, cmd.instruction
                    );
                    let output = process_instruction(&cmd.instruction).await;
                    if let Err(e) = send_result(&cmd.id, &cmd.agent_id, &output).await {
                        error!("send result error: {e:?}");
                    }
                    if should_terminate(&cmd.instruction) {
                        info!("termination instruction received; stopping command loop");
                        running = false;
                        break;
                    }
                }
            }
            Err(e) => {
                error!("command fetch error: {e:?}");
            }
        }
        if running {
            sleep(Duration::from_secs(5)).await;
        }
    }
}

async fn process_instruction(instr: &str) -> String {
    info!("processing instruction with codex-like loop: {}", instr);

    if let Some(cmd) = instr
        .strip_prefix("exec ")
        .or_else(|| instr.strip_prefix("run "))
    {
        info!("executing command: {}", cmd);
        match run_command(cmd.trim()).await {
            Ok(out) => return out,
            Err(e) => {
                error!("command exec error: {e:?}");
                return format!("exec error: {e}");
            }
        }
    }

    let mut last = instr.to_string();
    for iter in 0..3 {
        match call_openai(&last).await {
            Ok(resp) => {
                if let Some(tc) = parse_tool_call(&resp) {
                    if tc.action == "exec" {
                        if let Some(cmd) = tc.command {
                            info!("tool call exec command (iter={}): {}", iter, cmd);
                            match run_command(cmd.trim()).await {
                                Ok(out) => last = out,
                                Err(e) => {
                                    error!("exec tool error: {e:?}");
                                    last = format!("exec error: {e}");
                                    break;
                                }
                            }
                        } else {
                            break;
                        }
                    } else if tc.action == "terminate" {
                        info!("tool call terminate signal (iter={})", iter);
                        break;
                    } else {
                        last = resp;
                        break;
                    }
                } else {
                    last = resp;
                    break;
                }
            }
            Err(e) => {
                error!("openai error: {e:?}");
                last = format!("error executing: {}", instr);
                break;
            }
        }
    }
    last
}

#[derive(Serialize)]
struct ChatMessage {
    role: String,
    content: String,
}

#[derive(Serialize)]
struct ChatRequest {
    model: String,
    messages: Vec<ChatMessage>,
}

#[derive(Deserialize)]
struct ToolCall {
    action: String,
    command: Option<String>,
}

fn parse_tool_call(resp: &str) -> Option<ToolCall> {
    serde_json::from_str::<ToolCall>(resp).ok()
}

fn read_pids_from_status(pid_host: i32) -> Option<(i32, i32, i32, i32)> {
    // Returns (host_pid, host_ppid, ns_pid, ns_ppid)
    let path = format!("/proc/{pid_host}/status");
    let Ok(data) = fs::read_to_string(path) else {
        return None;
    };
    let mut pids: Vec<i32> = Vec::new();
    let mut ppid_ns: Option<i32> = None;
    for line in data.lines() {
        if line.starts_with("NSpid:") {
            for val in line.split_whitespace().skip(1) {
                if let Ok(n) = val.parse::<i32>() {
                    pids.push(n);
                }
            }
        }
        if line.starts_with("PPid:") {
            if let Some(val) = line.split_whitespace().nth(1) {
                ppid_ns = val.parse::<i32>().ok();
            }
        }
    }
    if pids.is_empty() {
        return None;
    }
    // NSpid lists from outermost to current; host is first, current ns is last
    let host_pid = *pids.first().unwrap();
    let ns_pid = *pids.last().unwrap();
    let host_ppid = None; // unknown; default to ns ppid for both
    let ns_ppid = ppid_ns.unwrap_or(0);
    Some((host_pid, host_ppid.unwrap_or(ns_ppid), ns_pid, ns_ppid))
}

fn should_terminate(instr: &str) -> bool {
    let lower = instr.trim().to_lowercase();
    matches!(lower.as_str(), "terminate" | "shutdown" | "exit" | "quit")
}

async fn call_openai(instr: &str) -> Result<String> {
    let client = reqwest::Client::new();
    info!(
        "sending to server openai proxy model={} instr=\"{}\"",
        *MODEL, instr
    );
    let req_body = ChatRequest {
        model: MODEL.clone(),
        messages: vec![
            ChatMessage {
                role: "system".to_string(),
                content: "You are an automation agent. If you need to run a shell command, respond ONLY with JSON like {\"action\":\"exec\",\"command\":\"<cmd>\"}. Otherwise, reply with text.".to_string(),
            },
            ChatMessage {
                role: "user".to_string(),
                content: instr.to_string(),
            },
        ],
    };
    let resp = client
        .post(format!("{}/v1/openai/chat", *SERVER_URL))
        .json(&req_body)
        .send()
        .await?;
    let status = resp.status();
    info!("openai proxy response status={}", status);
    let json = resp.json::<serde_json::Value>().await?;
    if !status.is_success() {
        anyhow::bail!("openai proxy failed: {} {}", status, json);
    }
    let content = json
        .pointer("/response/choices/0/message/content")
        .and_then(|v| v.as_str())
        .unwrap_or("(no content)")
        .to_string();
    Ok(content)
}

async fn run_command(cmd: &str) -> Result<String> {
    let duration = Duration::from_secs(5);
    {
        let mut sup = SUPPRESS_UNTIL.lock().unwrap();
        *sup = Some(Instant::now() + duration + Duration::from_secs(1));
    }
    let output = timeout(
        duration,
        TokioCommand::new("sh").arg("-c").arg(cmd).output(),
    )
    .await
    .map_err(|_| anyhow::anyhow!("command timed out"))??;

    let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();

    let mut parts = Vec::new();
    if !stdout.is_empty() {
        parts.push(format!("stdout:\n{}", stdout));
    }
    if !stderr.is_empty() {
        parts.push(format!("stderr:\n{}", stderr));
    }
    if parts.is_empty() {
        Ok("(no output)".to_string())
    } else {
        Ok(parts.join("\n\n"))
    }
}

async fn fetch_commands() -> Result<Vec<AgentCommand>> {
    let client = reqwest::Client::new();
    let resp = client
        .get(format!("{}/v1/agent/commands", *SERVER_URL))
        .send()
        .await?;
    let status = resp.status();
    let json = resp.text().await?;
    if !status.is_success() {
        anyhow::bail!("command fetch failed: {} {}", status, json);
    }
    let cmds: Vec<AgentCommand> = serde_json::from_str(&json)?;
    Ok(cmds)
}

async fn send_result(id: &uuid::Uuid, agent_id: &str, output: &str) -> Result<()> {
    let payload = AgentResultPayload {
        id: *id,
        agent_id: agent_id.to_string(),
        output: output.to_string(),
        status: "completed".to_string(),
    };
    let client = reqwest::Client::new();
    let resp = client
        .post(format!("{}/v1/agent/result", *SERVER_URL))
        .json(&payload)
        .send()
        .await?;
    let status = resp.status();
    if !status.is_success() {
        let text = resp.text().await.unwrap_or_default();
        anyhow::bail!("result post failed: {} {}", status, text);
    }
    Ok(())
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let env_filter = tracing_subscriber::EnvFilter::try_from_default_env()
        .unwrap_or_else(|_| tracing_subscriber::EnvFilter::new("info"));
    tracing_subscriber::fmt().with_env_filter(env_filter).init();

    let (tx, rx) = mpsc::channel(1024);

    let ingest_task = tokio::spawn(process_ingest_loop(rx));
    let bpf_tx = tx.clone();
    let bpf_task = tokio::task::spawn_blocking(move || {
        if let Err(e) = execsnoop_listener(bpf_tx) {
            error!("execsnoop listener error: {e:?}");
        }
    });
    let codex_task = tokio::spawn(codex_connector());
    let command_task = tokio::spawn(command_loop());

    let _ = tokio::join!(ingest_task, bpf_task, codex_task, command_task);
    Ok(())
}

#[repr(C)]
struct BpfEvent {
    pid: u32,
    tid: u32,
    ppid: u32,
    uid: u32,
    gid: u32,
    comm: [c_char; 16],
    args: [[c_char; 256]; 8],
    argc: u32,
}

fn parse_cstr(buf: &[c_char]) -> String {
    let bytes: &[u8] = unsafe { std::mem::transmute(buf) };
    if let Some(pos) = bytes.iter().position(|b| *b == 0) {
        String::from_utf8_lossy(&bytes[..pos]).to_string()
    } else {
        String::from_utf8_lossy(bytes).to_string()
    }
}

fn execsnoop_listener(tx: mpsc::Sender<ProcessDoc>) -> Result<()> {
    let skel_builder = ExecsnoopSkelBuilder::default();
    let mut obj = std::mem::MaybeUninit::uninit();
    let open_skel = skel_builder.open(&mut obj)?;
    let mut skel = open_skel.load()?;
    skel.attach()?;

    let mut ring = RingBufferBuilder::new();
    let tx_clone = tx.clone();
    ring.add(&skel.maps.events, move |data: &[u8]| {
        if let Some(until) = *SUPPRESS_UNTIL.lock().unwrap() {
            if Instant::now() < until {
                return 0;
            }
        }
        if data.len() < std::mem::size_of::<BpfEvent>() {
            return 0;
        }
        let ev: &BpfEvent = unsafe { &*(data.as_ptr() as *const BpfEvent) };
        let name = parse_cstr(&ev.comm);
        let argc = ev.argc.min(ev.args.len() as u32) as usize;
        let mut parts = Vec::new();
        for i in 0..argc {
            let s = parse_cstr(&ev.args[i]);
            if s.is_empty() {
                break;
            }
            parts.push(s);
        }
        let cmdline = parts.join(" ");
        let (pid_host, ppid_host, pid_ns, ppid_ns) = read_pids_from_status(ev.pid as i32)
            .unwrap_or((ev.pid as i32, ev.ppid as i32, ev.pid as i32, ev.ppid as i32));
        let doc = ProcessDoc {
            timestamp: chrono::Utc::now().to_rfc3339(),
            host: Host {
                id: HOST_ID.clone(),
            },
            process: Process {
                pid: pid_host,
                ppid: ppid_host,
                tid: ev.tid as i32,
                pid_ns,
                ppid_ns,
                pid_host,
                ppid_host,
                name,
                command_line: cmdline,
            },
            event: Event {
                kind: "signal".into(),
                category: vec!["process".into()],
                action: "start".into(),
            },
            user: User {
                id: ev.uid,
                gid: ev.gid,
            },
        };
        if tx_clone.blocking_send(doc).is_err() {
            error!("ringbuf: channel closed while sending event");
        }
        0
    })?;
    let mut ring = ring.build()?;
    info!("execsnoop BPF attached");
    loop {
        ring.poll(Duration::from_millis(100))?;
    }
}
