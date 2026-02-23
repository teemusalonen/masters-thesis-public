#!/bin/bash
#
# Data collection script
#  - function do_test contains the SUT code
#  - param $1 contains the host name for data coordinator
#  - the collectd conf file is included
#  - the countdown can be skipped by providing another parameter

HOST="192.168.1.139:8080"
# FOR LOCAL TESTING:
# HOST=localhost:8080
DATADIR=/tmp/collectd
CONFFILE=$DATADIR/collectd.conf
TARGET=$DATADIR/collected.zip
PHASE=1

do_test() {
  # FOR TECHNOLOGY-RELATED TESTS:
  node client-script.mjs
  # FOR LOCAL TESTING:
  # node client-script.mjs -h localhost
}

msg_get() {
  curl "http://$HOST/$*"
  echo
}

msg_post() {
  curl -d@- "http://$HOST/$*"
  echo
}

msg_post_file() {
  curl --data-binary "@$1" "http://$HOST/$2"
  echo
}

phase() {
  echo
  echo "$PHASE) $*"
  PHASE=$((PHASE+1))
}


# - - -

if [ -d $DATADIR ]; then

  echo Found existing collectd data.

  if [ "$2" == "" ]; then
    echo Deleting in 5 seconds..
    sleep 1
    echo Deleting in 4 seconds..
    sleep 1
    echo Deleting in 3 seconds..
    sleep 1
    echo Deleting in 2 seconds..
    sleep 1
    echo Deleting in 1 seconds..
    sleep 1
  else
    echo Deleting..
  fi

  rm -fr $DATADIR
fi

mkdir -p $DATADIR

cat << EOF > $CONFFILE
Interval     0.1

LoadPlugin cpu
LoadPlugin csv
LoadPlugin interface
LoadPlugin load
LoadPlugin memory

<Plugin csv>
  DataDir "$DATADIR"
  StoreRates false
</Plugin>
EOF

if [ "$1" != "" ]; then
  HOST=$1
fi

echo "Using $HOST as the controller."

phase Starting collectd

if ! collectd -tT -C "$CONFFILE"; then
  echo Collectd configuration error.
  exit 1
fi

collectd -f -C "$CONFFILE" &
PID=$!

ps -q $PID &> /dev/null && echo Collectd started successfully!

phase Performing measurement

do_test

ps -q $PID &> /dev/null && echo Collectd still alive, great!

phase Killing collectd

kill $PID

sleep 1

if ps -q $PID; then
  echo Collectd still alive, not great!
  exit 1
fi

phase Collecting results

pushd $DATADIR &> /dev/null || exit
zip -qr "$TARGET" -- *
popd &> /dev/null || exit

echo "Archive: $(md5sum "$TARGET")"

phase Syncing clocks

# date +%s%N | msg_post api/v1/session/sync
timestamp=$(date +%s%N)
msg_get api/v1/session/sync/$timestamp

phase Uploading collectd data

msg_post_file "$TARGET" api/v1/import/collectd

msg_get api/v1/session/store
