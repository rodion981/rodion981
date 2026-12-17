import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
process.chdir(import.meta.dirname);
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log(
    "No GITHUB_TOKEN. Keeping cached data or using marked sample cards.",
  );
  process.exit(0);
}
const { username } = JSON.parse(readFileSync("config.json"));
async function query(query, variables) {
  const r = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!r.ok) throw Error("GitHub HTTP " + r.status);
  const { data, errors } = await r.json();
  if (errors || !data) throw Error(JSON.stringify(errors));
  return data;
}
const { user } = await query(
  `query($login:String!){user(login:$login){followers{totalCount} contributionsCollection{totalCommitContributions totalPullRequestContributions totalIssueContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`,
  { login: username },
);
const c = user.contributionsCollection;
const result = {
  username,
  followers: user.followers.totalCount,
  commits: c.totalCommitContributions,
  prs: c.totalPullRequestContributions,
  issues: c.totalIssueContributions,
  days: c.contributionCalendar.weeks.flatMap((w) =>
    w.contributionDays.map((d) => [d.date, d.contributionCount]),
  ),
  stars: 0,
  repos: 0,
  languages: {},
};
function add(l) {
  for (const { node, size } of l.edges)
    result.languages[node.name] = (result.languages[node.name] || 0) + size;
}
let after = null;
do {
  const {
    user: { repositories: p },
  } = await query(
    `query($login:String!,$after:String){user(login:$login){repositories(first:50,after:$after,privacy:PUBLIC,ownerAffiliations:[OWNER],isFork:false){nodes{id stargazerCount languages(first:50){edges{size node{name}} pageInfo{hasNextPage endCursor}}} pageInfo{hasNextPage endCursor}}}}`,
    { login: username, after },
  );
  for (const repo of p.nodes) {
    result.stars += repo.stargazerCount;
    result.repos++;
    let l = repo.languages;
    add(l);
    while (l.pageInfo.hasNextPage) {
      l = (
        await query(
          `query($id:ID!,$cursor:String!){node(id:$id){... on Repository{languages(first:100,after:$cursor){edges{size node{name}} pageInfo{hasNextPage endCursor}}}}}`,
          { id: repo.id, cursor: l.pageInfo.endCursor },
        )
      ).node.languages;
      add(l);
    }
  }
  after = p.pageInfo.hasNextPage ? p.pageInfo.endCursor : null;
} while (after);
mkdirSync("data", { recursive: true });
writeFileSync("data/github.json", JSON.stringify(result, null, 2));
