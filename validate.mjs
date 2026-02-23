import fs from "fs";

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
  if (
    !(
      text.includes("GIN") ||
      text.includes("SPRING BOOT") ||
      text.includes("LARAVEL")
    )
  ) {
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

const testPost = async (baseUrl) => {
  console.log("[POST]: starting test");
  const now = Date.now();
  const res = await fetch(`${baseUrl}/notes`, {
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

const testPut = async (baseUrl, id) => {
  console.log("[PUT]: starting test");
  const newName = "updated-" + id
  const res = await fetch(`${baseUrl}/notes/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: newName,
      title: "title"+newName,
      description: "desc"+newName,
    }),
  });

  if (!res.ok) {
    console.error("Failed: ", res.status, res.statusText, await res.text());
    throw new Error("Post: res not ok");
  }

  const res2 = await fetch(`${baseUrl}/notes`)
  const notes = await res2.json()
  const updatedNote = notes.find(n => n.name === newName)
  if (!updatedNote) throw new Error("Note not updated")
  if (!updatedNote.name 
    || !updatedNote.description 
    || !updatedNote.title 
    || !updatedNote.created_at
  ) throw new Error("Note malformed")
  
  console.log("updated note:", updatedNote)

  console.log("[PUT]: ok!");

  console.log("[PUT]: finished test");
  return id;
};


const testGet = async (baseUrl) => {
  console.log("[GET]: starting test");
  const res = await fetch(`${baseUrl}/notes`);

  if (!res.ok) {
    console.error("Failed: ", res.status, res.statusText, await res.text());
    throw new Error("Get: res not ok");
  }

  const notes = await res.json();
  console.log("[GET]: 3 first notes: ", notes?.slice(0, 3));

  if (!Array.isArray(notes)) throw new Error("Get: not an array response");
  console.log("[GET]: notes is array!");

  if (!notes.length) throw new Error("Get: notes empty");

  if (!("name" in notes[0])) throw new Error("Get: no name in response[0]");
  console.log("[GET]: name found!");

  const isSorted = (notes) => {
    for (let i = 1; i < notes.length; i++) {
      if (notes[i].created_at === "undefined" || notes[i].created_at === 0) {
        throw new Error("No created_at field in note!")
      } 
      if (notes[i].created_at > notes[i - 1].created_at) {
        return false; // out of order
      }
    }
    return true;
  };
  if (!isSorted(notes)) throw new Error("Get: notes not sorted");
  console.log("[GET]: notes is sorted!");

  console.log("[GET]: finished test");
};

const testDelete = async (baseUrl, id) => {
  console.log("[DELETE]: starting test");
  const res = await fetch(`${baseUrl}/notes/${id}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    console.error("Failed: ", res.status, res.statusText, await res.text());
    throw new Error("Delete: res not ok");
  }
  console.log("[DELETE]: deletion ok!");

  console.log("[DELETE]: finished test");
};

const testMatrix = async (baseUrl) => {
  console.log("[MATRIX]: started test");

  const body = JSON.stringify({
    matrix1: [
      [9, 5, 2],
      [1, 8, 5],
      [3, 1, 6],
    ],
    matrix2: [
      [3, 2],
      [1, 4],
      [5, 3],
    ],
  });

  const expectedAnswer = [
    [42, 44],
    [36, 49],
    [40, 28],
  ];

  const res = await fetch(`${baseUrl}/matrix`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });

  if (!res.ok) {
    console.error("Failed: ", res.status, res.statusText, await res.text());
    throw new Error("Get: res not ok");
  }
  const answer = await res.json();
  console.log("[MATRIX]: res ok, answer: ", answer, expectedAnswer);

  const matricesMatch = (matrix1, matrix2) => {
    if (matrix1.length !== matrix2.length) {
      return false; // Different number of rows
    }

    for (let i = 0; i < matrix1.length; i++) {
      if (matrix1[i].length !== matrix2[i].length) {
        return false; // Different number of columns in a row
      }

      for (let j = 0; j < matrix1[i].length; j++) {
        if (matrix1[i][j] !== matrix2[i][j]) {
          return false; // Different elements
        }
      }
    }
    return true;
  };

  if (!matricesMatch(answer, expectedAnswer))
    throw new Error("Matrix: wrong answer");
  console.log("[MATRIX]: answer correct!");

  console.log("[MATRIX]: finished test");
};

const deepEqual = (val1, val2, path = "") => {
  if (val1 === val2) return true;

  if (typeof val1 !== typeof val2) {
    console.log(`Type mismatch at ${path}:`, typeof val1, "vs", typeof val2);
    return false;
  }

  if (typeof val1 === "string" && typeof val2 === "string") {
    if (val1.trim() !== val2.trim()) {
      console.log(`String mismatch at ${path}:`, `"${val1}"`, `"${val2}"`);
      return false;
    }
    return true;
  }

  if (typeof val1 === "number" || typeof val2 === "number") {
    if (Number(val1) !== Number(val2)) {
      console.log(`Number mismatch at ${path}:`, val1, val2);
      return false;
    }
    return true;
  }

  if (val1 instanceof Date || val2 instanceof Date) {
    if (new Date(val1).getTime() !== new Date(val2).getTime()) {
      console.log(`Date mismatch at ${path}:`, val1, val2);
      return false;
    }
    return true;
  }

  if (Array.isArray(val1) && Array.isArray(val2)) {
    if (val1.length !== val2.length) {
      console.log(
        `Array length mismatch at ${path}:`,
        val1.length,
        val2.length
      );
      return false;
    }
    return val1.every((item, index) =>
      deepEqual(item, val2[index], `${path}[${index}]`)
    );
  }

  if (
    typeof val1 === "object" &&
    typeof val2 === "object" &&
    val1 !== null &&
    val2 !== null
  ) {
    const keys1 = Object.keys(val1).sort();
    const keys2 = Object.keys(val2).sort();

    if (keys1.length !== keys2.length) {
      console.log(`Object key length mismatch at ${path}:`, keys1, keys2);
      return false;
    }

    return keys1.every((key) =>
      deepEqual(val1[key], val2[key], `${path}.${key}`)
    );
  }

  console.log(`Value mismatch at ${path}:`, val1, val2);
  return false;
};

const inputMatchesOutput = (yks, kaks) => {
  if (
    !Array.isArray(yks) ||
    !Array.isArray(kaks) ||
    yks.length !== kaks.length
  ) {
    console.log("Array length mismatch");
    return false;
  }

  return yks.every((element, index) =>
    deepEqual(element, kaks[index], `root[${index}]`)
  );
};

const testSerialization = async (baseUrl) => {
  console.log("[SERIALIZATION]: starting test");

  const input = JSON.stringify(
    JSON.parse(fs.readFileSync("generated.json", "utf-8"))
  );

  if (!input)
    throw new Error("Failed to load large json payload from generated.json");

  const res = await fetch(`${baseUrl}/serialization`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: input,
  });

  if (!res.ok) {
    console.error("Failed: ", res.status, res.statusText, await res.text());
    throw new Error("Serialization: res not ok");
  }
  const output = await res.json();

  if (!inputMatchesOutput(JSON.parse(input), output))
    throw new Error("Serialization: input does not match output");

  console.log("[SERIALIZATION]: input and output match!");
  console.log("[SERIALIZATION]: finished test");
};

/**
 * This JS script is to test that the API responds correctly to a set of test requests.
 *
 * Currently tests the following endpoints with the following methods:
 *  - `/` GET
 *  - `/notes` POST
 *  - `/notes` GET
 *  - `/notes` DELETE
 *  - `/matrix` POST
 *  - `/serialize` POST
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
    const id = await testPost(baseUrl);
    await testPut(baseUrl, id)
    await testDelete(baseUrl, id);

    // Add 3 notes to be able to test get properly
    await testPost(baseUrl);
    await testPost(baseUrl);
    await testPost(baseUrl);

    await testGet(baseUrl);
    await testMatrix(baseUrl);
    await testSerialization(baseUrl);
  } catch (error) {
    console.log(
      "\x1b[31m%s\x1b[0m",
      "================================================"
    );
    console.log("\x1b[31m%s\x1b[0m", "[FAILED]:", error);
    console.log(
      "\x1b[31m%s\x1b[0m",
      "================================================"
    );
    return;
  }
  console.log(
    "\x1b[32m%s\x1b[0m",
    "================================================"
  );
  console.log(
    "\x1b[32m%s\x1b[0m",
    "[SUCCESS]:",
    "\x1b[37m\x1b[0m",
    "All tests run successfully. Runtime:",
    Date.now() - now,
    "ms"
  );
  console.log(
    "\x1b[32m%s\x1b[0m",
    "================================================"
  );
};

execute();
