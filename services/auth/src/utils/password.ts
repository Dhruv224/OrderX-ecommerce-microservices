import bcrypt from "bcrypt";

const BCRYPT_SALT_ROUNDS = 10;

export const hashPassword = async (plainPassword: string): Promise<string> => {
  return bcrypt.hash(plainPassword, BCRYPT_SALT_ROUNDS);
};

export const verifyPassword = async (
  plainPassword: string,
  storedPasswordHash: string
): Promise<boolean> => {
  return bcrypt.compare(plainPassword, storedPasswordHash);
};
