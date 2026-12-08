import { describe, expect, it } from "vitest";
import { evaluatePasswordStrength } from "../kekuatan-sandi";

describe("evaluatePasswordStrength", () => {
  it("mengembalikan EMPTY untuk input kosong", () => {
    const res = evaluatePasswordStrength("");
    expect(res.level).toBe("EMPTY");
    expect(res.score).toBe(0);
    expect(res.missingHints).toHaveLength(0);
  });

  it("membatasi kata sandi pendek (< 8 karakter) pada tingkat WEAK meski punya simbol & angka", () => {
    const res = evaluatePasswordStrength("Ab1#");
    expect(res.level).toBe("WEAK");
    expect(res.score).toBe(1);
    expect(res.checks.minLength).toBe(false);
    expect(res.missingHints).toContain("minimal 8 karakter");
  });

  it("mengenali kata sandi 8+ huruf kecil saja sebagai WEAK dengan saran lengkap", () => {
    const res = evaluatePasswordStrength("sandisaja");
    expect(res.level).toBe("WEAK");
    expect(res.score).toBe(1);
    expect(res.missingHints).toEqual([
      "huruf besar dan kecil",
      "angka",
      "simbol (seperti # atau !)",
    ]);
  });

  it("mengenali kombinasi 8+ karakter + huruf besar/kecil + angka sebagai GOOD", () => {
    const res = evaluatePasswordStrength("Operator2026");
    expect(res.level).toBe("GOOD");
    expect(res.score).toBe(3);
    expect(res.missingHints).toEqual(["simbol (seperti # atau !)"]);
  });

  it("mengenali kombinasi lengkap sebagai STRONG tanpa sisa saran", () => {
    const res = evaluatePasswordStrength("AdminPolri#2026");
    expect(res.level).toBe("STRONG");
    expect(res.score).toBe(4);
    expect(res.missingHints).toHaveLength(0);
  });
});
