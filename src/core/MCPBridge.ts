export type ToolHandler = (params: unknown) => Promise<unknown> | unknown;

export class MCPBridge {
  private tools = new Map<string, ToolHandler>();

  registerTool(name: string, handler: ToolHandler) {
    this.tools.set(name, handler);
  }

  async execute(name: string, params: unknown) {
    const handler = this.tools.get(name);
    if (!handler) {
      throw new Error(`Unknown tool: ${name}`);
    }

    return handler(params);
  }

  listTools() {
    return Array.from(this.tools.keys()).map((name) => ({
      name,
      protocol: 'mcp-v1',
    }));
  }
}
