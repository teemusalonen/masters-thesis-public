// const POWERGOBLIN_IP = "192.168.1.139";
const SUT_IP = "192.168.1.126";
const DEFAULT_PORT = "9090";

const testRoot = async (baseUrl) => {
  const res = await fetch(baseUrl);

  if (!res.ok) {
    console.error("Failed: ", res.status, res.statusText, await res.text());
    throw new Error("Root: res not ok");
  }

  const text = await res.text();
  if (text !== "TECH-AGNOSTIC") {
    throw new Error("Root: could not get API type");
  }
  console.log(
    "\x1b[33m%s\x1b[0m",
    "[PING]",
    "\x1b[37m\x1b[0m",
    "success, API type:",
    text
  );
  console.log(
    "\x1b[33m%s\x1b[0m",
    "================================================"
  );
};

const prepareAPI = async (baseUrl) => {
  console.log("[PREPARE] dropping database");
  const res = await fetch(`${baseUrl}/notes/drop`);

  if (!res.ok) {
    console.error("Failed: ", res.status, res.statusText, await res.text());
    throw new Error("Get: res not ok");
  }

  const res2 = await fetch(`${baseUrl}/notes/populate`);

  if (!res2.ok) {
    console.error("Failed: ", res.status, res.statusText, await res.text());
    throw new Error("Get: res2 not ok");
  }

  console.log("Finished preparation");
};

const testPost = async (baseUrl, type) => {
  console.log("[POST]: starting test");
  const now = Date.now();
  const res = await fetch(`${baseUrl}/${type}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "name" + now,
      title: "title" + now,
      description: "description" + now,
    }),
  });

  if (!res.ok) {
    console.error("Failed: ", res.status, res.statusText, await res.text());
    throw new Error("Post: res not ok");
  }

  const id = await res.text();
  console.log("[POST]: id: ", id);

  if (id?.length !== 24) throw new Error("Post: no id in response, id: " + id);
  console.log("[POST]: id ok!");

  console.log("[POST]: finished test");
  return id;
};

const testPut = async (baseUrl, id, type) => {
  console.log("[PUT]: starting test");
  const newName = "updated-" + id;
  const encodedId = encodeURIComponent(id);
  const url = `${baseUrl}/${type}/${encodedId}`;

  const res = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: newName,
      title: "title" + newName,
      description: "desc" + newName,
    }),
  });

  if (!res.ok) {
    console.error("Failed: ", res.status, res.statusText, await res.text());
    throw new Error("Put: res not ok");
  }

  const res2 = await fetch(`${baseUrl}/${type}/${id}`);
  const updatedNote = await res2.json();
  if (!updatedNote) throw new Error("Note not updated");
  console.log("updated note:", updatedNote);

  if (
    !updatedNote.name ||
    !updatedNote.description ||
    !updatedNote.title ||
    !updatedNote.created_at
  ) {
    throw new Error("Note malformed");
  }

  console.log("[PUT]: ok!");

  console.log("[PUT]: finished test");
  return id;
};

const testGet = async (baseUrl, id, type) => {
  console.log("[GET]: starting test");
  const res = await fetch(`${baseUrl}/${type}/${id}`);

  if (!res.ok) {
    console.error("Failed: ", res.status, res.statusText, await res.text());
    throw new Error("Get: res not ok");
  }

  const note = await res.json();
  console.log("[GET]: note: ", note);

  if (!note.name || !note.description || !note.title || !note.created_at) {
    throw new Error("Note malformed");
  }

  console.log("[GET]: note OK");

  console.log("[GET]: finished test");
};

const testDelete = async (baseUrl, id, type) => {
  console.log("[DELETE]: starting test");
  const res = await fetch(`${baseUrl}/${type}/${id}`, {
    method: "DELETE",
  });

  if (!res.ok) throw new Error("Deletion failed");
  console.log("[DELETE] test ok");
};

const testBatch = async (baseUrl) => {
  console.log("[BATCH]: starting test");

  const rand = "test"
  const postBody = {
    name: `${rand}-name`,
    description: `${rand}-desc`,
    title: `${rand}-title`,
  };

  const putBody = {
    name: `${rand}-updated`,
    description: `${rand}-updated`,
    title: `${rand}-updated`,
  };

  const postReq = {
    method: "POST",
    body: postBody,
  };

  const putReq = {
    method: "PUT",
    body: putBody,
  };

  const body = JSON.stringify([
    postReq,
    { method: "GET" },
    putReq,
    { method: "DELETE" },
  ]);
  const res = await fetch(`${baseUrl}/batch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });

  if (!res.ok) throw new Error("Response not ok from batch");
  console.log("[BATCH]: Res ok!")

  const resbody = await res.json()
  if (resbody[0].method !== "POST" || resbody[0].body.length !== 24) {
    throw new Error("response 1 malformed")
  }
  
  if (resbody[1].method !== "GET" || resbody[1].body.name !== "test-name") {
    throw new Error("response 2 malformed")
  }

  if (resbody[2].method !== "PUT" || resbody[2].body.name !== "test-nameupdated") {
    console.log(resbody[2])
    throw new Error("response 3 malformed")
  }

  if (resbody[3].method !== "DELETE" || resbody[3].body.length !== 24) {
    throw new Error("response 4 malformed")
  }
  console.log("[BATCH]: Test passed!")

};

