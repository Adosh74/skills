#!/usr/bin/env bash
# Snapshot a GitHub PR for review, without touching the checkout's branches or working tree
# (the only git writes are fetches).
#
# Usage: [PREVIOUS_HEAD=<sha>] pr-snapshot.sh <repo-dir> <pr-number|url|branch> [review-dir]
#   PREVIOUS_HEAD: the head an earlier review covered, when that review wasn't made in this review dir.
#   A merged PR is diffed against its base at merge time.
#
# Review dir, when not given:
#   <project>/reviews/<repo>-PR<N>        if the repo's parent folder is not itself in a git repo (and isn't $HOME)
#   ${PR_REVIEW_HOME:-~/dev/reviews}/<owner>-<repo>/PR<N>   otherwise
#
# Writes:
#   <review-dir>/shas.env                       the latest snapshot's shas (sourceable)
#   <review-dir>/snapshot-<short-head>/         pr.json, meta.md, checks.txt, diff.patch (no lockfiles), diffstat.txt
#                                               and, on a re-review, fix.patch (or fix-range-diff.txt after a force-push)
# Prints KEY=value lines: REVIEW_DIR, SNAPSHOT_DIR, PR, HEAD_SHA, BASE_REF, MERGE_BASE, PREVIOUS_HEAD_SHA, CHECKOUT_BRANCH
set -euo pipefail

