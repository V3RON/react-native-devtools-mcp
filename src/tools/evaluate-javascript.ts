import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v3";
import type { MetroInspectorProxy } from "../inspector/metro-inspector.js";
import type { CDPCommand } from "../cdp.js";

export const registerEvaluateJavascriptTool = (
  mcpServer: McpServer,
  metroInspectorProxy: MetroInspectorProxy
): void => {
  mcpServer.registerTool(
    "evaluate-javascript",
    {
      title: "Evaluate JavaScript",
      description:
        "Evaluates a JavaScript expression in the React Native application context using CDP Runtime.evaluate and returns the result value. If you need to require a module, use __r function.",
      inputSchema: {
        expression: z
          .string()
          .describe(
            "The JavaScript expression to evaluate in the React Native application context."
          ),
        returnByValue: z
          .boolean()
          .optional()
          .default(true)
          .describe(
            "Whether to return the result value. If true, returns the serialized value. If false, returns a remote object reference."
          ),
      },
    },
    async (args) => {
      const command: CDPCommand<"Runtime.evaluate"> = {
        id: Math.floor(Math.random() * 1000000),
        method: "Runtime.evaluate",
        params: {
          expression: args.expression,
          returnByValue: args.returnByValue,
        },
      };

      try {
        const response = await metroInspectorProxy.sendCDPCommand(command);

        if (response.error) {
          return {
            content: [
              {
                type: "text" as const,
                text: JSON.stringify(
                  {
                    error: {
                      code: response.error.code,
                      message: response.error.message,
                    },
                  },
                  null,
                  2
                ),
              },
            ],
          };
        }

        if (response.result?.exceptionDetails) {
          return {
            content: [
              {
                type: "text" as const,
                text: JSON.stringify(
                  {
                    error: {
                      type: "exception",
                      text: response.result.exceptionDetails.text,
                      description:
                        response.result.exceptionDetails.exception?.description,
                      value: response.result.exceptionDetails.exception?.value,
                    },
                  },
                  null,
                  2
                ),
              },
            ],
          };
        }

        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  result: response.result?.result?.value,
                  type: response.result?.result?.type,
                  subtype: response.result?.result?.subtype,
                  description: response.result?.result?.description,
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error) {
        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(
                {
                  error: {
                    type: "unexpected_error",
                    message:
                      error instanceof Error ? error.message : String(error),
                  },
                },
                null,
                2
              ),
            },
          ],
        };
      }
    }
  );
};
