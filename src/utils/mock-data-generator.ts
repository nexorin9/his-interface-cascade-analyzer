import * as fs from 'fs';

export interface MockDataConfig {
  numEvents: number;
  seed: number;
  format: 'json' | 'csv';
  errorRate: number;
}

const INTERFACE_NAMES = [
  'HIS.PACS.Reading',
  'HIS.LIS.Result',
  'HIS.EMR.Record',
  'HIS.Pharmacy.Dispense',
  'HIS.Register.Center',
  'HIS.Billing.Invoice',
  'HIS.Schedule.Operating',
  'HIS.Blood.Bank.Query',
  'HIS.Radiology.Order',
  'HIS.Laboratory.Order',
  'HIS.Admission.Discharge',
  'HIS.Nursing.Record',
  'HIS.ICU.Monitor',
  'HIS.Operating.Anesthesia',
  'HIS.Consultation.Request',
  'HIS.Referral.Network',
  'HIS.Insurance.Verify',
  'HIS.Stock.Inventory',
  'HIS.Quality.Control',
  'HIS.Report.Center'
];

export function generateMockData(config: MockDataConfig): string {
  const { numEvents, seed, format, errorRate } = config;
  const random = createRandom(seed);

  const events: Array<{
    timestamp: string;
    source_interface: string;
    target_interface: string;
    status: string;
    response_time_ms: number;
    error_code?: string;
  }> = [];

  // Build a somewhat realistic dependency structure
  const interfacePairs: Array<[string, string]> = [];
  for (let i = 0; i < INTERFACE_NAMES.length; i++) {
    for (let j = i + 1; j < Math.min(i + 4, INTERFACE_NAMES.length); j++) {
      if (random() < 0.6) {
        interfacePairs.push([INTERFACE_NAMES[i], INTERFACE_NAMES[j]]);
      }
    }
  }

  if (interfacePairs.length === 0) {
    // Fallback if no pairs generated
    interfacePairs.push([INTERFACE_NAMES[0], INTERFACE_NAMES[1]]);
  }

  const baseTime = new Date('2024-01-15T08:00:00');

  for (let i = 0; i < numEvents; i++) {
    const pairIndex = Math.floor(random() * interfacePairs.length);
    const [source, target] = interfacePairs[pairIndex];

    const statusRoll = random();
    let status: string;
    let errorCode: string | undefined;

    if (statusRoll < errorRate) {
      status = 'error';
      errorCode = `E${String(Math.floor(random() * 900) + 100)}`;
    } else if (statusRoll < errorRate + 0.05) {
      status = 'timeout';
    } else {
      status = 'success';
    }

    const responseTime = status === 'success'
      ? Math.floor(random() * 500) + 20
      : Math.floor(random() * 2000) + 1000;

    const timestamp = new Date(baseTime.getTime() + i * 60000 + Math.floor(random() * 30000));

    events.push({
      timestamp: timestamp.toISOString().replace('T', ' ').substring(0, 19),
      source_interface: source,
      target_interface: target,
      status,
      response_time_ms: responseTime,
      error_code: errorCode
    });
  }

  if (format === 'csv') {
    const header = 'timestamp,source_interface,target_interface,status,response_time_ms,error_code';
    const rows = events.map(e =>
      `${e.timestamp},${e.source_interface},${e.target_interface},${e.status},${e.response_time_ms},${e.error_code || ''}`
    );
    return [header, ...rows].join('\n');
  }

  return JSON.stringify(events, null, 2);
}

// Simple seeded random number generator (Mulberry32)
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}