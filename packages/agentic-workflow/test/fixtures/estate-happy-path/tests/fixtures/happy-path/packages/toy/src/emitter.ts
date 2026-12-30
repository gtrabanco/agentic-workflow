/**
 * emitter.ts — the refusal-carrying surface the happy-path-only scratch fixture
 * protects (AC4). Its two refusal codes are the live failure surface the
 * `happy-path-only` standard reads.
 */

export class EmitRefusal extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export function emit(value: string, { dryRun = false }: { dryRun?: boolean } = {}): string {
  if (dryRun) throw new EmitRefusal("emit-dry-run", "dry-run refuses to write");
  if (value.trim() === "") throw new EmitRefusal("emit-empty", "an empty value is refused");
  return `emitted:${value}`;
}
