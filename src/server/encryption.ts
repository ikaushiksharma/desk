import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const algorithm = "aes-256-gcm";
const key = () => Buffer.from(process.env.DESK_KEY ?? "", "hex");

/** Encrypts to base64: 12-byte IV, 16-byte auth tag, then ciphertext. */
export function seal(text: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv(algorithm, key(), iv);
  const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

export function unseal(sealed: string) {
  const data = Buffer.from(sealed, "base64");
  const cipher = createDecipheriv(algorithm, key(), data.subarray(0, 12));
  cipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([
    cipher.update(data.subarray(28)),
    cipher.final(),
  ]).toString("utf8");
}
