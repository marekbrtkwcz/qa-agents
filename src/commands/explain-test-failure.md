---
name: explain-test-failure
title: Explain Test Failure
description: "Analyze a test failure trace, log, or CI output and explain the root cause and recommended fix without editing files."
inputs:
  failure: "Error log, stack trace, or failing test path"
---

Load the `diagnosing-test-failures` skill. Analyze the provided failure without modifying code and report:
1. Observed failure vs expected behavior
2. Most likely root cause (with evidence from code/trace)
3. Whether this looks like a test defect, product bug, or flake
4. Concrete minimal fix recommendation
