import fs from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";
import subset from "subset-font";
import * as icons from "simple-icons";
import { DOMParser } from "@xmldom/xmldom";
process.chdir(import.meta.dirname);
const read = (p) => JSON.parse(fs.readFileSync(p));
const c = read("config.json"),
  font = fs.readFileSync("JetBrainsMono-Medium.ttf");
const arr = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const repeat = (n, f) => arr(n, f).join("");
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const sum = (a) => a.reduce((x, y) => x + y, 0);
const cache = fs.existsSync("data/github.json") && read("data/github.json");
const sample = !cache || cache.username !== c.username;
const d = sample
  ? {
      commits: 382,
      prs: 24,
      issues: 13,
      stars: 52,
      repos: 8,
      followers: 17,
      languages: {
        Python: 54,
        JavaScript: 23,
        TypeScript: 13,
        Shell: 7,
        CSS: 3,
      },
      days: arr(365, (i) => [
        new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10),
        i > 190 && i < 218 ? 4 : Math.floor(7 * Math.sin(i * 45 + i * i) ** 2),
      ]),
    }
  : cache;
const days = d.days.filter(
  ([date]) => date <= new Date().toISOString().slice(0, 10),
);
let run = 0,
  best = 0,
  end = -1;
days.forEach(([, n], i) => {
  run = n ? run + 1 : 0;
  if (run > best) {
    best = run;
    end = i;
  }
});
const range = (i, n) =>
  n
    ? days[i - n + 1][0].slice(5) + " / " + days[i][0].slice(5)
    : "No active days";
let langs = Object.entries(d.languages)
  .filter((x) => x[1] > 0)
  .sort((a, b) => b[1] - a[1]);
if (langs.length > 5)
  langs = [
    ...langs.slice(0, 4),
    ["Other", sum(langs.slice(4).map((x) => x[1]))],
  ];
const total = sum(langs.map((x) => x[1]));
const exact = langs.map((x) => (100 * x[1]) / total),
  pct = exact.map(Math.floor);
exact
  .map((x, i) => [i, x % 1])
  .sort((a, b) => b[1] - a[1])
  .slice(0, 100 - sum(pct))
  .forEach(([i]) => pct[i]++);
const cells = pct.flatMap((n, i) => Array(n).fill(i));
const photo = sharp(c.photo.file).rotate();
if (c.photo.crop) photo.extract(c.photo.crop);
const logo = c.photo.mode === "logo";
const pixels = await photo
  .resize(40, 40, { position: sharp.strategy.attention })
  .flatten({ background: logo ? "black" : "white" })
  .greyscale()
  .raw()
  .toBuffer();
