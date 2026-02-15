use libbpf_cargo::SkeletonBuilder;
use std::env;
use std::io::{Error, ErrorKind, Result};

fn main() -> Result<()> {
    let manifest_dir = env::var("CARGO_MANIFEST_DIR").unwrap();
    let includes = [
        format!("-I{}/bpftool/src", manifest_dir),
        format!("-I{}/bpftool/src/include", manifest_dir),
        format!("-I{}/bpftool/src/libbpf/include", manifest_dir),
    ];

    SkeletonBuilder::new()
        .source("bpf/execsnoop.bpf.c")
        .clang_args(["-D__TARGET_ARCH_x86"])
        .clang_args(includes)
        .build_and_generate("src/bpf_skel.rs")
        .map_err(|e| Error::new(ErrorKind::Other, format!("{e}")))?;
    Ok(())
}
