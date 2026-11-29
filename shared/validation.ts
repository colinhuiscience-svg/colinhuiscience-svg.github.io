export const SKY_LIMITS = {
  displayName: 120,
  profileBio: 1000,
  email: 320,
  password: 128,
  articleTitle: 240,
  articleAbstract: 3000,
  articleFocus: 160,
  articleTag: 60,
  articleTags: 8,
  conciergePreview: 1200,
  conciergePrompt: 4000,
} as const;

export type AuthField = "email" | "password" | "confirmPassword";

export function validateAuthFields(input: {
  email: string;
  password: string;
  confirmPassword?: string;
  mode?: "login" | "signup";
}) {
  const errors: Partial<Record<AuthField, string>> = {};
  const email = input.email.trim();

  if (!email || !email.includes("@") || email.length > SKY_LIMITS.email) {
    errors.email = "Enter a valid email address.";
  }
  if (!input.password.trim()) {
    errors.password = "Password cannot be blank or spaces only.";
  } else if (input.password.length < 8) {
    errors.password = "Use a password with at least 8 characters.";
  } else if (input.password.length > SKY_LIMITS.password) {
    errors.password = "Use a password of 128 characters or fewer.";
  }
  if (input.mode === "signup" && input.confirmPassword !== input.password) {
    errors.confirmPassword = "Passwords do not match.";
  }
  return errors;
}

export function isWhitespaceOnly(value: string) {
  return value.trim().length === 0;
}
