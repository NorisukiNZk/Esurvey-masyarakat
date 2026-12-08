export type PasswordStrengthLevel = "EMPTY" | "WEAK" | "FAIR" | "GOOD" | "STRONG";

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  level: PasswordStrengthLevel;
  label: string;
  checks: {
    minLength: boolean;
    hasMixedCase: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
  };
  missingHints: string[];
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    hasMixedCase: /[a-z]/.test(password) && /[A-Z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };

  if (!password) {
    return {
      score: 0,
      level: "EMPTY",
      label: "Belum diisi",
      checks,
      missingHints: [],
    };
  }

  const passedCount = [
    checks.minLength,
    checks.hasMixedCase,
    checks.hasNumber,
    checks.hasSymbol,
  ].filter(Boolean).length;

  // Kata sandi kurang dari 8 karakter dibatasi maksimal skor 1 (Lemah)
  const score = (checks.minLength ? passedCount : Math.min(1, passedCount)) as 0 | 1 | 2 | 3 | 4;

  const missingHints: string[] = [];
  if (!checks.minLength) missingHints.push("minimal 8 karakter");
  if (!checks.hasMixedCase) missingHints.push("huruf besar dan kecil");
  if (!checks.hasNumber) missingHints.push("angka");
  if (!checks.hasSymbol) missingHints.push("simbol (seperti # atau !)");

  if (score <= 1) {
    return { score: 1, level: "WEAK", label: "Lemah", checks, missingHints };
  }
  if (score === 2) {
    return { score: 2, level: "FAIR", label: "Cukup", checks, missingHints };
  }
  if (score === 3) {
    return { score: 3, level: "GOOD", label: "Baik", checks, missingHints };
  }
  return { score: 4, level: "STRONG", label: "Kuat", checks, missingHints };
}
