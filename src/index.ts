import { getHttpServer } from "./http-server.js";
import { getMcpServer } from "./mcp-server.js";
import { getMetroInspectorProxy } from "./inspector/metro-inspector.js";
import { registerStartReactProfilerTool } from "./tools/start-react-profiler.js";
import { registerGetReactProfilingDataTool } from "./tools/get-react-profiling-data.js";
import { registerStopReactProfilerTool } from "./tools/stop-react-profiler.js";
import { registerGetLogsTool } from "./tools/get-logs.js";
import { registerEvaluateJavascriptTool } from "./tools/evaluate-javascript.js";
import { getReactDevTools } from "./react-devtools.js";
import { LogStorage } from "./log-storage.js";

const main = async () => {
  const mcpServer = getMcpServer();
  const httpServer = getHttpServer(mcpServer);

  const logStorage = new LogStorage({
    maxLogs: 1000,
  });

  const metroInspectorProxy = await getMetroInspectorProxy(
    "http://localhost:8081"
  );

  logStorage.attachToInspector(metroInspectorProxy);
  const reactDevTools = await getReactDevTools(metroInspectorProxy);

  registerStartReactProfilerTool(mcpServer, reactDevTools);
  registerStopReactProfilerTool(mcpServer, reactDevTools);
  registerGetReactProfilingDataTool(mcpServer, reactDevTools);
  registerGetLogsTool(mcpServer, logStorage);
  registerEvaluateJavascriptTool(mcpServer, metroInspectorProxy);

  httpServer.listen(3000, () => {
    console.log("Server is running on port 3000");
  });
};

void main();
