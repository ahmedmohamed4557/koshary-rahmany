import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI!;
let client: MongoClient;

export default async function handler(req, res) {
  if (!client) {
    client = new MongoClient(uri);
    await client.connect();
  }

  const db = client.db("test"); // غير اسم الداتابيز لو مختلف

  if (req.method === "POST") {
    const { email, password } = req.body;

    const user = await db.collection("users").findOne({ email });

    if (!user || user.password !== password) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    return res.status(200).json({ message: "Login success", user });
  }

  res.status(405).json({ message: "Method not allowed" });
}