const testSorting = async (baseUrl) => {
  console.log("[SORT]: starting test");
  const res = await fetch(`${baseUrl}/mongo`);

  if (!res.ok) {
    console.error("Failed: ", res.status, res.statusText, await res.text());
    throw new Error("SORT: res not ok");
  }

  const unsortedNotes = await res.json();
  console.log(
    "[SORT]: unsortedNotes: ",
    unsortedNotes.slice(0, 5).map((n) => n.created_at)
  );

  if (
    !unsortedNotes[0].name ||
    !unsortedNotes[0].description ||
    !unsortedNotes[0].title ||
    !unsortedNotes[0].created_at
  ) {
    throw new Error("unsorted malformed");
  }

  if (isSorted(unsortedNotes)) {
    throw new Error("unsortedNotes sorted, should not be!");
  }
  console.log("[SORT]: unsortedNotes OK");

  // Quick sort
  console.time("quick");
  const qr = await fetch(`${baseUrl}/sort/quick`);
  console.timeEnd("quick");

  if (!qr.ok) throw new Error("Quick sort req failed");

  const quickSorted = await qr.json();
  console.log(
    "[SORT]: quickSorted: ",
    quickSorted.slice(0, 5).map((n) => n.created_at)
  );

  if (
    !quickSorted[0].name ||
    !quickSorted[0].description ||
    !quickSorted[0].title ||
    !quickSorted[0].created_at
  ) {
    throw new Error("quickSorted malformed");
  }

  if (!isSorted(quickSorted)) {
    throw new Error("quickSorted not sorted!");
  }
  console.log("[SORT]: quick sort OK!");

  // Selection sort
  console.time("selection");
  const sr = await fetch(`${baseUrl}/sort/selection`);
  console.timeEnd("selection");

  if (!sr.ok) throw new Error("selection sort req failed");

  const selectionSorted = await sr.json();
  console.log(
    "[SORT]: selectionSorted: ",
    selectionSorted.slice(0, 5).map((n) => n.created_at)
  );

  if (
    !selectionSorted[0].name ||
    !selectionSorted[0].description ||
    !selectionSorted[0].title ||
    !selectionSorted[0].created_at
  ) {
    throw new Error("selectionSorted malformed");
  }

  if (!isSorted(selectionSorted)) {
    throw new Error("selectionSorted not sorted!");
  }
  console.log("[SORT]: selection sort OK!");

  // Insertion sort
  console.time("insertion");
  const ir = await fetch(`${baseUrl}/sort/insertion`);
  console.timeEnd("insertion");

  if (!ir.ok) throw new Error("selection sort req failed");

  const insertionSorted = await ir.json();
  console.log(
    "[SORT]: insertionSorted: ",
    insertionSorted.slice(0, 5).map((n) => n.created_at)
  );

  if (
    !insertionSorted[0].name ||
    !insertionSorted[0].description ||
    !insertionSorted[0].title ||
    !insertionSorted[0].created_at
  ) {
    throw new Error("insertionSorted malformed");
  }

  if (!isSorted(insertionSorted)) {
    throw new Error("insertionSorted not sorted!");
  }
  console.log("[SORT]: selection sort OK!");
  console.log("[SORT]: finished test");
};

/**
 * Tests
 *  - `/` GET
 *  - `/notes` GET
 */
const execute = async () => {
  const now = Date.now();
  const hostIndex = process.argv.indexOf("-h");
  const host =
    hostIndex !== -1 && process.argv[hostIndex + 1]
      ? process.argv[hostIndex + 1]
      : SUT_IP;

  const portIndex = process.argv.indexOf("-p");
  const port =
    portIndex !== -1 && process.argv[portIndex + 1]
      ? process.argv[portIndex + 1]
      : DEFAULT_PORT;

  const baseUrl = `http://${host}:${port}`;

  console.log(
    "\x1b[33m%s\x1b[0m",
    "================================================"
  );
  console.log("Starting test suite for " + host);

  try {
    await testRoot(baseUrl);
    await prepareAPI(baseUrl);

    let type = "mongo";
    console.time(type);

    printInfo("yellow", "Testing MONGO");

    let id = await testPost(baseUrl, type);
    await testGet(baseUrl, id, type);
    await testPut(baseUrl, id, type);
    await testDelete(baseUrl, id, type);
    console.timeEnd(type);

    printInfo("yellow", "Testing REDIS");
    type = "redis";
    console.time(type);

    id = await testPost(baseUrl, type);
    await testGet(baseUrl, id, type);
    console.timeEnd(type);

    printInfo("yellow", "Testing BATCH");

    await testBatch(baseUrl, id, type);

    printInfo("yellow", "Testing SORT");
    await testSorting(baseUrl, type);
  } catch (error) {
    printInfo("red", error, "FAILED");
    return;
  }
  printInfo(
    "green",
    "All tests run successfully. Runtime: " + (Date.now() - now) + "ms",
    "SUCCESS"
  );
};

execute();

const printInfo = (color, text, descriptor) => {
  const colors = {
    red: "\x1b[31m%s\x1b[0m",
    yellow: "\x1b[33m%s\x1b[0m",
    green: "\x1b[32m%s\x1b[0m",
  };

  console.log(
    `${colors[color]}`,
    "================================================"
  );
  console.log(`${colors[color]}`, `[${descriptor ?? "INFO"}] ${text}`);
  console.log(
    `${colors[color]}`,
    "================================================"
  );
};

const isSorted = (notes) => {
  for (let i = 1; i < notes.length; i++) {
    if (notes[i].created_at === "undefined" || notes[i].created_at === 0) {
      throw new Error("No created_at field in note!");
    }
    if (notes[i].created_at > notes[i - 1].created_at) {
      return false; // out of order
    }
  }
  return true;
};
