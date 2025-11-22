import type {
  CDPCommand,
  CDPResponse,
  CDPEvents,
  CDPCommands,
} from "../cdp.js";
import { EventEmitter } from "eventemitter3";

export type MetroInspectorProxyApp = {
  id: string;
  title: string;
  appId: string;
  description: string;
  type: "node";
  devtoolsFrontendUrl: string;
  webSocketDebuggerUrl: string;
  deviceName: string;
  reactNative?: {
    logicalDeviceId: string;
    capabilities: unknown;
  };
};

const getMetroInspectorProxyApps = async (
  origin: string
): Promise<MetroInspectorProxyApp[]> => {
  const response = await fetch(
    `${origin}/json/list?user-agent=react-native-devtools-mcp`
  );
  const data = await response.json();
  return data.reverse();
};

const getMetroInspectorProxyWebSocket = async (
  origin: string,
  deviceId: string,
  pageId: string = "1"
): Promise<WebSocket> => {
  const ws = new WebSocket(
    `${origin}/inspector/debug?device=${deviceId}&page=${pageId}&user-agent=react-native-devtools-mcp`
  );

  const RUNTIME_GLOBAL = "__FUSEBOX_REACT_DEVTOOLS_DISPATCHER__";

  return new Promise<WebSocket>((resolve) => {
    ws.addEventListener(
      "open",
      async () => {
        await waitForFuseboxDispatcherToBeInitialized(ws);

        const response = await sendMessage<
          CDPCommand<"Runtime.evaluate">,
          CDPResponse<"Runtime.evaluate">
        >(ws, {
          id: getId(),
          method: "Runtime.evaluate",
          params: {
            expression: `${RUNTIME_GLOBAL}.BINDING_NAME`,
          },
        });
        const bindingName = response.result?.result?.value as string;

        sendMessage<
          CDPCommand<"Runtime.addBinding">,
          CDPResponse<"Runtime.addBinding">
        >(ws, {
          id: getId(),
          method: "Runtime.addBinding",
          params: {
            name: bindingName,
          },
        });

        const initCommand: CDPCommand<"Runtime.evaluate"> = {
          id: getId(),
          method: "Runtime.evaluate",
          params: {
            expression:
              "__FUSEBOX_REACT_DEVTOOLS_DISPATCHER__.initializeDomain('react-devtools')",
          },
        };
        ws.send(JSON.stringify(initCommand));

        const consoleEnableCommand: CDPCommand<"Console.enable"> = {
          id: getId(),
          method: "Console.enable",
          params: undefined as any,
        };
        ws.send(JSON.stringify(consoleEnableCommand));

        resolve(ws);
      },
      { once: true }
    );
  });
};

let id = 0;
const getId = () => {
  return id++;
};

export type MetroInspectorProxy = {
  sendFuseboxMessage: <TMessage>(message: TMessage) => Promise<void>;
  onEvent: <TEvent extends keyof CDPEvents>(
    event: TEvent,
    listener: (params: CDPEvents[TEvent][0]) => void
  ) => () => void;
  sendCDPCommand: <TMethod extends keyof CDPCommands>(
    command: CDPCommand<TMethod>
  ) => Promise<CDPResponse<TMethod>>;
};

export const getMetroInspectorProxy = async (
  origin: string
): Promise<MetroInspectorProxy> => {
  const apps = await getMetroInspectorProxyApps(origin);
  const ws = await getMetroInspectorProxyWebSocket(
    origin,
    apps[0].reactNative?.logicalDeviceId ?? "",
    "1"
  );

  const eventEmitter = new EventEmitter<{
    [K in keyof CDPEvents]: [CDPEvents[K][0]];
  }>();

  const wsMessageHandler = (event: MessageEvent) => {
    try {
      const data = JSON.parse(event.data);

      if (data.method && !data.id) {
        const method = data.method as keyof CDPEvents;
        const params = data.params;

        // TODO: Improve type safety
        (eventEmitter as any).emit(method, params);
      }
    } catch (error) {
      // TODO: Improve error handling
    }
  };

  ws.addEventListener("message", wsMessageHandler);

  const sendFuseboxMessage = async <TMessage>(
    message: TMessage
  ): Promise<void> => {
    const id = getId();
    const command: CDPCommand<"Runtime.evaluate"> = {
      id,
      method: "Runtime.evaluate",
      params: {
        expression: `__FUSEBOX_REACT_DEVTOOLS_DISPATCHER__.sendMessage('react-devtools', '${JSON.stringify(message)}')`,
      },
    };

    await sendMessage<
      CDPCommand<"Runtime.evaluate">,
      CDPResponse<"Runtime.evaluate">
    >(ws, command);
  };

  const onEvent = <TEvent extends keyof CDPEvents>(
    event: TEvent,
    listener: (params: CDPEvents[TEvent][0]) => void
  ): (() => void) => {
    eventEmitter.on(event, listener);
    return () => {
      eventEmitter.off(event, listener);
    };
  };

  const sendCDPCommand = async <
    TMethod extends keyof import("../cdp.js").CDPCommands,
  >(
    command: CDPCommand<TMethod>
  ): Promise<CDPResponse<TMethod>> => {
    return sendMessage<CDPCommand<TMethod>, CDPResponse<TMethod>>(ws, command);
  };

  return {
    sendFuseboxMessage,
    onEvent,
    sendCDPCommand,
  };
};

const waitForFuseboxDispatcherToBeInitialized = async (
  ws: WebSocket,
  attempt = 1
): Promise<void> => {
  if (attempt >= 20) {
    // ~5 seconds
    throw new Error("Failed to wait for initialization: it took too long");
  }

  const response = await sendMessage<
    CDPCommand<"Runtime.evaluate">,
    CDPResponse<"Runtime.evaluate">
  >(ws, {
    id: getId(),
    method: "Runtime.evaluate",
    params: {
      expression: `globalThis.__FUSEBOX_REACT_DEVTOOLS_DISPATCHER__ != undefined`,
      returnByValue: true,
    },
  });

  if (response.result?.exceptionDetails) {
    throw new Error(
      "Failed to wait for React DevTools dispatcher initialization: " +
        response.result.exceptionDetails.text
    );
  }

  const resultValue = response.result?.result?.value;
  if (resultValue === false) {
    // Wait for 250 ms and restart
    return new Promise((resolve) => setTimeout(resolve, 250)).then(() =>
      waitForFuseboxDispatcherToBeInitialized(ws, attempt + 1)
    );
  }

  return;
};

const sendMessage = async <TCommand extends CDPCommand<any>, TResponse>(
  ws: WebSocket,
  message: TCommand
): Promise<TResponse> => {
  return new Promise<TResponse>((resolve) => {
    const handler = (event: MessageEvent) => {
      const data = JSON.parse(event.data);
      if (data.id === message.id) {
        ws.removeEventListener("message", handler);
        resolve(data);
      }
    };

    ws.addEventListener("message", handler);
    ws.send(JSON.stringify(message));
  });
};
