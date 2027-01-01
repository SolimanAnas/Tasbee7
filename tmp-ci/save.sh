set -e
git config user.name github-actions; git config user.email 41898282+github-actions[bot]@users.noreply.github.com
git add "$1"; git commit -qm "ci: results" -- "$1" || exit 0
for i in $(seq 1 12); do git pull -q --rebase --autostash origin tmp/fetch-translations && git push -q origin HEAD:tmp/fetch-translations && exit 0; sleep $((RANDOM % 8 + 2)); done; exit 1
