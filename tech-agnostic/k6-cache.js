import http from "k6/http";

export const options = {
  iterations: 5000,
  vus: 1,
  summaryTrendStats: ["avg", "p(99)", "p(95)"],
};
const SUT_IP = __ENV.HOST ?? "192.168.1.126";
// Given as a parameter when running k6: --env PORT="9090"
const PORT = __ENV.PORT ?? "9090";
let type = __ENV.TYPE ?? "mongo"; // "mongo" | "redis"
let flipper = true;

/**
 * HOW TO RUN:
 * for 100% hit rate: -e TYPE="redis"
 * for 50% hit rate: -e HITRATE=true,
 * for 0% hit rate: -e TYPE="mongo"
 */
export default function () {
  // For 50% hit rate tests
  if (__ENV.HITRATE) {
    type = flipper ? "mongo" : "redis";
    flipper = !flipper;
  }

  let res = http.post(
    `http://${SUT_IP}:${PORT}/${type}`,
    JSON.stringify({
      name: `${Math.random() * 10}-name`,
      title: `${Math.random() * 10}-title`,
      description: `${Math.random() * 10}-desc`,
    }),
    {
      headers: { "Content-Type": "application/json" },
      tags: { name: "post" },
    }
  );
  let id = res.body;

  http.get(`http://${SUT_IP}:${PORT}/${type}/${id}`, {
    tags: { name: "get" },
  });
}
