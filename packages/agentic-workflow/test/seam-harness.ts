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

/** What a seam call returns: both captured streams and the exit code.
 *
 * `code` is the single resolved code every suite asserts. `exit` is the code
 * `process.exit(n)` carried, or `null` when the call never exited; `exitCode`
 * is `process.exitCode` as the call left it (0 when unset). A suite that
 * needs to distinguish an explicit `process.exit` from a returned status reads
 * `exit`, not `code`. */
export interface SeamResult {
  code: number;
  stdout: string;
  stderr: string;
  exit: number | null;
  exitCode: number;
}

type WriteBoundary = { write: unknown };
type ExitBoundary = { exit: unknown };

/** Install the capture on both write streams and the exit sentinel. */
function installBoundary(): { out: string[]; err: string[]; restore: () => void; signals: () => { exit: number | null; exitCode: number } } {
  const out: string[] = [];
  const err: string[] = [];
  const originalOut = process.stdout.write;
  const originalErr = process.stderr.write;
  const originalExit = process.exit;
  const previousExitCode = process.exitCode;
  process.exitCode = 0;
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
    // Restore the code the host carried before the call. A fresh process has
    // `undefined` here, and bun keeps the previous value when assigned
    // `undefined` — so a non-zero code the call left behind would otherwise
    // leak onto the suite process and turn a green run into exit 1.
    process.exitCode = previousExitCode ?? 0;
  };
  return {
    out,
    err,
    restore,
    signals: () => ({
      exit: state.exit,
      exitCode: process.exitCode === undefined ? 0 : Number(process.exitCode),
    }),
  };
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
  let signals: { exit: number | null; exitCode: number } = { exit: null, exitCode: 0 };
  try {
    returned = await fn();
  } catch (error) {
    if (error !== EXIT_SENTINEL) throw error;
  } finally {
    signals = boundary.signals();
    boundary.restore();
    if (previousCwd !== undefined) process.chdir(previousCwd);
  }
  const code = signals.exit !== null ? signals.exit : typeof returned === "number" ? returned : signals.exitCode;
  return { code, stdout: boundary.out.join(""), stderr: boundary.err.join(""), ...signals };
}

/** The synchronous form of `captureSeam` — no await between swap and restore. */
export function captureSeamSync(fn: () => unknown, options: { cwd?: string } = {}): SeamResult {
  const boundary = installBoundary();
  const previousCwd = options.cwd === undefined ? undefined : process.cwd();
  if (options.cwd !== undefined) process.chdir(options.cwd);
  let returned: unknown;
  let signals: { exit: number | null; exitCode: number } = { exit: null, exitCode: 0 };
  try {
    returned = fn();
  } catch (error) {
    if (error !== EXIT_SENTINEL) throw error;
  } finally {
    signals = boundary.signals();
    boundary.restore();
    if (previousCwd !== undefined) process.chdir(previousCwd);
  }
  const code = signals.exit !== null ? signals.exit : typeof returned === "number" ? returned : signals.exitCode;
  return { code, stdout: boundary.out.join(""), stderr: boundary.err.join(""), ...signals };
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

/** The callback form of the seam: a module whose `main` takes `(text) => void`
 *  sinks instead of `process.stdout.write` (git-identity). The two sinks push
 *  into the same buffers, and `out()`/`err()` join them after the call. */
export interface Collectors {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  out: () => string;
  err: () => string;
}

/** One pair of callback sinks: `stdout`/`stderr` push text, `out()`/`err()` join it. */
export function collect(): Collectors {
  const out: string[] = [];
  const err: string[] = [];
  return {
    stdout: (text: string) => { out.push(text); },
    stderr: (text: string) => { err.push(text); },
    out: () => out.join(""),
    err: () => err.join(""),
  };
}
