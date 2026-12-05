import { MongoClient } from "mongodb";

const client = new MongoClient("mongodb://127.0.0.1:27841/?directConnection=true");
try {
  await client.connect();
  const admin = client.db("admin");
  try {
    await admin.command({
      replSetInitiate: { _id: "internbloom-local", members: [{ _id: 0, host: "127.0.0.1:27841" }] },
    });
  } catch (error) {
    if (error.codeName !== "AlreadyInitialized") throw error;
  }
  for (let attempt = 0; attempt < 30; attempt++) {
    const hello = await admin.command({ hello: 1 });
    if (hello.isWritablePrimary && hello.setName === "internbloom-local") {
      console.log("InternBloom local replica set is writable.");
      process.exitCode = 0;
      break;
    }
    if (attempt === 29) throw new Error("The expected local replica set did not become writable.");
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
} finally {
  await client.close();
}
