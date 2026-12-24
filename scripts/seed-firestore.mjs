import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const source = await readFile(new URL("../js/data.js", import.meta.url), "utf8");
const context = vm.createContext({ Date, Math });
vm.runInContext(`${source}\nglobalThis.__seedJobs = seedJobs();`, context, { timeout: 10_000 });

const app = initializeApp({
  credential: applicationDefault(),
  projectId: "ld-steel-job"
});
const db = getFirestore(app);
const jobs = context.__seedJobs;

for (let offset = 0; offset < jobs.length; offset += 400) {
  const batch = db.batch();
  for (const job of jobs.slice(offset, offset + 400)) {
    batch.set(db.collection("jobs").doc(String(job.id)), {
      ...job,
      ownerUid: "seed",
      seeded: true
    }, { merge: true });
  }
  await batch.commit();
}

console.log(`Seeded ${jobs.length} public starter jobs into Firestore.`);
