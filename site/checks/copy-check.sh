#!/usr/bin/env bash
[ $# -eq 2 ] || { echo "usage: copy-check.sh <commit> <clone of the source repository>" >&2; exit 2; }
c=$1 src=$2
export GIT_LITERAL_PATHSPECS=1
out=$(
  trailer=$(git log -1 --format='%(trailers:key=Copied-from,valueonly)' "$c" | sed '/^$/d')
  [ -n "$trailer" ] || echo "no Copied-from trailer"
  printf '%s\n' "$trailer" |
  while read -r from source arrow target rest; do
    [ -n "$from" ] || continue
    if [ "$arrow" != "->" ] || [ -z "$target" ] || [ -n "$rest" ]; then echo "unsupported trailer: $from $source $arrow $target $rest"; continue; fi
    sha=${from#*@} source=${source%/} target=${target%/}
    [ -n "$(git diff-tree -r --no-commit-id --name-only "$c" -- "$target")" ] || echo "no file under: $target"
    git diff-tree -r -z --no-commit-id "$c" -- "$target" |
    while IFS= read -r -d '' meta && IFS= read -r -d '' path; do
      set -- $meta
      [ "$5" = D ] && { echo "deleted: $path"; continue; }
      rel=${path#"$target"} rel=${rel#/}
      want=$(git -C "$src" ls-tree "$sha" -- "$source${rel:+/$rel}" | awk '{ print $1, $3 }')
      [ "$want" = "$2 $4" ] || echo "differs: $path"
    done
  done
  git diff-tree -r -z --no-commit-id --name-only "$c" |
  while IFS= read -r -d '' path; do
    printf '%s\n' "$trailer" | while read -r _ _ arrow target rest; do
      [ "$arrow" = "->" ] && [ -z "$rest" ] || continue
      target=${target%/}
      case $path in "$target" | "$target"/*) exit 1 ;; esac
    done && echo "outside every target: $path"
  done
)
[ -z "$out" ] || { printf '%s\n' "$out"; false; }
