#!/usr/bin/env node
/**
 * Vérifie que better-sqlite3 est compilé pour cette version de Node.
 * Lance un rebuild automatique si le module natif est absent.
 */
const { execSync } = require("child_process");

try {
  require("better-sqlite3");
  process.exit(0);
} catch (err) {
  console.warn("better-sqlite3: module natif manquant, compilation en cours…");
  try {
    execSync("npm rebuild better-sqlite3 --build-from-source", {
      stdio: "inherit",
      cwd: require("path").join(__dirname, ".."),
    });
    require("better-sqlite3");
    console.log("better-sqlite3: OK");
    process.exit(0);
  } catch (rebuildErr) {
    console.error(
      "\nÉchec de compilation de better-sqlite3.\n" +
        "Essayez: npm run rebuild:native\n" +
        "Ou utilisez Node 20 LTS: nvm install 20 && nvm use 20 && npm install\n"
    );
    process.exit(1);
  }
}
