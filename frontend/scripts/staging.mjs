// Staging lokal. TLS berhenti di proses Next, API tetap di loopback.
import { readFileSync } from "node:fs";
import { createServer } from "node:https";
import next from "next";

const hostname = "127.0.0.1";
const port = 3443;
const tls = {
  cert: readFileSync(process.env.TLS_CERT),
  key: readFileSync(process.env.TLS_KEY),
};
const app = next({ dev: false, hostname, port });
await app.prepare();
createServer(tls, app.getRequestHandler()).listen(port, hostname);
