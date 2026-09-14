import type { SatyapanRepository } from './repository';
import { MockRepository } from './mock-repository';
import { LiveRepository } from './live-repository';

export type DataMode = 'demo' | 'live';

export const DATA_MODE: DataMode =
  (process.env.NEXT_PUBLIC_DATA_MODE as DataMode | undefined) ?? 'demo';

/**
 * The single switch. `demo` runs the seeded universe with no backend at all;
 * `live` talks to the real API and SSE endpoint. No screen above this line
 * knows or cares which one answered.
 */
export const repository: SatyapanRepository =
  DATA_MODE === 'live' ? new LiveRepository() : new MockRepository();

export type { SatyapanRepository, DecisionInput } from './repository';
export { RepositoryError } from './repository';
