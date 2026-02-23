import { exec } from "child_process";

const AMOUNT_OF_RUNS = 20;

let POWERGOBLIN_IP = "192.168.1.139:8080";
const TEST_MACHINE_IP = "192.168.1.126";

let HOST = TEST_MACHINE_IP;
let PORT = "9090";
let SESSION_NAME = "unset";

let TEST_NAME = "test ";
let powerGoblinApi = {
  measurement: {
    startUrl: `http://${POWERGOBLIN_IP}/api/v1/measurement/start/`,
    stopUrl: `http://${POWERGOBLIN_IP}/api/v1/measurement/stop/`,
    renameUrl: `http://${POWERGOBLIN_IP}/api/v1/measurement/rename/`,
  },
  run: {
    startUrl: `http://${POWERGOBLIN_IP}/api/v1/run/start/`,
    stopUrl: `http://${POWERGOBLIN_IP}/api/v1/run/stop/`,
  },
  session: {
    renameUrl: `http://${POWERGOBLIN_IP}/api/v1/session/rename/`,
    storeUrl: `http://${POWERGOBLIN_IP}/api/v1/session/store`,
  },
};

// Batching: batches of 4
const K6_TEST_NAME = "k6-batch.js";
// Batching: no batches
// const K6_TEST_NAME = "k6-withoutbatch.js";

// Cache: 0% hit rate
// const K6_TEST_NAME = `k6-cache.js -e TYPE="mongo"`;

// Cache: 50% hit rate
// const K6_TEST_NAME = `k6-cache.js -e HITRATE=true`;

// Cache: 100% hit rate
// const K6_TEST_NAME = `k6-cache.js -e TYPE="redis"`;

// Sorting: quick sort
// const K6_TEST_NAME = `k6-sort.js -e ALG="quick"`
// Sorting: selection sort
// const K6_TEST_NAME = `k6-sort.js -e ALG="selection"`
// Sorting: insertion sort
// const K6_TEST_NAME = `k6-sort.js -e ALG="insertion"`

const clearSUTDataBase = async () => {
  console.log(
    "Clearing database, fetching",
    `http://${HOST}:${PORT}/notes/drop`
  );
  const res = await fetch(`http://${HOST}:${PORT}/notes/drop`);
  if (!res.ok) throw new Error("Could not clear database, aborting tests");
  console.log("Cleared the notes collection");
};

const populateSUTDataBase = async () => {
  const url = `http://${HOST}:${PORT}/notes/populate`
  console.log("populating database, fetching", url);
  
  const res = await fetch(url);
  if (!res.ok) throw new Error("Could not populate database, aborting tests");
  console.log("Cleared the notes collection");
};


const startMeasurement = async () => {
  console.log(
    "Began to start measurement with url",
    powerGoblinApi.measurement.startUrl
  );
  const res = await fetch(powerGoblinApi.session.renameUrl + SESSION_NAME);

  const now = new Date().toLocaleString("fi-FI");

  TEST_NAME = `${SESSION_NAME}_${now}`;

  if (!res.ok) throw new Error(`Failed to rename session: ${res.statusText}`);
  console.log("Renamed session to", TEST_NAME);

  const startRes = await fetch(powerGoblinApi.measurement.startUrl + TEST_NAME);

  if (!startRes.ok)
    throw new Error(`Failed to start measurement: ${res.statusText}`);
  console.log("Starting measurement", TEST_NAME);

  const renameRes = await fetch(
    powerGoblinApi.measurement.renameUrl + TEST_NAME
  );

  if (!renameRes.ok)
    throw new Error(`Failed to rename measurement: ${res.statusText}`);
  console.log("Renamed measurement to", TEST_NAME);
};

const startRun = async (index) => {
  console.log("Starting run", index + 1);

  const response = await fetch(powerGoblinApi.run.startUrl + TEST_NAME);
  if (!response.ok) {
    throw new Error(`Failed to start measurement: ${response.statusText}`);
  }
};

const stopRun = async (index) => {
  console.log("Stopping run", index + 1);

  const response = await fetch(powerGoblinApi.run.stopUrl + TEST_NAME);
  if (!response.ok) {
    throw new Error(`Failed to start measurement: ${response.statusText}`);
  }
};

