export interface Parameter {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  initial: number;
}
export interface LabDefinition {
  id: string;
  title: string;
  lessonId: string;
  objectives: string[];
  assumptions: string[];
  variant: 'vector' | 'sum' | 'determinant' | 'affine' | 'quadratic';
  parameters: Parameter[];
  explanation: string;
  skill: string;
  challenge: { question: string; correction: string };
}
export type Values = Record<string, number>;
export type Point = readonly [number, number];
export interface Measure {
  label: string;
  value: string;
}
export interface LabResult {
  curves: { points: Point[]; label: string }[];
  segments: { from: Point; to: Point; label: string; arrow?: boolean; projection?: boolean }[];
  handles: { key: 'A' | 'B'; label: string; point: Point }[];
  measures: Measure[];
}
