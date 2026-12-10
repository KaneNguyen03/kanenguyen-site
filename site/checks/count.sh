#!/usr/bin/env bash
base=$(git merge-base origin/main HEAD) || exit 2
regen='^(pnpm-lock\.yaml|apps/portfolio/db/init\.sql|apps/portfolio/db/generated/.*)$'
n=0
for c in $(git rev-list --no-merges "$base"..HEAD); do
  [ -n "$(git log -1 --format='%(trailers:key=Generated-by,key=Copied-from)' "$c")" ] && continue
  git diff-tree -r --no-commit-id --name-only "$c" | grep -E "$regen" | sed "s|^|${c:0:8} edits a generated file by hand: |"
  n=$((n + $(git show --numstat --format= "$c" -- . ':(exclude)site/docs' | awk '{ n += $1 + $2 } END { print n + 0 }')))
done
echo "hand-written lines: $n"
