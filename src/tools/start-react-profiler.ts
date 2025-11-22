import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ReactDevTools } from "../react-devtools.js";

export const registerStartReactProfilerTool = (
  mcpServer: McpServer,
  reactDevTools: ReactDevTools
): void => {
  mcpServer.registerTool(
    "start-react-profiler",
    {
      title: "Start React Profiler",
      description:
        "Starts the profiling session for the current React Native application. You need to stop it manually after the desired duration. You can only run one profiling session at a time. You can get the profiling data by calling the `get-react-profiler-data` tool.",
    },
    async () => {
      console.log("Starting profiling session");
      await reactDevTools.startProfiling();

      return {
        content: [
          {
            type: "text" as const,
            text: `Started profiling session`,
          },
        ],
      };
    }
  );
};
