export interface Logger {
  intro(message: string): void;
  info(message: string): void;
  ok(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

export function createLogger(scope: string): Logger {
  return {
    intro(message: string): void {
      console.log(`\n[${scope}] ${message}`);
    },
    info(message: string): void {
      console.log(`  · ${message}`);
    },
    ok(message: string): void {
      console.log(`  ✓ ${message}`);
    },
    warn(message: string): void {
      console.warn(`  ⚠ ${message}`);
    },
    error(message: string): void {
      console.error(`  ✗ ${message}`);
    },
  };
}
