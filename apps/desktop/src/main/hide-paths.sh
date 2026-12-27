# Runs a program with some paths hidden: folders are empty, and files and sockets can't be used.
# Offtab starts this as root of a new user and mount namespace, so nothing outside it changes. The
# program runs as the user again, and can't uncover them.
#
# Arguments: the user's id, their group's id, how many paths, the paths, the program, its arguments.
set -eu
user=$1
group=$2
count=$3
shift 3

while [ "$count" -gt 0 ]; do
  if [ -d "$1" ]; then
    # Tools such as Docker write to these as they run, so it isn't read-only.
    mount -t tmpfs -o mode=700 none "$1"
  else
    mount --bind /dev/null "$1"
  fi
  shift
  count=$((count - 1))
done

exec unshare --user --map-user="$user" --map-group="$group" -- "$@"
