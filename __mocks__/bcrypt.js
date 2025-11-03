export const hash = async (password, saltRounds) => {
  return `hashed_${password}`;
};

export const compare = async (password, hashedPassword) => {
  return hashedPassword === `hashed_${password}`;
};

export default {
  hash,
  compare,
};