const glyphs = [
  [14, 17, 17, 31, 17, 17, 17],
  [30, 17, 17, 30, 17, 17, 30],
  [15, 16, 16, 16, 16, 16, 15],
  [30, 17, 17, 17, 17, 17, 30],
  [31, 16, 16, 30, 16, 16, 31],
  [31, 16, 16, 30, 16, 16, 16],
  [15, 16, 16, 23, 17, 17, 15],
  [17, 17, 17, 31, 17, 17, 17],
  [31, 4, 4, 4, 4, 4, 31],
  [7, 2, 2, 2, 2, 18, 12],
  [17, 18, 20, 24, 20, 18, 17],
  [16, 16, 16, 16, 16, 16, 31],
  [17, 27, 21, 21, 17, 17, 17],
  [17, 25, 25, 21, 19, 19, 17],
  [14, 17, 17, 17, 17, 17, 14],
  [30, 17, 17, 30, 16, 16, 16],
  [14, 17, 17, 17, 21, 18, 13],
  [30, 17, 17, 30, 20, 18, 17],
  [15, 16, 16, 14, 1, 1, 30],
  [31, 4, 4, 4, 4, 4, 4],
  [17, 17, 17, 17, 17, 17, 14],
  [17, 17, 17, 17, 17, 10, 4],
  [17, 17, 17, 21, 21, 21, 10],
  [17, 17, 10, 4, 10, 17, 17],
  [17, 17, 10, 4, 4, 4, 4],
  [31, 1, 2, 4, 8, 16, 31],
];
const rows = [];
fs.mkdirSync("cards", { recursive: true });
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const logos = new Map(Object.values(icons).map((i) => [norm(i.title), i.path]));
const paths = {
  LinkedIn: "M4 9V21M4 4v1M10 21V9M10 14C10 7 20 7 20 14V21",
  Email: "M2 5H22V19H2ZM2 6L12 14L22 6",
  default: "M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z",
};
for (const theme of ["light", "dark"]) {
  const [bg, border, ink, muted, ...q] = c[theme],
    accent = theme === "dark" ? q[4] : q[3];
  const rect = (x, y, w, h, color, r = 3) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
  const txt = (x, y, s, z = 24, color = ink, a = "start") =>
    `<text x="${x}" y="${y}" font-size="${z}" fill="${color}" text-anchor="${a}">${esc(s)}</text>`;
  const fit = (s, max, z) => Math.min(z, max / (0.61 * String(s).length));
  const anim = (s, ms = 0, k = "pop") =>
    `<g style="animation-name:${k};animation-delay:${Math.round(ms)}ms">${s}</g>`;
  const dot = (x, y, w, color, t, k) =>
    anim(rect(x, y, w, w, color, Math.min(3, w / 4)), t, k);
  const icon = (name, x, y, w) =>
    `<path transform="translate(${x} ${y}) scale(${w / 24})" ${logos.has(norm(name)) ? 'fill="' + accent + '"' : 'fill="none" stroke="' + accent + '" stroke-width="2.2"'} d="${logos.get(norm(name)) || paths[name] || paths.default}"/>`;
  const heading = (s) =>
    repeat(4, (i) =>
      dot(
        34 + (i % 2) * 12,
        32 + Math.floor(i / 2) * 12,
        10,
        q[4 - (i % 3)],
        i * 80,
      ),
    ) + txt(72, 54, s, 29);
  const label = sample ? txt(598, 52, "Sample data", 18, muted, "end") : "";
  async function card(id, w, h, alt, body, url) {
    const chars = [...body.matchAll(/<text [^>]*>(.*?)<\/text>/g)]
      .map((m) =>
        m[1]
          .replaceAll("&gt;", ">")
          .replaceAll("&lt;", "<")
          .replaceAll("&amp;", "&")
          .replaceAll("&quot;", '"'),
      )
      .join("");
    const b64 = (
      await subset(font, [...new Set(chars)].join(""), {
        targetFormat: "woff2",
      })
    ).toString("base64");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><title>${esc(alt)}</title>
<style>@font-face{font-family:JB;src:url(data:font/woff2;base64,${b64}) format('woff2')}text{font-family:JB,monospace}
@media(prefers-reduced-motion:no-preference){g{transform-box:fill-box;transform-origin:center;animation-duration:12s;animation-iteration-count:infinite;animation-fill-mode:backwards}}
@keyframes pop{0%,100%{opacity:0;transform:scale(.15)}3%,93%{opacity:1;transform:scale(1)}}
@keyframes flip{0%,100%{opacity:0;transform:rotateY(90deg)}5%,93%{opacity:1;transform:none}}
@keyframes drop{0%,100%{opacity:0;transform:translateY(-32px)}4%,93%{opacity:1;transform:none}}
@keyframes draw{0%,100%{transform:scaleY(0)}11%,93%{transform:scaleY(1)}}
@keyframes glow{0%,100%{opacity:0}4%,93%{opacity:1;filter:brightness(1)}12%{filter:brightness(1.8)}20%{filter:brightness(1)}}
@media(prefers-reduced-motion:reduce){g{animation:none!important}}</style>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="26" fill="${bg}" stroke="${border}" stroke-width="2"/>${body}</svg>`;
    new DOMParser({
      onError: (level, msg) => {
        throw Error(msg);
      },
    }).parseFromString(svg, "image/svg+xml");
    fs.writeFileSync("cards/" + id + "-" + theme + ".svg", svg);
    if (theme === "light")
      rows.push({
        id,
        alt,
        url,
        width: w === 1280 ? 100 : w === 630 ? 49 : 23,
      });
  }
  const shades =
    theme === "light"
      ? [
          "#F7C6BF",
          "#F5A19A",
          "#F08A80",
          "#EF5352",
          "#E1141A",
          "#BC0F14",
          "#9A0B10",
        ]
      : [
          "#5A0D12",
          "#7D1015",
          "#9A1218",
          "#BE1219",
          "#E1141A",
          "#F63D42",
          "#FF7779",
        ];
  const face = repeat(1600, (i) => {
    const v = logo
        ? Math.min(255, Math.max(0, (pixels[i] - 22) * 2.45))
        : 255 - pixels[i],
      x = i % 40,
      y = i;
    return dot(
      32 + x * 9,
      31 + Math.floor(y / 40) * 9,
      7.6,
      v < 13 ? q[0] : shades[Math.min(6, Math.floor(v / 37))],
      x * 14 + Math.floor(i / 40) * 11,
    );
  });
  const name = c.name.toUpperCase(),
    cols = name.length * 6 - 1,
    pitch = Math.min(23, 800 / cols);
  const letters = repeat(cols * 7, (i) => {
    const x = i % cols,
      y = Math.floor(i / cols),
      on =
        x % 6 < 5 &&
        glyphs[name.charCodeAt(Math.floor(x / 6)) - 65]?.[y] & (16 >> (x % 6));
    const X = 438 + x * pitch,
      Y = 55 + y * pitch;
    return (
      rect(
        X,
        Y,
        pitch - 3,
        pitch - 3,
        q[(Math.sin(i * 123.45) * 1000) % 1 > 0.65 ? 1 : 0],
      ) +
      (on
        ? dot(
            X,
            Y,
            pitch - 3,
            q[3 + (x % 6 === 0 ? 1 : 0)],
            320 + x * 28 + y * 9,
            "glow",
          )
        : "")
    );
  });
  await card(
    "header",
    1280,
    420,
    name + " | " + c.role + " | " + c.location,
    face +
      letters +
      anim(
        txt(438, 285, c.role, fit(c.role, 798, 30)) +
          txt(438, 343, c.location, 25, muted),
        650,
      ),
  );
  await card(
    "about",
    1280,
    345,
    "About: " + c.about.map((a) => a[0]).join(" / "),
    heading("git log --graph") +
      '<g style="animation-name:draw;transform-origin:top">' +
      rect(47, 110, 4, 180, q[2]) +
      "</g>" +
      c.about
        .map(([s, date], i) => {
          const y = 118 + i * 59,
            hash = createHash("sha1").update(s).digest("hex").slice(0, 7);
          return anim(
            rect(39, y - 18, 20, 20, accent) +
              txt(83, y, hash, 23, accent) +
              (i ? "" : txt(210, y, "(HEAD -> main)", 21, accent)) +
              txt(i ? 210 : 408, y, s, fit(s, i ? 806 : 613, 24)) +
              txt(1240, y, date, 22, muted, "end"),
            i * 380,
          );
        })
        .join(""),
  );
  await card(
    "stack",
    1280,
    94 + 145 * Math.ceil(c.stack.length / 8),
    c.stack.join(", "),
    heading("Stack") +
      c.stack
        .map((s, i) => {
          const x = 33 + (i % 8) * 153,
            y = 81 + Math.floor(i / 8) * 145;
          return anim(
            rect(x, y, 137, 137, q[0], 13) +
              icon(s, x + 43, y + 22, 51) +
              txt(x + 68.5, y + 111, s, fit(s, 126, 20), ink, "middle"),
            i * 76,
            "flip",
          );
        })
        .join(""),
  );
  const values = [d.commits, d.prs, d.issues, d.stars, d.repos],
    keys = ["Commits", "PRs", "Issues", "Stars", "Repos"];
  await card(
    "stats",
    630,
    403,
    (sample ? "Sample data. " : "") +
      keys.map((s, i) => s + " " + values[i]).join(", "),
    heading("GitHub") +
      label +
      values
        .map((v, i) => {
          const x = 79 + i * 118,
            n = v
              ? Math.ceil((9 * Math.log1p(v)) / Math.log1p(Math.max(...values)))
              : 0;
          return (
            repeat(n, (j) =>
              repeat(4, (k) =>
                dot(
                  x - 39 + 20 * k,
                  285 - j * 20,
                  17,
                  q[1 + Math.floor((j * 4) / 9)],
                  i * 110 + j * 77 + k * 22,
                  "drop",
                ),
              ),
            ) +
            anim(
              txt(x, 291 - n * 20, v, fit(v, 108, 28), ink, "middle"),
              n * 77 + i * 110,
            ) +
            txt(x, 337, keys[i], 21, muted, "middle")
          );
        })
        .join("") +
      txt(32, 379, "Year: commits, PRs, issues", 17, muted) +
      txt(600, 379, d.followers + " followers", 17, muted, "end"),
  );
  const colors = [q[3], q[2], q[4], q[1], muted];
  await card(
    "languages",
    630,
    403,
    (sample ? "Sample data. " : "") +
      "Languages by bytes: " +
      langs.map(([s], i) => s + " " + pct[i] + "%").join(", "),
    heading("Languages") +
      label +
      repeat(100, (i) =>
        dot(
          34 + (i % 10) * 27,
          97 + Math.floor(i / 10) * 27,
          23,
          colors[cells[i]] || q[0],
          i * 13,
        ),
      ) +
      (langs.length
        ? langs
            .map(([s], i) =>
              anim(
                rect(332, 115 + i * 53, 18, 18, colors[i]) +
                  txt(362, 132 + i * 53, s, fit(s, 168, 21)) +
                  txt(597, 132 + i * 53, pct[i] + "%", 21, muted, "end"),
                i * 165,
              ),
            )
            .join("")
        : txt(330, 220, "No languages", 22)),
  );
  const offset = new Date(days[0][0]).getUTCDay(),
    peak = Math.max(1, ...days.map((a) => a[1]));
  const stats = [
    [
      "Contributions",
      sum(days.map((a) => a[1])),
      days[0][0] + " / " + days.at(-1)[0],
    ],
    ["Current", run, range(days.length - 1, run)],
    ["Longest", best, range(end, best)],
  ];
  await card(
    "streak",
    1280,
    324,
    (sample ? "Sample data. " : "") + stats.map((a) => a.join(" ")).join(", "),
    heading("Contribution calendar") +
      (sample ? txt(815, 53, "Sample data", 19, muted, "end") : "") +
      days
        .map(([date, n], i) => {
          const col = Math.floor((offset + i) / 7),
            x = 35 + col * 14.6,
            y = 123 + ((offset + i) % 7) * 15;
          const month = new Date(date).toLocaleString("en-US", {
            month: "short",
            timeZone: "UTC",
          });
          return (
            (date.endsWith("-01") && col < 52
              ? txt(x, 104, month, 16, muted)
              : "") +
            dot(
              x,
              y,
              12.5,
              q[n ? Math.ceil(4 * Math.sqrt(n / peak)) : 0],
              i * 2,
            ) +
            (i > end - best && i <= end
              ? dot(
                  x,
                  y,
                  12.5,
                  theme === "dark" ? "#FFB6AC" : "#640309",
                  900 + ((i - end + best) * 1150) / best,
                  "glow",
                )
              : "")
          );
        })
        .join("") +
      txt(35, 276, "Less", 18, muted) +
      repeat(5, (i) => rect(97 + i * 21, 261, 16, 16, q[i])) +
      txt(211, 276, "More", 18, muted) +
      txt(814, 276, "Longest streak highlighted", 18, muted, "end") +
      rect(859, 35, 2, 254, border) +
      stats
        .map(([k, n, r], i) =>
          anim(
            txt(897, 63 + i * 90, k, 23) +
              txt(1239, 63 + i * 90, n, 29, accent, "end") +
              txt(897, 95 + i * 90, r, 19, muted),
            150 * i,
          ),
        )
        .join(""),
  );
  await card(
    "projects",
    1280,
    88,
    "Selected projects",
    heading("Selected projects"),
  );
  for (const [i, p] of c.projects.entries()) {
    const lines = [""];
    for (const word of p.description.split(" ")) {
      if ((lines.at(-1) + word).length > 41) lines.push("");
      lines[lines.length - 1] += word + " ";
    }
    let x = 35;
    const tags = p.tags
      .map((s) => {
        const w = s.length * 11 + 24;
        x += w + 12;
        return (
          rect(x - w - 12, 183, w, 36, q[0], 6) + txt(x - w, 207, s, 18, muted)
        );
      })
      .join("");
    await card(
      "project" + i,
      630,
      250,
      p.name + " — " + p.description,
      repeat(9, (j) =>
        dot(
          35 + (j % 3) * 12,
          34 + Math.floor(j / 3) * 12,
          10,
          q[1 + ((i + j * 3) % 4)],
          j * 90,
        ),
      ) +
        anim(
          txt(86, 61, p.name, fit(p.name, 510, 29)) +
            lines.map((s, j) => txt(35, 109 + j * 31, s, 22, muted)).join(""),
          230,
        ) +
        anim(
          tags +
            rect(
              590 - p.language.length * 12 - 20,
              194,
              14,
              14,
              p.language === "Python" ? "#3776AB" : "#D7AE22",
              7,
            ) +
            txt(590, 209, p.language, 20, ink, "end"),
          460,
        ),
      p.url,
    );
  }
  for (const [s, url] of Object.entries(c.links))
    await card(
      "link-" + norm(s),
      294,
      92,
      s,
      anim(icon(s, 36, 27, 38), 50, "flip") + anim(txt(96, 55, s, 26), 200),
      url,
    );
  await card(
    "footer",
    1280,
    110,
    "git push origin main — Everything up-to-date",
    txt(35, 64, "git push origin main", 23) +
      repeat(29, (i) =>
        dot(355 + i * 19, 47, 15, q[i % 5 === 0 ? 4 : 3], i * 48),
      ) +
      anim(txt(1244, 64, "Everything up-to-date", 23, muted, "end"), 1510),
  );
}
const groups = [];
for (const r of rows) {
  if (
    r.width === 100 ||
    !groups.length ||
    groups.at(-1)[0].width !== r.width ||
    groups.at(-1).length === Math.floor(100 / r.width)
  )
    groups.push([]);
  groups.at(-1).push(r);
}
const html =
  groups
    .map(
      (group) =>
        '<p align="center">' +
        group
          .map(({ id, width, url, alt }) => {
            const src = "./profile/cards/" + id;
            const picture = `<picture><source media="(prefers-color-scheme: dark)" srcset="${src}-dark.svg"><img src="${src}-light.svg" width="${width}%" alt="${esc(alt)}"></picture>`;
            return url ? `<a href="${esc(url)}">${picture}</a>` : picture;
          })
          .join(" ") +
        "</p>",
    )
    .join("\n\n") + "\n";
fs.writeFileSync("../README.md", html);
console.log(rows.length * 2 + " valid SVGs");
