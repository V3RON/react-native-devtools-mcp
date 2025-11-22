import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ReactDevTools } from "../react-devtools.js";

export const registerGetReactProfilingDataTool = (
  mcpServer: McpServer,
  reactDevTools: ReactDevTools
): void => {
  mcpServer.registerTool(
    "get-react-profiling-data",
    {
      title: "Get React Profiling Data",
      description: "Gets the profiling data for the last profiling session.",
    },
    async () => {
      console.log("Getting profiling data");
      const data = await reactDevTools.getProfilingData();

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(data),
          },
        ],
      };
    }
  );
};
