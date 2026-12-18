import {IMyDate} from "./my-date.interface";

export interface IMySingleDateModel {
  date?: IMyDate;
  /** Javascript Date at LOCAL midnight of the calendar date - timezone-dependent. */
  jsDate?: Date;
  formatted?: string;
  /** Epoch seconds of LOCAL midnight of the calendar date - the same IMyDate yields different values in different timezones. */
  epoc?: number;
}
