import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import fs from "node:fs";

const packageJson = JSON.parse(
  fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")
);

export const getMcpServer = (): McpServer => {
  const server = new McpServer({
    name: packageJson.name,
    version: packageJson.version,
  });
  return server;
};
