import type { ToolCallRecord } from './types.ts';
import { createId } from './utils.ts';
import { redactSensitiveText } from './privacy.ts';

export interface ToolDefinition {
  name: string;
  description: string;
  /** Argument names that must be present (non-empty) before execution. */
  requiredArgs?: string[];
  execute: (argumentsValue: Record<string, unknown>) => Promise<unknown> | unknown;
}

function isPlainArguments(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export class ToolDispatcher {
  private readonly tools = new Map<string, ToolDefinition>();

  register(tool: ToolDefinition): void {
    this.tools.set(tool.name, tool);
  }

  list(): Pick<ToolDefinition, 'name' | 'description'>[] {
    return [...this.tools.values()].map(({ name, description }) => ({ name, description }));
  }

  async dispatch(call: Pick<ToolCallRecord, 'name' | 'arguments'>): Promise<ToolCallRecord> {
    const tool = this.tools.get(call.name);
    const record: ToolCallRecord = {
      id: createId('tool-call'),
      name: call.name,
      arguments: call.arguments,
      status: 'pending',
    };
    if (!tool) return { ...record, status: 'failed', result: { error: 'Tool is not registered.' } };

    if (!isPlainArguments(call.arguments)) {
      return {
        ...record,
        status: 'failed',
        result: { error: `Invalid arguments for tool "${call.name}": expected an object.` },
      };
    }
    const missing = (tool.requiredArgs ?? []).filter(
      (arg) => call.arguments?.[arg] === undefined || call.arguments[arg] === '',
    );
    if (missing.length > 0) {
      return {
        ...record,
        status: 'failed',
        result: { error: `Missing required argument(s): ${missing.join(', ')}.` },
      };
    }

    try {
      const result = await tool.execute(call.arguments);
      return { ...record, status: 'completed', result };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { ...record, status: 'failed', result: { error: `Tool execution failed: ${redactSensitiveText(message)}` } };
    }
  }
}

export const toolDispatcher = new ToolDispatcher();