if [ $# -lt 2 ]; then
  echo "usage: $0 <repo-dir> <pr-number|url|branch> [review-dir]" >&2
  exit 2
fi

repo_dir=$(cd "$1" && git rev-parse --show-toplevel)
pr_arg=$2
cd "$repo_dir"

json_get() { # json_get <json> <dot.path>
  node -e '
    const j = JSON.parse(process.argv[1]);
    const v = process.argv[2].split(".").reduce((o, k) => (o == null ? o : o[k]), j);
    process.stdout.write(v == null ? "" : String(v));
  ' "$1" "$2"
}

fields=number,title,url,state,isDraft,author,baseRefName,baseRefOid,headRefName,headRefOid,mergeCommit,additions,deletions,changedFiles,body,commits,files,reviewDecision,reviews,comments
err_file=$(mktemp)
if ! pr_json=$(gh pr view "$pr_arg" --json "$fields" 2>"$err_file"); then
  echo "gh could not find PR '$pr_arg' in $repo_dir: $(cat "$err_file")" >&2
  echo "If you gave a branch, list its PRs with: gh pr list --head <branch> --state all" >&2
  rm -f "$err_file"
  exit 1
fi
rm -f "$err_file"

number=$(json_get "$pr_json" number)
base_ref=$(json_get "$pr_json" baseRefName)
gh_head=$(json_get "$pr_json" headRefOid)
name_with_owner=$(gh repo view --json nameWithOwner -q .nameWithOwner)

# The remote that points at the PR's repo (origin, or upstream in a fork setup)
remote=$(git remote -v | awk -v r="$name_with_owner" 'index($2, r) && $3 == "(fetch)" { print $1; exit }')
remote=${remote:-origin}

git fetch -q "$remote" "+refs/heads/$base_ref:refs/remotes/$remote/$base_ref"
git fetch -q "$remote" "refs/pull/$number/head"
head_sha=$(git rev-parse FETCH_HEAD)
if [ "$head_sha" != "$gh_head" ]; then
  echo "warning: fetched head $head_sha differs from GitHub's headRefOid $gh_head (a push in between?)" >&2
fi
# A merged PR's head is already in the base branch, so diff against the base as it was at merge time
base_point="$remote/$base_ref"
if git merge-base --is-ancestor "$head_sha" "$base_point"; then
  base_point=$(json_get "$pr_json" baseRefOid)
  merge_commit=$(json_get "$pr_json" mergeCommit.oid)
  if [ -n "$merge_commit" ] && git cat-file -e "$merge_commit^1" 2>/dev/null; then base_point="$merge_commit^1"; fi
  git cat-file -e "$base_point" 2>/dev/null || git fetch -q "$remote" "$base_point" || true
  echo "note: PR is already merged; diffing against the base at merge time ($(git rev-parse --short "$base_point"))" >&2
fi
merge_base=$(git merge-base "$base_point" "$head_sha")
short_head=$(git rev-parse --short "$head_sha")
checkout_branch=$(git branch --show-current || true)

# Where the review goes
repo_name=$(basename "$repo_dir")
parent=$(dirname "$repo_dir")
if [ -n "${3:-}" ]; then
  review_dir=$3
elif [ "$parent" != "$HOME" ] && ! git -C "$parent" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  review_dir="$parent/reviews/$repo_name-PR$number"
else
  review_dir="${PR_REVIEW_HOME:-$HOME/dev/reviews}/$(echo "$name_with_owner" | tr '/' '-')/PR$number"
fi
mkdir -p "$review_dir"
review_dir=$(cd "$review_dir" && pwd)

# The head reviewed last time: PREVIOUS_HEAD=<sha> (for a review made elsewhere), else the last snapshot here
previous_head=""
if [ -n "${PREVIOUS_HEAD:-}" ]; then
  git rev-parse --verify -q "$PREVIOUS_HEAD^{commit}" >/dev/null || git fetch -q "$remote" "$PREVIOUS_HEAD" || true
  previous_head=$(git rev-parse --verify -q "$PREVIOUS_HEAD^{commit}") || { echo "PREVIOUS_HEAD $PREVIOUS_HEAD not found" >&2; exit 1; }
elif [ -f "$review_dir/shas.env" ]; then
  previous_head=$(sed -n 's/^HEAD_SHA=//p' "$review_dir/shas.env")
  [ "$previous_head" = "$head_sha" ] && previous_head=$(sed -n 's/^PREVIOUS_HEAD_SHA=//p' "$review_dir/shas.env")
fi

snap="$review_dir/snapshot-$short_head"
mkdir -p "$snap"
printf '%s\n' "$pr_json" > "$snap/pr.json"
gh pr checks "$number" > "$snap/checks.txt" 2>&1 || true

lockfiles=(package-lock.json yarn.lock pnpm-lock.yaml bun.lock bun.lockb Cargo.lock go.sum poetry.lock uv.lock
  Gemfile.lock composer.lock Podfile.lock pubspec.lock)
excludes=()
for f in "${lockfiles[@]}"; do excludes+=(":(exclude,glob)**/$f"); done
git diff "$merge_base" "$head_sha" -- . "${excludes[@]}" > "$snap/diff.patch"
git diff --stat=200 "$merge_base" "$head_sha" > "$snap/diffstat.txt"

if [ -n "$previous_head" ]; then
  if git merge-base --is-ancestor "$previous_head" "$head_sha" 2>/dev/null; then
    git diff "$previous_head" "$head_sha" -- . "${excludes[@]}" > "$snap/fix.patch"
  else
    git range-diff "$merge_base" "$previous_head" "$head_sha" > "$snap/fix-range-diff.txt" 2>&1 || true
  fi
fi

node -e '
  const fs = require("fs");
  const [file, checksFile, out] = process.argv.slice(1);
  const p = JSON.parse(fs.readFileSync(file, "utf8"));
  const clip = (s, n) => { s = (s || "").trim(); return s.length > n ? s.slice(0, n) + " …" : s; };
  const L = [];
  L.push(`# ${p.title}`, "");
  L.push(`- ${p.url}`);
  L.push(`- author: ${p.author?.login ?? "?"}; state: ${p.state}${p.isDraft ? " (draft)" : ""}; review decision: ${p.reviewDecision || "none"}`);
  L.push(`- ${p.headRefName} → ${p.baseRefName}; head ${p.headRefOid}`);
  L.push(`- +${p.additions} −${p.deletions} in ${p.changedFiles} files`, "");
  L.push("## Description", "", (p.body || "(empty)").trim(), "");
  L.push("## Commits", "");
  for (const c of p.commits || []) L.push(`- ${c.oid.slice(0, 8)} ${c.messageHeadline}`);
  L.push("", "## Files", "");
  for (const f of p.files || []) L.push(`- +${f.additions} −${f.deletions} ${f.path}`);
  L.push("", "## CI checks", "", "```", fs.readFileSync(checksFile, "utf8").trim() || "(none)", "```", "");
  L.push("## Earlier reviews", "");
  const reviews = (p.reviews || []).filter((r) => (r.body || "").trim() || r.state !== "COMMENTED");
  if (!reviews.length) L.push("(none)");
  for (const r of reviews) L.push(`- ${r.author?.login ?? "?"} (${r.state}): ${clip(r.body, 400)}`);
  L.push("", "## Comments", "");
  if (!(p.comments || []).length) L.push("(none)");
  for (const c of p.comments || []) L.push(`- ${c.author?.login ?? "?"}: ${clip(c.body, 400)}`);
  fs.writeFileSync(out, L.join("\n") + "\n");
' "$snap/pr.json" "$snap/checks.txt" "$snap/meta.md"

cat > "$review_dir/shas.env" <<EOF
PR=$name_with_owner#$number
HEAD_SHA=$head_sha
BASE_REF=$remote/$base_ref
MERGE_BASE=$merge_base
PREVIOUS_HEAD_SHA=$previous_head
SNAPSHOT_DIR=$snap
EOF

echo "REVIEW_DIR=$review_dir"
echo "SNAPSHOT_DIR=$snap"
grep -v '^SNAPSHOT_DIR=' "$review_dir/shas.env"
echo "CHECKOUT_BRANCH=${checkout_branch:-(detached)}"
echo "---"
tail -1 "$snap/diffstat.txt"
echo "diff without lockfiles: $(wc -l < "$snap/diff.patch" | tr -d ' ') lines"
