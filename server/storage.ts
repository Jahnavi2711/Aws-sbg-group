import fs from "node:fs/promises";
import path from "node:path";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { DEFAULT_UNIVERSE_DB } from "./data/seed.js";
import type { UniverseDatabase } from "./types.js";

const DATA_DIR = path.join(process.cwd(), "server", "data");
const LOCAL_DB_PATH = path.join(DATA_DIR, "universe.json");

let writeChain: Promise<void> = Promise.resolve();
let dynamoDocClient: DynamoDBDocumentClient | null = null;

function getDynamoClient(): DynamoDBDocumentClient {
  if (!dynamoDocClient) {
    const client = new DynamoDBClient({
      region: process.env.AWS_REGION || "ap-south-1",
    });
    dynamoDocClient = DynamoDBDocumentClient.from(client);
  }
  return dynamoDocClient;
}

function isDynamoMode(): boolean {
  return process.env.STORAGE_PROVIDER === "dynamodb";
}

export async function readDatabase(): Promise<UniverseDatabase> {
  if (isDynamoMode()) {
    const tableName = process.env.DYNAMODB_TABLE_NAME || "aws-builders-universe-content";
    const doc = getDynamoClient();
    const res = await doc.send(
      new GetCommand({
        TableName: tableName,
        Key: { pk: "UNIVERSE", sk: "STATE_V1" },
      })
    );
    if (res.Item?.payload) {
      return res.Item.payload as UniverseDatabase;
    }
    const seeded = structuredClone(DEFAULT_UNIVERSE_DB);
    await writeDatabase(seeded);
    return seeded;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf-8");
    return JSON.parse(raw) as UniverseDatabase;
  } catch {
    const seeded = structuredClone(DEFAULT_UNIVERSE_DB);
    await writeDatabase(seeded);
    return seeded;
  }
}

export async function writeDatabase(nextDb: UniverseDatabase): Promise<void> {
  if (isDynamoMode()) {
    const tableName = process.env.DYNAMODB_TABLE_NAME || "aws-builders-universe-content";
    const doc = getDynamoClient();
    await doc.send(
      new PutCommand({
        TableName: tableName,
        Item: {
          pk: "UNIVERSE",
          sk: "STATE_V1",
          updatedAt: new Date().toISOString(),
          payload: nextDb,
        },
      })
    );
    return;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpPath = `${LOCAL_DB_PATH}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(nextDb, null, 2), "utf-8");
  await fs.rename(tmpPath, LOCAL_DB_PATH);
}

export function mutateDatabase<T>(mutator: (db: UniverseDatabase) => T | Promise<T>): Promise<T> {
  const task = writeChain.then(async () => {
    const db = await readDatabase();
    const result = await mutator(db);
    await writeDatabase(db);
    return result;
  });
  writeChain = task.then(
    () => undefined,
    () => undefined
  );
  return task;
}
