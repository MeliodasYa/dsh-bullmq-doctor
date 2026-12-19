# dsh-bullmq-doctor

Zero-token BullMQ & Redis job-queue auditor: flags missing removeOnComplete/removeOnFail Redis RAM leaks, Workers omitting .on('error'), large buffer/base64 payloads in jobs, unbounded attempts without backoff, and sync blocking calls starving lockDuration, with a hardened Worker factory.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `bullmq_doctor_scan`: Scan JS/TS BullMQ code for missing removeOnComplete/Fail, missing worker error listeners, oversized payloads, excessive attempts without backoff, and sync lock starvation.
- `bullmq_doctor_generate_worker`: Generate zero-dep BullMQ defaultJobOptions & guarded Worker factory from 'concurrency=10 keepCompleted=500 keepFailed=1000 lockDurationMs=30000'.

## Develop

```bash
npm run check
```

## License

MIT
