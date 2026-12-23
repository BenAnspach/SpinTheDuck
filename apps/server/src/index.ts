import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createGameServer } from "./server";

const distPath = fileURLToPath(new URL("../../../dist", import.meta.url));
if (process.env.NODE_ENV === "production" && !existsSync(distPath)) {
    throw new Error("The client build is missing. Run npm run build before starting the server.");
}
const { httpServer } = createGameServer(distPath, process.env.CLIENT_URL || "http://localhost:5173");

const PORT = process.env.PORT || 3001;

httpServer.listen(Number(PORT), "0.0.0.0", () => {
    console.log(`Game server running on port ${PORT}`);
});