import { lookupTxtEverywhere } from "./dns";

const LABEL = "_aegis-challenge";

export const challengeName = (domain: string) => `${LABEL}.${domain}`;
export const challengeValue = (token: string) => `aegis-verify=${token}`;

/** 128 random bits: nobody can guess the record that proves a site is yours. */
export const newToken = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

export type Ownership =
  | { state: "verified" }
  /** An Aegis record is there, with another value. */
  | { state: "wrong"; found: string }
  /** `wait` is how many minutes a resolver may keep remembering that the record wasn't there. */
  | { state: "missing"; wait: number | null };

export const checkOwnership = async (domain: string, token: string): Promise<Ownership> => {
  const { values, soa } = await lookupTxtEverywhere(challengeName(domain));
  const texts = values.map((v) => v.trim());
  if (texts.includes(challengeValue(token))) return { state: "verified" };
  const other = texts.find((v) => v.startsWith("aegis-verify"));
  if (other) return { state: "wrong", found: other };
  const seconds = Number(soa?.data.split(" ").pop());
  return { state: "missing", wait: seconds > 0 ? Math.ceil(Math.min(seconds, 10800) / 60) : null };
};
