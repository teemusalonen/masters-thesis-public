import http from "k6/http";

export const options = {
  iterations: 5000,
  vus: 1, // Do not change, no need for more than one
  summaryTrendStats: ["avg", "p(99)", "p(95)"],
};

const SUT_IP = __ENV.HOST ?? "192.168.1.126";
const PORT = __ENV.PORT ?? "9090";

export default function () {
  const rand = Math.random().toString(36).slice(2);

  const createRes = http.post(
    `http://${SUT_IP}:${PORT}/notes`,
    JSON.stringify({
      name: `${rand}-name`,
      title: `${rand}-title`,
      description: `${rand}-desc`,
    }),
    {
      headers: { "Content-Type": "application/json" },
      tags: { name: "create_note" },
    }
  );

  const id = createRes.body;

  http.get(`http://${SUT_IP}:${PORT}/notes/${id}`, {
    tags: { name: "get_note" },
  });

  http.put(
    `http://${SUT_IP}:${PORT}/notes/${id}`,
    JSON.stringify({
      name: `${rand}-updated`,
      title: `${rand}-updated`,
      description: `${rand}-updated`,
    }),
    {
      headers: { "Content-Type": "application/json" },
      tags: { name: "update_note" },
    }
  );

  http.del(`http://${SUT_IP}:${PORT}/notes/${id}`, null, {
    tags: { name: "delete_note" },
  });
}
