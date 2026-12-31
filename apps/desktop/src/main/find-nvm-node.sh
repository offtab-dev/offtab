# Prints the path of the Node that nvm uses by default. The argument is the path of `nvm.sh`.
# The current one would be no use: only a terminal has one.
. "$1" --no-use && nvm which default
