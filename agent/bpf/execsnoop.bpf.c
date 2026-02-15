#include "vmlinux.h"
#include <bpf/bpf_helpers.h>
#include <bpf/bpf_tracing.h>
#include <bpf/bpf_core_read.h>

char LICENSE[] SEC("license") = "GPL";

#define MAX_ARGS 8
#define MAX_ARG_LEN 256

struct event {
    u32 pid;
    u32 tid;
    u32 ppid;
    u32 uid;
    u32 gid;
    char comm[TASK_COMM_LEN];
    char args[MAX_ARGS][MAX_ARG_LEN];
    u32 argc;
};

struct {
    __uint(type, BPF_MAP_TYPE_RINGBUF);
    __uint(max_entries, 256 * 1024);
} events SEC(".maps");

SEC("tracepoint/syscalls/sys_enter_execve")
int handle_execve(struct trace_event_raw_sys_enter *ctx)
{
    const char *const *argv = (const char *const *)ctx->args[1];
    struct event *e;
    u32 i;

    e = bpf_ringbuf_reserve(&events, sizeof(*e), 0);
    if (!e)
        return 0;

    u64 pid_tgid = bpf_get_current_pid_tgid();
    u64 uid_gid = bpf_get_current_uid_gid();
    u32 tgid = (u32)(pid_tgid >> 32);
    u32 tid = (u32)(pid_tgid & 0xFFFFFFFF);
    e->pid = tgid;
    e->tid = tid;
    e->uid = (u32)uid_gid;
    e->gid = (u32)(uid_gid >> 32);
    struct task_struct *task = (struct task_struct *)bpf_get_current_task();
    e->ppid = BPF_CORE_READ(task, real_parent, tgid);
    e->argc = 0;
    bpf_get_current_comm(&e->comm, sizeof(e->comm));

#pragma unroll
    for (i = 0; i < MAX_ARGS; i++) {
        const char *argp = NULL;
        bpf_probe_read_user(&argp, sizeof(argp), &argv[i]);
        if (!argp)
            break;
        long len = bpf_probe_read_user_str(e->args[i], MAX_ARG_LEN, argp);
        if (len < 1)
            break;
        e->argc++;
    }

    bpf_ringbuf_submit(e, 0);
    return 0;
}
