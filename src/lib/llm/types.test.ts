import { describe, expect, it } from "vitest";
import { extractJSON } from "./types";

describe("extractJSON", () => {
  it("parses plain JSON", () => {
    expect(extractJSON('{"a":1}')).toEqual({ a: 1 });
  });

  it("strips ```json fences", () => {
    expect(extractJSON('```json\n{"a":2}\n```')).toEqual({ a: 2 });
  });

  it("recovers JSON embedded in prose", () => {
    expect(extractJSON('Here you go: {"a":3} hope that helps')).toEqual({ a: 3 });
  });

  it("handles arrays", () => {
    expect(extractJSON("[1,2,3]")).toEqual([1, 2, 3]);
  });

  it("ignores braces inside strings", () => {
    expect(extractJSON('{"a":"}{"}')).toEqual({ a: "}{" });
  });

  it("throws when there is no JSON", () => {
    expect(() => extractJSON("no json here")).toThrow();
  });
});
