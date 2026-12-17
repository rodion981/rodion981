import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
process.chdir(import.meta.dirname);
const readme = readFileSync("../README.md", "utf8");
const preview =
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>GitHub profile · Preview</title><style>body{margin:0;background:#888;font:14px system-ui}section{padding:24px 12px;background:white}section+section{background:#0d1117;color:white}main{max-width:896px;margin:auto}p{margin:0 0 12px;display:flex;justify-content:space-between}picture,a,img{display:block}a picture,img{width:100%}nav{padding-bottom:16px}a{color:inherit}</style>' +
  ["light", "dark"]
    .map(
      (theme) =>
        '<section id="' +
        theme +
        '"><main><nav>GitHub README &nbsp; <a style="display:inline" href="#light">Light</a> · <a style="display:inline" href="#dark">Dark</a></nav>' +
        readme
          .replace(
            /(<a href="[^"]+">)?<picture>.*?<img src="\.\/profile\/cards\/(.*?)-light.svg" width="(\d+)%" alt="(.*?)"><\/picture>(<\/a>)?/g,
            (_, a, id, w, alt, b) =>
              '<div style="width:' +
              w +
              '%">' +
              (a || "") +
              '<picture><source media="(prefers-reduced-motion: reduce)" srcset="data:image/svg+xml;base64,' +
              Buffer.from(
                readFileSync(
                  "cards/" + id + "-" + theme + ".svg",
                  "utf8",
                ).replaceAll("animation-name:", "unused:"),
              ).toString("base64") +
              '"><img alt="' +
              alt +
              '" src="data:image/svg+xml;base64,' +
              readFileSync("cards/" + id + "-" + theme + ".svg").toString(
                "base64",
              ) +
              '"></picture>' +
              (b || "") +
              "</div>",
          )
          .replaceAll(
            '<p align="center">',
            '<div style="display:flex;justify-content:space-between;margin-bottom:12px">',
          )
          .replaceAll("</p>", "</div>") +
        "</main></section>",
    )
    .join("") +
  "</html>";
writeFileSync("../preview.html", preview);
if (!process.argv.includes("--build"))
  createServer((req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(preview);
  }).listen(4173, "127.0.0.1", () => console.log("http://127.0.0.1:4173"));
