import type { ProtocolMapping } from "devtools-protocol/types/protocol-mapping.js";

export type CDPCommands = ProtocolMapping.Commands;

export type CDPCommand<T extends keyof CDPCommands> = {
  id: number;
  method: T;
  params: CDPCommands[T]["paramsType"][0];
};

export type CDPResponse<T extends keyof CDPCommands> = {
  id: number;
  result?: CDPCommands[T]["returnType"];
  error?: { code: number; message: string };
};

export type CDPEvents = ProtocolMapping.Events;

export type CDPEventParams<TEvent extends keyof CDPEvents> =
  CDPEvents[TEvent][0];