const getSessionName = () => {
  const sub = K6_TEST_NAME.substring(3)
  let name = K6_TEST_NAME;

  switch (sub) {
    case "batch.js":
      name = "BATCH"
      break;
    case "withoutbatch.js":
      name = "UNBATCHED"
      break; 
    case `cache.js -e TYPE="mongo"`:
      name = "CACHE-0-HITRATE"
      break;
    case `cache.js -e TYPE="redis"`:
      name = "CACHE-100-HITRATE"
      break;
    case `cache.js -e HITRATE=true`:
      name = "CACHE-50-HITRATE"
      break;
    case `sort.js -e ALG="quick"`:
      name = "SORT-QUICK"
      break;
    case `sort.js -e ALG="selection"`:
      name = "SORT-SELECTION"
      break;
    case `sort.js -e ALG="insertion"`:
      name = "SORT-INSERTION"
      break;
  }
  return name;
}

const runLoadTest = async () => {
  console.log("Running k6 load test", K6_TEST_NAME, "with port", PORT);
  if (!PORT) throw new Error("Port missing, aborting test");

  let command = `k6 run ${K6_TEST_NAME} --env PORT="${PORT}"`

  if (HOST === "localhost") {
    command += ` -e HOST="localhost"`
  }

  return new Promise((resolve, reject) => {
    const process = exec(
      command,
      (error, stdout, stderr) => {
        if (error) {
          console.error("k6 load test failed:", error.message);
          reject(error);
        } else {
          console.log("k6 load test completed successfully");
          console.log(stdout);
          resolve(stdout);
        }
      }
    );

    process.stdout.on("data", (data) => console.log(data));
    process.stderr.on("data", (data) => console.error(data));
  });
};

const stopMeasurement = async () => {
  console.log("Stopping measurement", TEST_NAME);
  const response = await fetch(powerGoblinApi.measurement.stopUrl + TEST_NAME);
  if (!response.ok)
    throw new Error(`Failed to stop measurement: ${response.statusText}`);
  console.log("Stopped measurement", TEST_NAME);

  // console.log("Storing session, this might take a few minutes...");
  // const response2 = await fetch(powerGoblinApi.session.storeUrl);
  // if (!response2.ok)
  //   throw new Error(`Failed to start measurement: ${response.statusText}`);
  // console.log("Stored session.");
};

const setPort = async () => {
  const portIndex = process.argv.indexOf("-p");
  const port = portIndex !== -1 ? process.argv[portIndex + 1] : null;
  if (port) {
    PORT = port;
  }

  SESSION_NAME = getSessionName()

  console.log("Set SUT port to", PORT);
};

const setHost = () => {
  const hostIndex = process.argv.indexOf("-h");
  const host = hostIndex !== -1 ? process.argv[hostIndex + 1] : null;
  if (host) {
    HOST = host;
  }

  if (HOST === "localhost") {
    POWERGOBLIN_IP = "localhost:8080";
    powerGoblinApi = {
      measurement: {
        startUrl: `http://${POWERGOBLIN_IP}/api/v1/measurement/start/`,
        stopUrl: `http://${POWERGOBLIN_IP}/api/v1/measurement/stop/`,
        renameUrl: `http://${POWERGOBLIN_IP}/api/v1/measurement/rename/`,
      },
      run: {
        startUrl: `http://${POWERGOBLIN_IP}/api/v1/run/start/`,
        stopUrl: `http://${POWERGOBLIN_IP}/api/v1/run/stop/`,
      },
      session: {
        renameUrl: `http://${POWERGOBLIN_IP}/api/v1/session/rename/`,
        storeUrl: `http://${POWERGOBLIN_IP}/api/v1/session/store`,
      },
    };
  }
  console.log("Set SUT HOST to", HOST, "PowerGoblin:", POWERGOBLIN_IP);
};

const runTest = async () => {
  try {
    console.log("Starting client-script on", HOST + ":" + PORT);
    setHost();
    await setPort();
    // Empties the Notes collection
    await clearSUTDataBase();
    // Populate with data
    await populateSUTDataBase();

    await startMeasurement();

    for (let i = 0; i < AMOUNT_OF_RUNS; i++) {
      await startRun(i);
      await runLoadTest();
      await stopRun(i);
    }

    await stopMeasurement();
    console.log("Measurement process completed");
  } catch (error) {
    console.error("Error during measurement process:", error, error.message);
  }
};
runTest();
