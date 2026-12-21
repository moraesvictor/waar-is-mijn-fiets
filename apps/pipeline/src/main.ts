import { readConfig } from "./config.ts";
import { preferIpv4 } from "./http.ts";
import { run } from "./run.ts";
import { summary } from "./summary.ts";
import { usage } from "./usage.ts";

const command = process.argv[2];

if (command === "help" || command === "--help") {
  process.stdout.write(`${usage()}\n`);
} else if (command !== undefined) {
  process.stderr.write(`Unknown command: ${command}\n\n${usage()}\n`);
  process.exitCode = 1;
} else {
  preferIpv4();
  const started = performance.now();
  const result = await run(readConfig(), (line) => process.stdout.write(`${line}\n`));
  process.stdout.write(`\n${summary(result)}\nDone in ${((performance.now() - started) / 1000).toFixed(1)} s\n`);
}
