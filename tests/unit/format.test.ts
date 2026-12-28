import { describe, expect, it } from "vitest";
import { nextStatuses, parseMoney, phone, slugify } from "@/domain/format";

describe("parseMoney", () => {
  it.each([
    ["12,50", 1250],
    ["R$ 1.234,56", 123456],
    ["12.5", 1250],
    ["1.234", 123400],
    ["0", 0],
    ["0,5", 50],
    ["12,5", 1250],
    ["  12,50 ", 1250],
  ])("parses %j as %i cents", (text, cents) => {
    expect(parseMoney(text)).toBe(cents);
  });

  it.each(["garbage", "", "R$", "-5", "-12,50", "12,505", "1,2,3", "1.2345", "abc12"])("rejects %j", (text) => {
    expect(parseMoney(text)).toBeNull();
  });
});

describe("phone", () => {
  it("formats 11 digits with a mobile prefix", () => {
    expect(phone("11987654321")).toBe("(11) 98765-4321");
  });

  it("formats 10 digits with a landline prefix", () => {
    expect(phone("1187654321")).toBe("(11) 8765-4321");
  });

  it("leaves unexpected lengths untouched", () => {
    expect(phone("987654321")).toBe("987654321");
  });
});

describe("slugify", () => {
  it("removes accents and symbols", () => {
    expect(slugify("Açaí & Cia Ção")).toBe("acai-cia-cao");
  });

  it("trims leading and trailing separators", () => {
    expect(slugify("  --Pizzaria!!  ")).toBe("pizzaria");
  });

  it("cuts long names to 40 characters without a trailing hyphen", () => {
    const slug = slugify("Hamburgueria do Seu Zé da Esquina Mais Famosa da Cidade Toda");
    expect(slug.length).toBeLessThanOrEqual(40);
    expect(slug).not.toMatch(/-$/);
    expect(slug.startsWith("hamburgueria-do-seu-ze")).toBe(true);
  });
});

describe("nextStatuses", () => {
  it("follows the delivery path through em_entrega", () => {
    expect(nextStatuses("novo", "entrega")).toEqual(["preparando", "cancelado"]);
    expect(nextStatuses("preparando", "entrega")).toEqual(["pronto", "cancelado"]);
    expect(nextStatuses("pronto", "entrega")).toEqual(["em_entrega", "cancelado"]);
    expect(nextStatuses("em_entrega", "entrega")).toEqual(["concluido", "cancelado"]);
  });

  it("skips em_entrega for pickup and dine-in", () => {
    expect(nextStatuses("pronto", "retirada")).toEqual(["concluido", "cancelado"]);
    expect(nextStatuses("pronto", "mesa")).toEqual(["concluido", "cancelado"]);
  });

  it("returns nothing for final statuses", () => {
    expect(nextStatuses("concluido", "entrega")).toEqual([]);
    expect(nextStatuses("cancelado", "mesa")).toEqual([]);
  });
});
