import { CreateTableCommand, DescribeTableCommand, DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import type { Msg, SessionStore } from "./types";

const TABLE = process.env.AGENT_SESSIONS_TABLE ?? "agent_sessions";

export class DynamoStore implements SessionStore {
  private raw = new DynamoDBClient({ endpoint: process.env.DYNAMODB_ENDPOINT || undefined });
  private doc = DynamoDBDocumentClient.from(this.raw);

  /** Local DynamoDB starts empty; on AWS Terraform owns the table. */
  async ensureTable() {
    try {
      await this.raw.send(new DescribeTableCommand({ TableName: TABLE }));
    } catch {
      await this.raw.send(
        new CreateTableCommand({
          TableName: TABLE,
          BillingMode: "PAY_PER_REQUEST",
          AttributeDefinitions: [{ AttributeName: "session_id", AttributeType: "S" }],
          KeySchema: [{ AttributeName: "session_id", KeyType: "HASH" }],
        }),
      );
    }
  }

  async load(sessionId: string): Promise<Msg[]> {
    const res = await this.doc.send(new GetCommand({ TableName: TABLE, Key: { session_id: sessionId } }));
    return res.Item ? (JSON.parse(res.Item.messages) as Msg[]) : [];
  }

  async save(sessionId: string, messages: Msg[]) {
    await this.doc.send(
      new PutCommand({
        TableName: TABLE,
        Item: { session_id: sessionId, messages: JSON.stringify(messages), updated_at: new Date().toISOString() },
      }),
    );
  }
}

export class MemoryStore implements SessionStore {
  data = new Map<string, Msg[]>();
  async load(id: string) {
    return this.data.get(id) ?? [];
  }
  async save(id: string, messages: Msg[]) {
    this.data.set(id, messages);
  }
}
