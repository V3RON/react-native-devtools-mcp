import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v3";
import type { LogStorage } from "../log-storage.js";

export const registerGetLogsTool = (
  mcpServer: McpServer,
  logStorage: LogStorage
): void => {
  mcpServer.registerTool(
    "get-logs",
    {
      title: "Get Logs",
      description:
        "Gets the logs for the current React Native application. Supports pagination and filtering by log type.",
      inputSchema: {
        page: z
          .number()
          .int()
          .positive()
          .default(1)
          .describe("The page number to retrieve (1-indexed)."),
        pageSize: z
          .number()
          .int()
          .positive()
          .default(10)
          .describe("The number of log entries per page."),
        logType: z
          .enum(["log", "warning", "error", "debug", "info"])
          .optional()
          .describe(
            "Filter logs by type. If not specified, all log types are returned."
          ),
      },
    },
    async (args) => {
      const result = logStorage.getLogs(args.page, args.pageSize, args.logType);

      const responseText = JSON.stringify(
        {
          logs: result.logs,
          pagination: result.pagination,
        },
        null,
        2
      );

      return {
        content: [
          {
            type: "text" as const,
            text: responseText,
          },
        ],
      };
    }
  );
};
