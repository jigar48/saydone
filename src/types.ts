/** One heard word: text, start and end in seconds, and how sure the speech model was (0 to 1). */
export interface Word {
  t: string;
  s: number;
  e: number;
  p: number;
}
/** A run of words, from the first to the last, by position in the note. */
export type Span = [number, number];
/** A value with the words it came from. `check` says why a person should look at it. */
export interface Said<T> {
  value: T;
  said: Span[];
  check?: string;
  options?: T[];
  typed?: boolean;
}
export type Maybe<T> = Said<T> | null;
export interface Item {
  text: Said<string>;
}
export interface Part {
  name: Said<string>;
  qty: Maybe<number>;
  price: Maybe<number>;
  each: boolean;
}
export interface Fee {
  name: Said<string>;
  price: Maybe<number>;
}
export interface Task {
  text: Said<string>;
  who: Maybe<string>;
  due: Maybe<string>;
}
export type Currency = "GBP" | "USD" | "EUR";
export interface Job {
  customer: Maybe<string>;
  place: Maybe<string>;
  date: Maybe<string>;
  hours: Maybe<number>;
  work: Item[];
  problems: Item[];
  parts: Part[];
  tasks: Task[];
  rate: Maybe<number>;
  fixed: Maybe<number>;
  fees: Fee[];
  tax: Maybe<number>;
  currency: Maybe<Currency>;
}
export const emptyJob = (): Job => ({
  customer: null,
  place: null,
  date: null,
  hours: null,
  work: [],
  problems: [],
  parts: [],
  tasks: [],
  rate: null,
  fixed: null,
  fees: [],
  tax: null,
  currency: null,
});
