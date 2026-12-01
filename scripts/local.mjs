import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { localEnvironment, projectId, projectRoot, emulatorHost } from "./local-config.mjs";

const require = createRequire(import.meta.url);
const mode = process.argv[2];
let args;
if (mode === "emulator") {
  args = [require.resolve("firebase-tools/lib/bin/firebase.js"), "emulators:start", "--only", "dataconnect", "--project", projectId];
  console.log(`Emulator lokalny: ${emulatorHost}, projekt ${projectId}. Dane: .firebase/data-connect`);
} else if (mode === "app") {
  args = [require.resolve("next/dist/bin/next"), "dev", "--webpack", "--hostname", "127.0.0.1", "--port", "3001"];
  console.log(`PCMaker lokalnie: http://127.0.0.1:3001 (Data Connect: ${emulatorHost})`);
} else {
  throw new Error("Użyj npm run emulator albo npm run dev:local.");
}
const child = spawn(process.execPath, args, { cwd: projectRoot, env: localEnvironment(), stdio: "inherit", windowsHide: true });
child.on("error", (error) => { console.error(error.message); process.exitCode = 1; });
child.on("exit", (code) => { process.exitCode = code ?? 0; });
// On Windows the console delivers Ctrl+C to both processes. Allow Firebase time
// to close its local database instead of killing the process tree immediately.
process.on("SIGINT", () => { if (process.platform !== "win32") child.kill("SIGINT"); });
process.on("SIGTERM", () => child.kill("SIGTERM"));
