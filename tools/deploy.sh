#!/bin/sh
# Bouwt de app en zet het resultaat, inclusief de opgehaalde assortimenten, op de branch gh-pages.
# Die branch bevat altijd maar één commit en wordt elke keer overschreven.
set -e
cd "$(dirname "$0")/.."
remote=$(git remote get-url origin)
name=$(git config user.name)
email=$(git config user.email)
npm run build -- --base-href /untappd-webshop-connection/
cd dist/untappd-webshop-connection/browser
touch .nojekyll
rm -rf .git
git init -q -b gh-pages
git add -A
git -c user.name="$name" -c user.email="$email" commit -qm "Publiceer de site"
git push -qf "$remote" gh-pages
rm -rf .git
echo "Gepubliceerd."
