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

  http.post(`http://${SUT_IP}:${PORT}/batch`, body, {
    headers: { "Content-Type": "application/json" },
    tags: { name: "postreq" },
  });
}
