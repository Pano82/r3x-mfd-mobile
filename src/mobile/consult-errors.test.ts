// Fehlerfälle: Steuergerät antwortet nicht, falsches Echo, Verbindung bricht ab.
// Statt des Simulators steckt hier ein steuerbarer Ersatz-Adapter.
import { beforeEach, describe, expect, it, vi } from "vitest";

type Mode = "silent" | "badEcho" | "dropAfterStart";
const fake = vi.hoisted(() => ({ mode: "silent" as Mode, onData: null as null | ((b: Uint8Array) => void), onLost: null as null | (() => void), connects: 0, ff: 0 }));

vi.mock("./bt", () => ({
  NATIVE: false,
  bt: {
    async devices() { return { devices: [] }; },
    async pair() { return { ok: true, msg: "" }; },
    async connect(_mac: string, onData: (b: Uint8Array) => void, onLost: () => void) { fake.onData = onData; fake.onLost = onLost; fake.connects++; fake.ff = 0; },
    async write(b: Uint8Array) {
      const send = (...x: number[]) => setTimeout(() => fake.onData?.(Uint8Array.from(x)), 2);
      for (const x of b) {
        if (fake.mode === "silent") continue;                       // Steuergerät stumm (Zündung aus)
        if (x === 0xff) { fake.ff++; continue; }
        if (x === 0xef && fake.ff >= 2) { send(0x10); continue; }
        if (x === 0x30) continue;
        if (fake.mode === "badEcho") { send(x); continue; }        // Echo nicht invertiert
        send(x ^ 0xff);
        if (x === 0xf0 && fake.mode === "dropAfterStart") setTimeout(() => fake.onLost?.(), 20);
      }
    },
    async disconnect() { fake.onData = null; },
    async keepAwake() { /* nichts */ },
  },
}));

const { probe, run } = await import("./consult");

describe("Consult: Fehlerfälle", () => {
  beforeEach(() => { fake.connects = 0; });

  it("Steuergerät antwortet nicht auf Init → kein Treffer", async () => {
    fake.mode = "silent";
    expect(await probe("X")).toBe(false);
  });

  it("falsches Register-Echo → kein Treffer", async () => {
    fake.mode = "badEcho";
    expect(await probe("X")).toBe(false);
  });

  it("Verbindungsabbruch → meldet Fehler und verbindet neu", async () => {
    fake.mode = "dropAfterStart";
    const states: string[] = [];
    let stop = false;
    const done = run("X", () => stop, () => undefined, () => null, (s) => states.push(s));
    await new Promise((r) => setTimeout(r, 2500));
    stop = true;
    await done;
    expect(states).toContain("error");
    expect(fake.connects).toBeGreaterThanOrEqual(2);
  }, 10000);
});
