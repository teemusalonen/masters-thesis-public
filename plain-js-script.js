const SUT_IP = "192.168.1.139";
const DEFAULT_PORT = "9090";
const DEFAULT_HOST = "localhost";
const TEST_ROUNDS = 100;

const execute = async () => {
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

  const roundIndex = process.argv.indexOf("-r");
  const rounds =
    roundIndex !== -1 && process.argv[roundIndex + 1]
      ? process.argv[roundIndex + 1]
      : TEST_ROUNDS;

  const baseUrl = `http://${host}:${port}`;

  const responseTimes = [];

  console.log('Using host: "' + host + '"');
  console.log("Rounds:", rounds);
  console.log("Running test...");

  n = 0;
  while (n < rounds) {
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
    if (!res.ok) console.log("Req 1 failed: ", res);

    const id = await res.text();
    console.log("ressss:", id);

    const res12 = await fetch(`${baseUrl}/notes/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "updatename" + now,
        title: "updatedtitle" + now,
        description: "updateddescription" + now,
      }),
    });
    if (!res12.ok) console.log("Req 12 failed: ", res);

    const res2 = await fetch(`${baseUrl}/notes/${id}`, {
      method: "DELETE",
    });

    if (!res2.ok) console.log("Req 2 failed: ", res2);

    const res3 = await fetch(`${baseUrl}/notes`);

    if (!res3.ok) console.log("Req 3 failed: ", res3);

    n++;
    const responseTime = Date.now() - now;
    responseTimes.push(responseTime);

    console.log("Round " + n + ", response time: ", responseTime);
  }


  let cumulativeTime = 0;
  for (const value of responseTimes) {
    cumulativeTime += value;
  }
  const avgTime = cumulativeTime / responseTimes.length;
  console.log(`======================
        \n- Test suite complete, ran test ${n} times
        \n- Average response time: ${avgTime}ms
        \n- Total time: ${cumulativeTime}ms
        \n======================
    `);
};

execute();
