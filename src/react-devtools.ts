import { MetroInspectorProxy } from "./inspector/metro-inspector.js";
import type {
  Wall,
  ProfilingDataForRootFrontend,
} from "react-devtools-inline/frontend";
import { JSDOM } from "jsdom";

export type ReactDevTools = {
  startProfiling: () => Promise<void>;
  stopProfiling: () => Promise<void>;
  getProfilingData: () => Promise<ProfilingDataForRootFrontend>;
};

export const getReactDevTools = async (
  proxy: MetroInspectorProxy
): Promise<ReactDevTools> => {
  polyfillGlobals();
  const ReactDevToolsFrontend = await import("react-devtools-inline/frontend");

  const wall: Wall = {
    listen(listener) {
      return proxy.onEvent("Runtime.bindingCalled", (params) => {
        try {
          const payload = JSON.parse(params.payload);

          if (payload.domain === "react-devtools") {
            listener(payload.message);
          }
        } catch (error) {
          console.warn(`Event payload is not a valid JSON: ${params.payload}`);
        }
      });
    },
    send(event, payload) {
      proxy.sendFuseboxMessage({
        event,
        payload,
      });
    },
  };

  const bridge = ReactDevToolsFrontend.createBridge(
    null as unknown as Window,
    wall
  );
  const store = ReactDevToolsFrontend.createStore(bridge);

  return {
    startProfiling: async () => store.profilerStore.startProfiling(),
    stopProfiling: async () => {
      return new Promise((resolve) => {
        const handler = (): void => {
          store.profilerStore.removeListener("isProcessingData", handler);
          resolve();
        };
        store.profilerStore.addListener("isProcessingData", handler);
      });
    },
    getProfilingData: async () =>
      store.profilerStore.getDataForRoot(store.roots[0]),
  };
};

const polyfillGlobals = () => {
  const dom = new JSDOM(`<!DOCTYPE html><p>Hello</p>`);

  (global as any).window = dom.window;
  (global as any).document = dom.window.document;
};
