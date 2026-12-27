# Runs a program that sees some folders as empty. Offtab starts this as root of a new user and mount
# namespace, so nothing outside it changes. The program runs as the user again, and can't
# uncover the folders.
#
# Arguments: the user's id, their group's id, how many folders, the folders, the program, its arguments.
set -eu
user=$1
group=$2
count=$3
shift 3

while [ "$count" -gt 0 ]; do
  mount -t tmpfs -o ro,mode=755 none "$1"
  shift
  count=$((count - 1))
done

exec unshare --user --map-user="$user" --map-group="$group" -- "$@"
