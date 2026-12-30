/**
 * seam-harness.ts — the shared in-process seam helper (issue #1169, lever 2).
 *
 * The 14 `*-inprocess.test.ts` suites drive a module's exported surface
 * in-process so line coverage is measured where a spawned child never is
 * (issue #1040 D20). Every one of them had to swap the same process
 * boundaries: capture `process.stdout.write` / `process.stderr.write`, turn a
 * `process.exit(n)` into a returned code, restore every boundary in a
 * `finally` (a genuine throw still surfaces as a test failure), and join the
 * captured bytes. This module owns that contract once.
 *
 * Nothing here asserts a suite's behavior — it only swaps and restores the
 * process boundary, so a suite keeps every case count and assertion
 * (`IR3-test-immutability`).
 */

/** The one sentinel a swapped `process.exit` throws, caught by the seam. */
const EXIT_SENTINEL: unique symbol = Symbol("seam-exit");

/** What a seam call returns: both captured streams and the exit code. */
export interface SeamResult {
  code: number;
  stdout: string;
  stderr: string;
}

type WriteBoundary = { write: unknown };
type ExitBoundary = { exit: unknown };

/** Install the capture on both write streams and the exit sentinel. */
function installBoundary(): { out: string[]; err: string[]; restore: () => void; exitCode: () => number | null } {
  const out: string[] = [];
  const err: string[] = [];
  const originalOut = process.stdout.write;
  const originalErr = process.stderr.write;
  const originalExit = process.exit;
  const state: { exit: number | null } = { exit: null };
  const sinkOf = (chunks: string[]) => (chunk: unknown): boolean => {
    chunks.push(String(chunk));
    return true;
  };
  (process.stdout as unknown as WriteBoundary).write = sinkOf(out);
  (process.stderr as unknown as WriteBoundary).write = sinkOf(err);
  (process as unknown as ExitBoundary).exit = ((code?: number): never => {
    state.exit = code === undefined ? 0 : code;
    throw EXIT_SENTINEL;
  }) as unknown;
  const restore = (): void => {
    (process.stdout as unknown as WriteBoundary).write = originalOut;
    (process.stderr as unknown as WriteBoundary).write = originalErr;
    (process as unknown as ExitBoundary).exit = originalExit;
  };
  return { out, err, restore, exitCode: () => state.exit };
}

/** Run a function under the swapped boundary, awaiting its result.
 *
 * The returned code is the one `process.exit(n)` carried when the call ended
 * that way; otherwise a numeric return value is the code (a `main()` that
 * answers its status instead of exiting), and a call that neither exits nor
 * returns a number answers 0. */
export async function captureSeam(fn: () => unknown, options: { cwd?: string } = {}): Promise<SeamResult> {
  const boundary = installBoundary();
  const previousCwd = options.cwd === undefined ? undefined : process.cwd();
  if (options.cwd !== undefined) process.chdir(options.cwd);
  let returned: unknown;
  try {
    returned = await fn();
  } catch (error) {
    if (error !== EXIT_SENTINEL) throw error;
  } finally {
    boundary.restore();
    if (previousCwd !== undefined) process.chdir(previousCwd);
  }
  const code = boundary.exitCode() === null ? (typeof returned === "number" ? returned : 0) : boundary.exitCode()!;
  return { code, stdout: boundary.out.join(""), stderr: boundary.err.join("") };
}

/** The synchronous form of `captureSeam` — no await between swap and restore. */
export function captureSeamSync(fn: () => unknown, options: { cwd?: string } = {}): SeamResult {
  const boundary = installBoundary();
  const previousCwd = options.cwd === undefined ? undefined : process.cwd();
  if (options.cwd !== undefined) process.chdir(options.cwd);
  let returned: unknown;
  try {
    returned = fn();
  } catch (error) {
    if (error !== EXIT_SENTINEL) throw error;
  } finally {
    boundary.restore();
    if (previousCwd !== undefined) process.chdir(previousCwd);
  }
  const code = boundary.exitCode() === null ? (typeof returned === "number" ? returned : 0) : boundary.exitCode()!;
  return { code, stdout: boundary.out.join(""), stderr: boundary.err.join("") };
}

/** The io object a `run(argv, io)` seam takes: two write sinks plus joiners. */
export interface Sink {
  out: () => string;
  err: () => string;
  io: { stdout: { write: (chunk: unknown) => boolean }; stderr: { write: (chunk: unknown) => boolean } };
}

/** One captured io object: writes land in the sink, `out()`/`err()` join them. */
export function sink(): Sink {
  const out: string[] = [];
  const err: string[] = [];
  return {
    io: {
      stdout: { write: (chunk: unknown) => { out.push(String(chunk)); return true; } },
      stderr: { write: (chunk: unknown) => { err.push(String(chunk)); return true; } },
    },
    out: () => out.join(""),
    err: () => err.join(""),
  };
}
