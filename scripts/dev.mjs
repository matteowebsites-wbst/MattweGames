process.env.ORBITPLAY_LOCAL = "1";
const { default: server } = await import("../netlify/server/index.mjs");
const port = Number(process.env.PORT || 8787);
server.listen(port, "0.0.0.0", () => console.log(`OrbitPlay: http://localhost:${port}/?tv=1`));
