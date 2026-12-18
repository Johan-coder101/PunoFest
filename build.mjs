import fs from "node:fs";
import { build } from "esbuild";
const js = (
  await build({
    entryPoints: ["app.jsx"],
    bundle: true,
    jsxFactory: "h",
    jsxFragment: "React.Fragment",
    minify: true,
    write: false,
  })
).outputFiles[0].text;
fs.mkdirSync("www", { recursive: true });
fs.writeFileSync(
  "www/index.html",
  `<!doctype html><html lang="es"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>PunoFest</title><style>${fs.readFileSync("style.css", "utf8").replace("atlas.png", "data:image/png;base64," + fs.readFileSync("atlas.png", "base64"))}</style><div id="root"></div><script>${js.replaceAll("</script", "<\\/script")}</script></html>`,
);
