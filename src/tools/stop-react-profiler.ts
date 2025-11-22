import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ReactDevTools } from "../react-devtools.js";

export const registerStopReactProfilerTool = (
  mcpServer: McpServer,
  reactDevTools: ReactDevTools
): void => {
  mcpServer.registerTool(
    "stop-react-profiler",
    {
      title: "Stop React Profiler",
      description:
        "Stops the profiling session for the current React Native application.",
    },
    async () => {
      console.log("Stopping profiling session");
      await reactDevTools.stopProfiling();

      return {
        content: [
          {
            type: "text" as const,
            text: `Stopped profiling session`,
          },
        ],
      };
    }
  );
};
