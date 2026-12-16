if (
  process.env.HUSKY === "0" ||
  process.env.CI === "true" ||
  process.env.NODE_ENV === "production"
) {
  process.exit(0);
}

let huskyPath;
try {
  huskyPath = import.meta.resolve("husky");
} catch (error) {
  // Production-only installs can omit Husky without setting NODE_ENV.
  if (error.code === "ERR_MODULE_NOT_FOUND") process.exit(0);
  throw error;
}

const { default: installHooks } = await import(huskyPath);
const message = installHooks();
if (message) console.log(message);
