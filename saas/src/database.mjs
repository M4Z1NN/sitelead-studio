import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

// Banco próprio do SaaS. Nunca abrir o banco ou o diretório de credenciais Electron.
export function openDatabase(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
  const version = db.prepare('PRAGMA user_version').get().user_version;
  if (version > 6) { db.close(); throw new Error('Versão de banco não suportada.'); }
  if (version === 0) {
    db.exec(`BEGIN IMMEDIATE;
      CREATE TABLE users (
        id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
        active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1))
      ) STRICT;
      CREATE TABLE organizations (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, segment TEXT NOT NULL,
        timezone TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1))
      ) STRICT;
      CREATE TABLE memberships (
        organization_id TEXT NOT NULL REFERENCES organizations(id),
        user_id TEXT NOT NULL REFERENCES users(id),
        role TEXT NOT NULL CHECK(role IN ('owner','manager','receptionist','professional','finance')),
        active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
        PRIMARY KEY(organization_id,user_id)
      ) STRICT;
      CREATE TABLE sessions (
        token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires_at INTEGER NOT NULL
      ) STRICT;
      CREATE INDEX sessions_user ON sessions(user_id);
      CREATE INDEX sessions_expiry ON sessions(expires_at);
      CREATE TABLE units (
        organization_id TEXT NOT NULL REFERENCES organizations(id), id TEXT NOT NULL,
        name TEXT NOT NULL, PRIMARY KEY(organization_id,id)
      ) STRICT;
      CREATE TABLE customers (
        organization_id TEXT NOT NULL REFERENCES organizations(id), id TEXT NOT NULL,
        name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', PRIMARY KEY(organization_id,id)
      ) STRICT;
      CREATE TABLE services (
        organization_id TEXT NOT NULL REFERENCES organizations(id), id TEXT NOT NULL, name TEXT NOT NULL,
        duration_minutes INTEGER NOT NULL CHECK(duration_minutes BETWEEN 5 AND 480),
        preparation_minutes INTEGER NOT NULL CHECK(preparation_minutes BETWEEN 0 AND 120),
        cleanup_minutes INTEGER NOT NULL CHECK(cleanup_minutes BETWEEN 0 AND 120),
        price_cents INTEGER NOT NULL CHECK(price_cents BETWEEN 0 AND 100000000),
        PRIMARY KEY(organization_id,id)
      ) STRICT;
      CREATE TABLE professionals (
        organization_id TEXT NOT NULL REFERENCES organizations(id), id TEXT NOT NULL,
        unit_id TEXT NOT NULL, name TEXT NOT NULL, hours TEXT NOT NULL CHECK(json_valid(hours)),
        PRIMARY KEY(organization_id,id),
        FOREIGN KEY(organization_id,unit_id) REFERENCES units(organization_id,id)
      ) STRICT;
      CREATE TABLE professional_services (
        organization_id TEXT NOT NULL, professional_id TEXT NOT NULL, service_id TEXT NOT NULL,
        PRIMARY KEY(organization_id,professional_id,service_id),
        FOREIGN KEY(organization_id,professional_id) REFERENCES professionals(organization_id,id),
        FOREIGN KEY(organization_id,service_id) REFERENCES services(organization_id,id)
      ) STRICT;
      CREATE TABLE appointments (
        organization_id TEXT NOT NULL REFERENCES organizations(id), id TEXT NOT NULL,
        unit_id TEXT NOT NULL, customer_id TEXT NOT NULL, professional_id TEXT NOT NULL, service_id TEXT NOT NULL,
        start_at INTEGER NOT NULL, end_at INTEGER NOT NULL CHECK(end_at>start_at),
        occupied_start INTEGER NOT NULL CHECK(occupied_start<=start_at),
        occupied_end INTEGER NOT NULL CHECK(occupied_end>=end_at),
        price_cents INTEGER NOT NULL CHECK(price_cents>=0),
        status TEXT NOT NULL CHECK(status IN ('confirmed','cancelled')),
        version INTEGER NOT NULL DEFAULT 1 CHECK(version>0), PRIMARY KEY(organization_id,id),
        FOREIGN KEY(organization_id,unit_id) REFERENCES units(organization_id,id),
        FOREIGN KEY(organization_id,customer_id) REFERENCES customers(organization_id,id),
        FOREIGN KEY(organization_id,professional_id) REFERENCES professionals(organization_id,id),
        FOREIGN KEY(organization_id,service_id) REFERENCES services(organization_id,id),
        FOREIGN KEY(organization_id,professional_id,service_id)
          REFERENCES professional_services(organization_id,professional_id,service_id)
      ) STRICT;
      CREATE INDEX appointments_schedule ON appointments(organization_id,professional_id,occupied_start,occupied_end)
        WHERE status='confirmed';
      CREATE TRIGGER appointments_unit_insert BEFORE INSERT ON appointments
      WHEN NOT EXISTS(SELECT 1 FROM professionals WHERE organization_id=NEW.organization_id AND id=NEW.professional_id AND unit_id=NEW.unit_id)
      BEGIN SELECT RAISE(ABORT,'professional_unit_mismatch'); END;
      CREATE TRIGGER appointments_unit_update BEFORE UPDATE ON appointments
      WHEN NOT EXISTS(SELECT 1 FROM professionals WHERE organization_id=NEW.organization_id AND id=NEW.professional_id AND unit_id=NEW.unit_id)
      BEGIN SELECT RAISE(ABORT,'professional_unit_mismatch'); END;
      CREATE TRIGGER appointments_overlap_insert BEFORE INSERT ON appointments
      WHEN NEW.status='confirmed' AND EXISTS(
        SELECT 1 FROM appointments WHERE organization_id=NEW.organization_id AND professional_id=NEW.professional_id
        AND status='confirmed' AND occupied_start<NEW.occupied_end AND occupied_end>NEW.occupied_start)
      BEGIN SELECT RAISE(ABORT,'appointment_conflict'); END;
      CREATE TRIGGER appointments_overlap_update BEFORE UPDATE ON appointments
      WHEN NEW.status='confirmed' AND EXISTS(
        SELECT 1 FROM appointments WHERE organization_id=NEW.organization_id AND professional_id=NEW.professional_id
        AND id<>NEW.id AND status='confirmed' AND occupied_start<NEW.occupied_end AND occupied_end>NEW.occupied_start)
      BEGIN SELECT RAISE(ABORT,'appointment_conflict'); END;
      CREATE TABLE audit_logs (
        id TEXT PRIMARY KEY, organization_id TEXT NOT NULL REFERENCES organizations(id),
        actor_id TEXT NOT NULL REFERENCES users(id), action TEXT NOT NULL, entity_id TEXT NOT NULL,
        created_at INTEGER NOT NULL, metadata TEXT NOT NULL CHECK(json_valid(metadata))
      ) STRICT;
      CREATE INDEX audit_organization ON audit_logs(organization_id,created_at);
      PRAGMA user_version=1;
      COMMIT;`);
  }
  transaction(db, () => {
    if (db.prepare('PRAGMA user_version').get().user_version >= 2) return;
    db.exec(`CREATE TABLE cash_entries (
      organization_id TEXT NOT NULL REFERENCES organizations(id), id TEXT NOT NULL,
      appointment_id TEXT, description TEXT NOT NULL,
      direction TEXT NOT NULL CHECK(direction IN ('income','expense')),
      amount_cents INTEGER NOT NULL CHECK(amount_cents >= 0),
      posted_at INTEGER NOT NULL,
      PRIMARY KEY(organization_id,id), UNIQUE(organization_id,appointment_id),
      FOREIGN KEY(organization_id,appointment_id) REFERENCES appointments(organization_id,id),
      CHECK(appointment_id IS NULL OR direction='income')
    ) STRICT;
    CREATE INDEX cash_entries_period ON cash_entries(organization_id,posted_at);
    PRAGMA user_version=2;`);
  });
  transaction(db, () => {
    if (db.prepare('PRAGMA user_version').get().user_version >= 3) return;
    db.exec(`CREATE TABLE support_tickets (
      organization_id TEXT NOT NULL REFERENCES organizations(id), id TEXT NOT NULL,
      subject TEXT NOT NULL, description TEXT NOT NULL, created_at INTEGER NOT NULL,
      closed_at INTEGER, author_id TEXT NOT NULL REFERENCES users(id),
      PRIMARY KEY(organization_id,id)
    ) STRICT;
    CREATE INDEX support_tickets_date ON support_tickets(organization_id,created_at);
    CREATE TABLE support_messages (
      organization_id TEXT NOT NULL, ticket_id TEXT NOT NULL, id TEXT NOT NULL,
      message TEXT NOT NULL, posted_at INTEGER NOT NULL, author_id TEXT NOT NULL REFERENCES users(id),
      PRIMARY KEY(organization_id,ticket_id,id),
      FOREIGN KEY(organization_id,ticket_id) REFERENCES support_tickets(organization_id,id)
    ) STRICT;
    PRAGMA user_version=3;`);
  });
  transaction(db, () => {
    if (db.prepare('PRAGMA user_version').get().user_version >= 4) return;
    db.exec(`CREATE TABLE stock_receipts (
      organization_id TEXT NOT NULL REFERENCES organizations(id), id TEXT NOT NULL,
      unit_id TEXT NOT NULL, supplier TEXT NOT NULL, nfe_key TEXT, received_at INTEGER NOT NULL,
      actor_id TEXT NOT NULL REFERENCES users(id), request_hash TEXT NOT NULL,
      PRIMARY KEY(organization_id,id), UNIQUE(organization_id,nfe_key),
      FOREIGN KEY(organization_id,unit_id) REFERENCES units(organization_id,id)
    ) STRICT;
    CREATE INDEX stock_receipts_date ON stock_receipts(organization_id,received_at DESC,id);
    CREATE TABLE stock_receipt_items (
      organization_id TEXT NOT NULL, receipt_id TEXT NOT NULL, line INTEGER NOT NULL,
      code TEXT NOT NULL, name TEXT NOT NULL, measure TEXT NOT NULL,
      quantity_scaled INTEGER NOT NULL CHECK(quantity_scaled BETWEEN 1 AND 99999999999999),
      unit_cost TEXT,
      PRIMARY KEY(organization_id,receipt_id,line),
      FOREIGN KEY(organization_id,receipt_id) REFERENCES stock_receipts(organization_id,id)
    ) STRICT;
    PRAGMA user_version=4;`);
  });
  transaction(db, () => {
    if (db.prepare('PRAGMA user_version').get().user_version >= 5) return;
    db.exec(`ALTER TABLE appointments ADD COLUMN completed_at INTEGER;
    UPDATE appointments AS a SET completed_at=(
      SELECT c.posted_at FROM cash_entries c WHERE c.organization_id=a.organization_id AND c.appointment_id=a.id
    );
    CREATE TABLE team_payments (
      organization_id TEXT NOT NULL, id TEXT NOT NULL, professional_id TEXT NOT NULL,
      PRIMARY KEY(organization_id,id),
      FOREIGN KEY(organization_id,id) REFERENCES cash_entries(organization_id,id),
      FOREIGN KEY(organization_id,professional_id) REFERENCES professionals(organization_id,id)
    ) STRICT;
    PRAGMA user_version=5;`);
  });
  transaction(db, () => {
    if (db.prepare('PRAGMA user_version').get().user_version >= 6) return;
    db.exec('ALTER TABLE professional_services ADD COLUMN active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)); PRAGMA user_version=6;');
  });
  return db;
}

export function transaction(db, work) {
  db.exec('BEGIN IMMEDIATE');
  try { const result = work(); db.exec('COMMIT'); return result; }
  catch (error) { db.exec('ROLLBACK'); throw error; }
}
