/**
 * A calendar date - no time and no timezone. The library builds dates in the
 * runtime's local calendar (local midnight), so derived values such as
 * IMySingleDateModel.epoc / IMySingleDateModel.jsDate are timezone-dependent by design.
 */
export interface IMyDate {
  year: number;
  month: number;
  day: number;
}
