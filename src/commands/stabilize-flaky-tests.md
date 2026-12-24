---
name: stabilize-flaky-tests
title: Stabilize Flaky Tests
description: "Identify root causes of intermittent test failures (race conditions, shared state, clock/network coupling) and harden the tests for deterministic CI runs."
inputs:
  target: "Flaky test file or suite path"
---

Load the `stabilizing-flaky-tests` skill and harden the tests in `target`:
1. Reproduce flakiness using `--repeat-each=5` (or equivalent).
2. Eliminate root causes: replace arbitrary waits with web-first assertions, isolate shared state/data, mock unstable external dependencies or clock if appropriate.
3. Verify the stabilized spec passes cleanly across repeated runs.
