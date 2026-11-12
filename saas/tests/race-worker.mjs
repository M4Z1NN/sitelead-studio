import { parentPort, workerData } from 'node:worker_threads';
import { openDatabase, transaction } from '../src/database.mjs';

const { file, org, id, unitId, customerId, professionalId, serviceId, shared } = workerData;
const db = openDatabase(file);
parentPort.postMessage('ready');
Atomics.wait(new Int32Array(shared), 0, 0, 10000);
try {
  transaction(db, () => db.prepare(`INSERT INTO appointments(organization_id,id,unit_id,customer_id,professional_id,service_id,
    start_at,end_at,occupied_start,occupied_end,price_cents,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,'confirmed')`).run(
    org, id, unitId, customerId, professionalId, serviceId, 1000, 2000, 1000, 2000, 5000));
  parentPort.postMessage('created');
} catch (error) {
  parentPort.postMessage(error.message.includes('appointment_conflict') ? 'appointment_conflict' : 'unexpected_error');
} finally { db.close(); }
