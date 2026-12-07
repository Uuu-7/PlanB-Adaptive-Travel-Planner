export type Constraint = "Flexible" | "Preferred" | "Locked";
export interface Segment {
  id: string;
  city: string;
  arrival: string;
  departure: string;
  constraint: Constraint;
}
export interface FixedEvent {
  id: string;
  name: string;
  date: string;
  segmentId: string;
}
export interface Journey {
  id: string;
  name: string;
  start: string;
  end: string;
  reference: string;
  demo: boolean;
  pace: string;
  interests: string[];
  minimum: number;
  segments: Segment[];
  events: FixedEvent[];
  revision: number;
}
export interface Request {
  segmentId: string;
  action: "extend" | "shorten" | "skip";
  nights: number;
  pace?: string;
}
export interface Plan {
  id: string;
  name: string;
  strategy: string;
  segments: Segment[];
  warnings: string[];
  benefits: string;
  sourceRevision: number;
}
export interface Saved {
  version: 1;
  journey: Journey;
  undo: Journey | null;
}
