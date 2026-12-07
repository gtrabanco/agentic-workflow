// The refused forms — P19, P20 and P21's "before" halves. The suite compiles
// this file expecting exactly one TS1484 and three TS1294, so each rule below is
// proven by a failing compile instead of by the reference's word (PE-002, PE-003).
import { helper, Helper } from "./anti-patterns-dependency";

// P20 before — an `enum` is not erasable, so a type-stripping runtime cannot run it.
enum Level {
  Low,
  High,
}

// P20 before, second form — a value `namespace` is not erasable either.
namespace Scope {
  export const value = 1;
}

// P21 before — a constructor parameter property is not erasable.
class Box {
  constructor(private readonly inner: string) {}
  read(): string {
    return this.inner;
  }
}

declare const box: Box;
declare const level: Level;
export const used: [number, Box, Helper, number] = [helper, box, box as unknown as Helper, level + Scope.value];
