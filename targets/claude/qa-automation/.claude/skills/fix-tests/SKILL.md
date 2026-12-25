---
name: fix-tests
description: Diagnose failing tests, identify root cause (test bug vs application bug vs environment flake), apply minimal fix, and verify green execution.
user-invocable: true
disable-model-invocation: true
argument-hint: "[target]"
---

# Fix Failing Tests

## Inputs

Extract these from the user message or conversation. Ask for any required inputs that are missing.

- `target`: Test file, directory, or failing command

Load the `diagnosing-test-failures` skill and apply it to the failing tests in `target`:
1. Run the failing test(s) and capture the complete error output.
2. Classify the root cause: **test bug**, **application defect**, or **environment/timing flake**.
3. If it is a test bug, apply the smallest clean fix without weakening assertions.
4. If it is an application bug, do NOT weaken the assertion — report the defect with reproduction evidence and call `test.fail(true, 'BUG: ...')` right before the failing assertion, so the test turns red once the bug is fixed. Use `test.fixme()` only when running the test is unsafe or very slow.
5. Re-run the affected spec twice to confirm stability.
