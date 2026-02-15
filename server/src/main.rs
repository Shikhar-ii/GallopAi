use anyhow::Result;
use axum::{
    extract::State,
    http::StatusCode,
    routing::{get, post},
    Json, Router,
};
use dotenvy::from_filename;
use once_cell::sync::Lazy;
use serde::{Deserialize, Serialize};
use std::io::{stdin, stdout, Write};
use std::{collections::VecDeque, net::SocketAddr, sync::Arc};
use tokio::io::{stdin as tokio_stdin, AsyncBufReadExt, BufReader};
use tokio::net::TcpListener;
use tokio::sync::Mutex;
use tracing::{error, info, warn};

static ELASTIC_URL: Lazy<Option<String>> = Lazy::new(|| std::env::var("ELASTIC_URL").ok());
static ELASTIC_API_KEY: Lazy<Option<String>> = Lazy::new(|| std::env::var("ELASTIC_API_KEY").ok());
static PROCESS_INDEX: Lazy<String> = Lazy::new(|| {
    std::env::var("PROCESS_INDEX").unwrap_or_else(|_| "logs-processstart".to_string())
});
static OPENAI_API_KEY: Lazy<Option<String>> = Lazy::new(|| std::env::var("OPENAI_API_KEY").ok());
static OPENAI_BASE: Lazy<String> = Lazy::new(|| {
    std::env::var("OPENAI_BASE").unwrap_or_else(|_| "https://api.openai.com/v1".to_string())
});
static OPENAI_MODEL: Lazy<String> =
    Lazy::new(|| std::env::var("OPENAI_MODEL").unwrap_or_else(|_| "gpt-4o-mini".to_string()));

#[derive(Clone, Default)]
struct AppState {
    commands: Arc<Mutex<VecDeque<AgentCommand>>>,
    agents: Arc<Mutex<AgentSet>>,
}

#[derive(Default)]
struct AgentSet {
    ids: Vec<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
struct ProcessDoc {
    #[serde(rename = "@timestamp")]
    timestamp: String,
    host: Host,
    process: Process,
    event: Event,
    user: User,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
struct Host {
    id: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
struct Process {
    pid: i32,
    ppid: i32,
    #[serde(default)]
    tid: i32,
    #[serde(default)]
    pid_ns: i32,
    #[serde(default)]
    ppid_ns: i32,
    #[serde(default)]
    pid_host: i32,
    #[serde(default)]
    ppid_host: i32,
    name: String,
    command_line: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
struct Event {
    kind: String,
    category: Vec<String>,
    action: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
struct User {
    id: u32,
    gid: u32,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
struct AgentCommand {
    id: uuid::Uuid,
    agent_id: String,
    instruction: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
struct AgentCommandResponse {
    id: uuid::Uuid,
    agent_id: String,
    instruction: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
struct AgentResult {
    id: uuid::Uuid,
    agent_id: String,
    output: String,
    status: String,
}

#[derive(Debug, Serialize, Deserialize)]
struct OpenAIChatRequest {
    messages: serde_json::Value,
    #[serde(default = "default_model")]
    model: String,
}

#[derive(Debug, Serialize, Deserialize)]
struct OpenAIChatResponse {
    response: serde_json::Value,
}

fn default_model() -> String {
    OPENAI_MODEL.clone()
}

#[tokio::main]
async fn main() -> Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(tracing_subscriber::EnvFilter::from_default_env())
        .init();

    let _ = from_filename(".env");

    let state = AppState::default();
    let cli_state = state.clone();
    let app = Router::new()
        .route("/health", get(|| async { StatusCode::OK }))
        .route("/v1/ingest/processes", post(ingest_processes))
        .route("/v1/agent/commands", get(next_command))
        .route("/v1/agent/commands", post(enqueue_command))
        .route("/v1/agent/list", get(list_agents))
        .route("/v1/agent/result", post(agent_result))
        .route("/v1/openai/chat", post(openai_chat))
        .with_state(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], 8080));
    info!("server listening on {addr}");
    let listener = TcpListener::bind(addr).await?;

    // CLI task for interactive commands
    let cli = tokio::spawn(async move {
        let stdin = BufReader::new(tokio_stdin());
        let mut lines = stdin.lines();
        loop {
            eprint!("cmd> ");
            let _ = stdout().flush();
            if let Ok(Some(line)) = lines.next_line().await {
                let cmd = line.trim();
                if cmd.is_empty() {
                    continue;
                }
                if cmd == "list" {
                    let agents = cli_state.agents.lock().await;
                    eprintln!("Agents: {:?}", agents.ids);
                    continue;
                }
                let mut parts = cmd.splitn(2, ' ');
                let agent = parts.next().unwrap_or("").trim();
                let instr = parts.next().unwrap_or("").trim();
                if agent.is_empty() || instr.is_empty() {
                    eprintln!("Usage: <agent_id> <instruction>  |  list");
                    continue;
                }
                {
                    let mut agents = cli_state.agents.lock().await;
                    if !agents.ids.contains(&agent.to_string()) {
                        agents.ids.push(agent.to_string());
                    }
                }
                let mut queue = cli_state.commands.lock().await;
                let cmd_obj = AgentCommand {
                    id: uuid::Uuid::new_v4(),
                    agent_id: agent.to_string(),
                    instruction: instr.to_string(),
                };
                queue.push_back(cmd_obj.clone());
                info!(
                    "queued command for agent={} instruction=\"{}\"",
                    agent, instr
                );
            } else {
                break;
            }
        }
    });

