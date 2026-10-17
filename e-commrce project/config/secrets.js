// Login token এর secret গুলো — কোনো default/fallback নেই।
// আগে secret না থাকলে "ACCESS_SECRET" ব্যবহার হতো, যেটা জানলে যে কেউ যেকোনো user এর ভুয়া token বানাতে পারত।

const WEAK = ["ACCESS_SECRET", "REFRESH_SECRET", "SECRET_KEY", "secret", "jwt_secret"];

const read = (name) => {
  const v = process.env[name];
  if (!v || v.length < 32 || WEAK.includes(v)) {
    throw new Error(
      `${name} .env এ নেই বা দুর্বল (কমপক্ষে ৩২ অক্ষরের random value দিন)। ` +
        `বানাতে: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
    );
  }
  return v;
};

export const accessSecret = () => read("ACCESS_TOKEN_SECRET");
export const refreshSecret = () => read("REFRESH_TOKEN_SECRET");
export const adminSecret = () => read("JWT_SECRET");

// server চালু হওয়ার সময় একবার check — কিছু না থাকলে server চালুই হবে না
export function assertSecrets() {
  const missing = [];
  for (const fn of [accessSecret, refreshSecret, adminSecret]) {
    try {
      fn();
    } catch (e) {
      missing.push(e.message);
    }
  }
  if (missing.length) {
    console.error("\n❌ Security config error:\n- " + missing.join("\n- ") + "\n");
    process.exit(1);
  }
  if (process.env.ACCESS_TOKEN_SECRET === process.env.JWT_SECRET) {
    console.error("\n❌ ACCESS_TOKEN_SECRET আর JWT_SECRET একই হতে পারবে না।\n");
    process.exit(1);
  }
}
