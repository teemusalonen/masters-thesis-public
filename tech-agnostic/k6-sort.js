import http from "k6/http";

export const options = {
  iterations: 300,
  vus: 1,
  summaryTrendStats: ["avg", "p(99)", "p(95)"],
};
const SUT_IP = __ENV.HOST ?? "192.168.1.126";
const PORT = __ENV.PORT ?? "9090"

/**
 * HOW TO RUN:
 * -e ALG="quick" 
 * -e ALG="selection" 
 * -e ALG="insertion" 
 */

const algorithm = __ENV.ALG ?? "quick"

export default function () {
    http.get(`http://${SUT_IP}:${PORT}/sort/${algorithm}`, {
    tags: { name: "get" },
  });
}
