NAME := codex-agent-ingester

.PHONY: all build run fmt clean

all: build

build:
	LIBBPF_SYS_USE_SYSTEM=1 cargo build --release

run:
	cargo run --release

fmt:
	cargo fmt

clean:
	cargo clean
