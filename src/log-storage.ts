import type { MetroInspectorProxy } from "./inspector/metro-inspector.js";
import type { CDPEventParams } from "./cdp.js";

export type LogType = "log" | "warning" | "error" | "debug" | "info";

export type LogEntry = {
  id: string;
  type: LogType;
  message: string;
  timestamp: number;
  stackTrace?: string;
};

export type LogStorageOptions = {
  maxLogs?: number;
};

export type PaginatedLogsResult = {
  logs: LogEntry[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export class LogStorage {
  private logs: LogEntry[] = [];
  private maxLogs: number;
  private unsubscribe?: () => void;

  constructor(options: LogStorageOptions = {}) {
    this.maxLogs = options.maxLogs ?? 1000;
  }

  attachToInspector(metroInspector: MetroInspectorProxy): void {
    if (this.unsubscribe) {
      this.unsubscribe();
    }

    void metroInspector.sendCDPCommand({
      id: Math.floor(Math.random() * 1000000),
      method: "Console.enable",
      params: undefined,
    });

    this.unsubscribe = metroInspector.onEvent(
      "Console.messageAdded",
      (params: CDPEventParams<"Console.messageAdded">) => {
        const message = params.message as {
          level?: string;
          text?: string;
          args?: Array<{
            type?: string;
            value?: unknown;
          }>;
          stackTrace?: {
            callFrames?: Array<{
              functionName?: string;
              url?: string;
              lineNumber?: number;
              columnNumber?: number;
            }>;
          };
          timestamp?: number;
        };

        // Map CDP log level to our LogType
        const levelToType: Record<string, LogType> = {
          log: "log",
          warning: "warning",
          error: "error",
          debug: "debug",
          info: "info",
        };

        const logType: LogType = levelToType[message.level ?? "log"] ?? "log";

        // Extract message text
        let messageText = "";
        if (message.text) {
          messageText = message.text;
        } else if (message.args && message.args.length > 0) {
          // If no text, try to extract from args
          messageText = message.args
            .map((arg) => {
              if (arg.type === "string" && arg.value !== undefined) {
                return String(arg.value);
              } else if (arg.type === "object" || arg.type === "undefined") {
                return JSON.stringify(arg.value ?? "");
              }
              return String(arg.value ?? "");
            })
            .join(" ");
        }

        // Extract stack trace if available
        let stackTrace: string | undefined;
        if (message.stackTrace?.callFrames) {
          stackTrace = message.stackTrace.callFrames
            .map(
              (frame) =>
                `${frame.functionName || "<anonymous>"} (${frame.url ?? "unknown"}:${frame.lineNumber ?? 0}:${frame.columnNumber ?? 0})`
            )
            .join("\n");
        }

        this.addLog({
          type: logType,
          message: messageText,
          timestamp: message.timestamp ?? Date.now(),
          stackTrace,
        });
      }
    );
  }

  detach(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = undefined;
    }
  }

  addLog(entry: Omit<LogEntry, "id">): void {
    const logEntry: LogEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    };

    this.logs.push(logEntry);

    // FIFO eviction: remove oldest logs if we exceed the limit
    if (this.logs.length > this.maxLogs) {
      const excess = this.logs.length - this.maxLogs;
      this.logs.splice(0, excess);
    }
  }

  getLogs(
    page: number = 1,
    pageSize: number = 10,
    logType?: LogType
  ): PaginatedLogsResult {
    let filteredLogs = this.logs;

    // Filter by log type if specified
    if (logType) {
      filteredLogs = this.logs.filter((log) => log.type === logType);
    }

    // Reverse to get newest logs first
    filteredLogs = [...filteredLogs].reverse();

    const total = filteredLogs.length;
    const totalPages = Math.ceil(total / pageSize);
    const startIndex = (page - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedLogs = filteredLogs.slice(startIndex, endIndex);

    return {
      logs: paginatedLogs,
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
      },
    };
  }

  clear(): void {
    this.logs = [];
  }

  getCount(): number {
    return this.logs.length;
  }
}
