import { exec } from "child_process";

const AMOUNT_OF_RUNS = 20;
const NOTE_AMOUNT = 150;

// For local testing
// const POWERGOBLIN_IP = "localhost:8080"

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

const K6_TEST_NAME = "k6-test.js";

// const K6_TEST_NAME = `k6-cache.js -e TYPE="mongo"`;
// const K6_TEST_NAME = `k6-cache.js -e TYPE="redis"`;
// const K6_TEST_NAME = `k6-cache.js -e HITRATE=true`;

const clearSUTDataBase = async () => {
  console.log(
    "Clearing database, fetching",
    `http://${HOST}:${PORT}/notes/drop`
  );
  const res = await fetch(`http://${HOST}:${PORT}/notes/drop`);
  if (!res.ok) throw new Error("Could not clear database, aborting tests");
  console.log("Cleared the notes collection");
};

const startMeasurement = async () => {
  console.log(
    "Began to start measurement with url",
    powerGoblinApi.measurement.startUrl
  );
  const res = await fetch(powerGoblinApi.session.renameUrl + SESSION_NAME);

  const now = new Date().toLocaleString("fi-FI");

  TEST_NAME = `${SESSION_NAME}_${now}_${K6_TEST_NAME}`;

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

const testPost = async (baseUrl) => {
  const now = Date.now();
  await fetch(`http://${HOST}:${PORT}/notes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "name" + now,
      title: "title" + now,
      description: "description" + now,
    }),
  });
};

const getSessionName = async () => {
  console.log("Getting session name");

  try {
    const res = await fetch(`http://${HOST}:${PORT}/`);
    if (!res.ok) throw new Error("Couldn't get API type");

    const sessionName = await res.text();
    if (!sessionName) throw new Error("Couldn't get API type");

    console.log("Session name:", sessionName);
    return sessionName;
  } catch (e) {
    if (e.message === "Couldn't get API type") {
      console.log("First req failed, trying laravel");

      const res = await fetch(`http://${HOST}:${PORT}/api/`);
      if (!res.ok) throw new Error("Couldn't get API type");

      const sessionName = await res.text();
      if (!sessionName) throw new Error("Couldn't get API type");

      console.log("Session name:", sessionName);
      return sessionName;
    }
  }
};

const runLoadTest = async () => {
  console.log("Running k6 load test", K6_TEST_NAME, "with port", PORT);
  if (!PORT) throw new Error("Port missing, abortin test");

  return new Promise((resolve, reject) => {
    const process = exec(
      `k6 run ${K6_TEST_NAME} --env PORT="${PORT}"`,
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

  console.log("Storing session, this might take a few minutes...");
  const response2 = await fetch(powerGoblinApi.session.storeUrl);
  if (!response2.ok)
    throw new Error(`Failed to start measurement: ${response.statusText}`);
  console.log("Stored session.");
};

const setPort = async () => {
  const portIndex = process.argv.indexOf("-p");
  const port = portIndex !== -1 ? process.argv[portIndex + 1] : null;
  if (port) {
    PORT = port;
  }

  SESSION_NAME = await getSessionName();

  if (SESSION_NAME === "LARAVEL" && !PORT.includes("/api")) {
    PORT = `${PORT}/api`;
  }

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

    console.log("Populating database with notes");
    for (let i = 0; i < 150; i++) {
      await testPost();
    }

    await startMeasurement();

    for (let i = 0; i < AMOUNT_OF_RUNS; i++) {
      await startRun(i);
      await runLoadTest();
      await stopRun(i);
    }

    await stopMeasurement();
    console.log("Measurement process completed");
  } catch (error) {
    console.error("Error during measurement process:", error.message);
  }
};
runTest();
