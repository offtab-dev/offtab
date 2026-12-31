# Stands in for nvm. Its default Node is the one that runs the tests.
nvm() {
  if [ "$1 $2" = 'which default' ]; then echo "$OFFTAB_TEST_NODE"; fi
}
