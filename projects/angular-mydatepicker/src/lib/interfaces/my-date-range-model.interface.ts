import {IMyDate} from "./my-date.interface";

export interface IMyDateRangeModel {
  beginDate?: IMyDate;
  /** Javascript Date at LOCAL midnight of the begin calendar date - timezone-dependent. */
  beginJsDate?: Date;
  /** Epoch seconds of LOCAL midnight of the begin calendar date - timezone-dependent. */
  beginEpoc?: number;
  endDate?: IMyDate;
  /** Javascript Date at LOCAL midnight of the end calendar date - timezone-dependent. */
  endJsDate?: Date;
  /** Epoch seconds of LOCAL midnight of the end calendar date - timezone-dependent. */
  endEpoc?: number;
  formatted?: string;
}
