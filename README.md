[![MseeP.ai Security Assessment Badge](https://mseep.net/pr/v3ron-react-native-devtools-mcp-badge.png)](https://mseep.ai/app/v3ron-react-native-devtools-mcp)

# React Native DevTools MCP Server

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

A Model Context Protocol (MCP) server that bridges React Native DevTools, enabling AI assistants to debug, profile, and inspect React Native applications through a standardized protocol.

> ⚠️ **WORK IN PROGRESS** - This project is highly experimental and not recommended for production use. APIs may change without notice.

## Overview

This MCP server acts as an intermediary between AI assistants and React Native DevTools. It understands the Chrome DevTools Protocol (CDP) used by React Native DevTools and mimics the DevTools interface to provide insights into:

- Component structure and hierarchy
- Rendering performance metrics
- JavaScript execution and debugging
- Network requests and storage
- Real-time logging and error tracking

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Author

[Szymon Chmal](https://github.com/v3ron)
