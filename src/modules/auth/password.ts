import bcrypt from "bcryptjs";

const COST = 12;

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, COST);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * A real hash used when the email is unknown, so login takes the same time
 * whether or not the account exists (prevents user enumeration by timing).
 */
export const DUMMY_HASH = bcrypt.hashSync("wardrobewell-timing-equaliser", COST);
