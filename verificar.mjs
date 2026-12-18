import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "punofest-"));
const s = spawn(process.execPath, [path.resolve("server.mjs")], {
  cwd,
  env: { ...process.env, SMTP_HOST: "" },
});
let output = "";
s.stdout.on("data", (c) => (output += c));
const call = async (route, fields = {}) =>
  (
    await fetch("http://127.0.0.1:4174/" + route, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "prueba@example.org",
        pw: "prueba1234",
        ...fields,
      }),
    })
  ).json();
try {
  await new Promise((resolve, reject) => {
    s.stdout.once("data", resolve);
    s.once("exit", () => reject(Error("Cierra el servidor antes de probar")));
  });
  let { token } = await call("register");
  assert.ok(token);
  assert.ok((await call("forgot")).demo);
  await new Promise((r) => setTimeout(r, 120));
  const code = output.match(/Codigo: (\w+)/)[1],
    pw = "NuevaPrueba123";
  assert.ok((await call("reset", { pw, code: "xx" })).error);
  assert.equal((await call("reset", { pw, code })).step, "login");
  assert.ok((await call("reset", { pw, code })).error);
  assert.ok((await call("resume", { token })).error);
  assert.ok((await call("login")).error);
  assert.ok((await call("login", { pw })).token);
  console.log("Recuperación local verificada");
} finally {
  s.kill();
  s.on("close", () => fs.rmSync(cwd, { recursive: true, force: true }));
}
