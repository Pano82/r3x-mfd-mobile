// Automatische Tests für das Consult-Protokoll (laufen bei jedem Build auf GitHub mit: npm run check).
// Grundlage: Nissan Consult I, gleiche Umrechnung wie R3x OS backend/consult.py.
import { describe, expect, it } from "vitest";
import { REGS, TPS_CLOSED_V, TPS_WOT_V, decode, probe, run, tpsPct, type Frame } from "./consult";

const SIM = "00:11:22:33:44:55";   // simulierter Consult-Adapter aus bt.ts (Browser/Node)

describe("Consult: Umrechnung der Register", () => {
  it("liest Drehzahl, Wasser, Geschwindigkeit, Batterie und Drosselklappe richtig", () => {
    // RPM 0x01F4 = 500 × 12,5 = 6250 /min · Wasser 136 − 50 = 86 °C · Speed 60 × 2 = 120 km/h
    // Batterie 175 × 0,08 = 14,0 V · Drosselklappe 50 × 0,02 = 1,00 V
    const f = decode(Uint8Array.of(0x01, 0xf4, 136, 60, 175, 50), null);
    expect(f.rpm).toBe(6250);
    expect(f.water).toBe(86);
    expect(f.speed).toBe(120);
    expect(f.volt).toBe(14);
    expect(f.tps_v).toBe(1);
  });

  it("Grenzwerte: alles 0 und alles 255", () => {
    const lo = decode(Uint8Array.of(0, 0, 0, 0, 0, 0), null);
    expect(lo).toMatchObject({ rpm: 0, water: -50, speed: 0, volt: 0, tps: 0, tps_v: 0 });
    const hi = decode(Uint8Array.of(255, 255, 255, 255, 255, 255), null);
    expect(hi.rpm).toBe(65535 * 12.5);
    expect(hi.water).toBe(205);
    expect(hi.speed).toBe(510);
    expect(hi.volt).toBe(20.4);
    expect(hi.tps).toBe(100);
  });

  it("fragt genau die sechs Register in der richtigen Reihenfolge ab", () => {
    expect(REGS).toEqual([0x00, 0x01, 0x08, 0x0b, 0x0c, 0x0d]);
  });
});

describe("Drosselklappe in Prozent", () => {
  it("Werkswerte: geschlossen 0 %, Vollgas 100 %, dazwischen linear", () => {
    expect(tpsPct(TPS_CLOSED_V, null)).toBe(0);
    expect(tpsPct(TPS_WOT_V, null)).toBe(100);
    expect(tpsPct((TPS_CLOSED_V + TPS_WOT_V) / 2, null)).toBeCloseTo(50, 5);
  });
  it("bleibt zwischen 0 und 100 %", () => {
    expect(tpsPct(0, null)).toBe(0);
    expect(tpsPct(5, null)).toBe(100);
  });
  it("nutzt die eingelernten Werte", () => {
    expect(tpsPct(0.6, [0.6, 4.2])).toBe(0);
    expect(tpsPct(4.2, [0.6, 4.2])).toBe(100);
    expect(tpsPct(2.4, [0.6, 4.2])).toBeCloseTo(50, 5);
  });
});

describe("Verbindung mit dem (simulierten) Steuergerät", () => {
  it("erkennt ein antwortendes Consult-Steuergerät", async () => {
    expect(await probe(SIM)).toBe(true);
  });

  it("meldet Adapter ohne Steuergerät als nicht passend", async () => {
    expect(await probe("AA:BB:CC:00:11:22")).toBe(false);
  });

  it("liefert nach dem Verbindungsaufbau laufend plausible Werte und hört auf Stopp", async () => {
    const frames: Frame[] = [];
    const states: string[] = [];
    let stop = false;
    const done = run(SIM, () => stop, (f) => frames.push(f), () => null, (s) => states.push(s));
    await new Promise((r) => setTimeout(r, 1500));
    stop = true;
    await done;
    expect(frames.length).toBeGreaterThan(10);
    for (const f of frames) {
      expect(f.rpm).toBeGreaterThanOrEqual(800);
      expect(f.rpm).toBeLessThanOrEqual(6500);
      expect(f.water).toBe(86);
      expect(f.volt).toBeGreaterThan(13);
      expect(f.volt).toBeLessThan(14.5);
      expect(f.tps).toBeGreaterThanOrEqual(0);
      expect(f.tps).toBeLessThanOrEqual(100);
    }
    expect(states[0]).toBe("connecting");
    expect(states).toContain("live");
    expect(states).not.toContain("error");
  });
});