    let server = axum::serve(listener, app);
    let _ = tokio::join!(server, cli);
    Ok(())
}

async fn ingest_processes(
    State(state): State<AppState>,
    Json(payload): Json<Vec<ProcessDoc>>,
) -> Result<StatusCode, (StatusCode, String)> {
    info!("ingest received {} docs", payload.len());
    if payload.is_empty() {
        return Ok(StatusCode::OK);
    }
    // Filter out agent remediation/exec results; only process events are ingested to ES
    let filtered: Vec<ProcessDoc> = payload
        .into_iter()
        .filter(|d| d.event.category.contains(&"process".to_string()))
        .collect();
    if filtered.is_empty() {
        return Ok(StatusCode::OK);
    }
    if let Some(first) = filtered.first() {
        let mut agents = state.agents.lock().await;
        if !agents.ids.contains(&first.host.id) {
            agents.ids.push(first.host.id.clone());
        }
    }
    if let Some(url) = ELASTIC_URL.as_ref() {
        if let Err(e) = bulk_send(url, &filtered).await {
            error!("bulk send error: {e:?}");
            return Err((StatusCode::BAD_GATEWAY, format!("elastic error: {e}")));
        }
    } else {
        warn!("ELASTIC_URL not set; skipping bulk ingest");
    }
    // No automatic commands here; commands are enqueued via CLI or other APIs.
    Ok(StatusCode::ACCEPTED)
}

async fn bulk_send(url: &str, docs: &[ProcessDoc]) -> Result<()> {
    let mut body = String::new();
    for doc in docs {
        body.push_str(&format!(
            "{{\"index\":{{\"_index\":\"{}\"}}}}\n",
            *PROCESS_INDEX
        ));
        body.push_str(&serde_json::to_string(doc)?);
        body.push('\n');
    }
    let client = reqwest::Client::new();
    let mut req = client
        .post(format!("{}/_bulk", url))
        .header("Content-Type", "application/x-ndjson")
        .body(body);
    if let Some(key) = ELASTIC_API_KEY.as_ref() {
        req = req.header("Authorization", format!("ApiKey {}", key));
    }
    let resp = req.send().await?;
    let status = resp.status();
    if !status.is_success() {
        let text = resp.text().await.unwrap_or_default();
        anyhow::bail!("bulk failed: {} {}", status, text);
    }
    Ok(())
}

async fn next_command(State(state): State<AppState>) -> Json<Vec<AgentCommandResponse>> {
    let mut commands = state.commands.lock().await;
    let mut out = Vec::new();
    while let Some(cmd) = commands.pop_front() {
        out.push(AgentCommandResponse {
            id: cmd.id,
            agent_id: cmd.agent_id,
            instruction: cmd.instruction,
        });
    }
    Json(out)
}

#[derive(Debug, Deserialize)]
struct EnqueueRequest {
    agent_id: String,
    instruction: String,
}

async fn enqueue_command(
    State(state): State<AppState>,
    Json(body): Json<serde_json::Value>,
) -> Result<StatusCode, (StatusCode, String)> {
    let mut items: Vec<EnqueueRequest> = Vec::new();
    if body.is_array() {
        items = serde_json::from_value(body).map_err(|e| {
            (
                StatusCode::BAD_REQUEST,
                format!("invalid list payload: {e}"),
            )
        })?;
    } else {
        let single: EnqueueRequest = serde_json::from_value(body)
            .map_err(|e| (StatusCode::BAD_REQUEST, format!("invalid payload: {e}")))?;
        items.push(single);
    }

    let mut queue = state.commands.lock().await;
    let mut agents = state.agents.lock().await;

    for item in items {
        if item.agent_id.trim().is_empty() || item.instruction.trim().is_empty() {
            continue;
        }
        if !agents.ids.contains(&item.agent_id) {
            agents.ids.push(item.agent_id.clone());
        }
        queue.push_back(AgentCommand {
            id: uuid::Uuid::new_v4(),
            agent_id: item.agent_id,
            instruction: item.instruction,
        });
    }
    Ok(StatusCode::ACCEPTED)
}

async fn list_agents(State(state): State<AppState>) -> Json<Vec<String>> {
    let agents = state.agents.lock().await;
    Json(agents.ids.clone())
}

async fn agent_result(Json(result): Json<AgentResult>) -> StatusCode {
    if result.output.trim().is_empty() {
        return StatusCode::BAD_REQUEST;
    }
    eprintln!(
        "[agent-result] agent={} id={} status={} output=\"{}\"",
        result.agent_id, result.id, result.status, result.output
    );
    info!(
        "agent {} completed {} status={} output={}",
        result.agent_id, result.id, result.status, result.output
    );
    StatusCode::OK
}

async fn openai_chat(
    Json(body): Json<OpenAIChatRequest>,
) -> Result<Json<OpenAIChatResponse>, (StatusCode, String)> {
    let key = match OPENAI_API_KEY.as_ref() {
        Some(k) => k,
        None => {
            return Err((
                StatusCode::BAD_REQUEST,
                "OPENAI_API_KEY not set".to_string(),
            ))
        }
    };
    let client = reqwest::Client::new();
    let payload = serde_json::json!({
        "model": body.model,
        "messages": body.messages,
    });
    let resp = client
        .post(format!("{}/chat/completions", *OPENAI_BASE))
        .header("Authorization", format!("Bearer {}", key))
        .json(&payload)
        .send()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?;
    let status = resp.status();
    let json = resp
        .json::<serde_json::Value>()
        .await
        .map_err(|e| (StatusCode::BAD_GATEWAY, e.to_string()))?;
    if !status.is_success() {
        return Err((StatusCode::BAD_GATEWAY, json.to_string()));
    }
    Ok(Json(OpenAIChatResponse { response: json }))
}
