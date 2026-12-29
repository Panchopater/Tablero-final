cd /home/claude/sonda6; git add -A; git -c user.name=bot -c user.email=bot@users.noreply.github.com commit -qm s; git push -q origin sonda6 2>/dev/null; sleep ${1:-60}
ID=$(gh run list -R Panchopater/Tablero-final -b sonda6 -L 1 --json databaseId -q '.[0].databaseId'); for i in $(seq 15); do [ "$(gh run view $ID -R Panchopater/Tablero-final --json status -q .status)" = completed ] && break; sleep 10; done
gh run view $ID -R Panchopater/Tablero-final --log 2>&1 | grep "Z S" | sed 's/.*Z S//' | cut -c1-${2:-1200}
