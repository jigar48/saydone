// Draws the three documents. Every value is an ordinary text box, with a button beside it that plays the words it came from.
import { invoice } from "../invoice.ts";
import { emptyJob, type Currency, type Job, type Maybe, type Said, type Word } from "../types.ts";
import { clock, h } from "./dom.ts";
import { day, money, number, plain, unday } from "./format.ts";

export interface Page {
  words: Word[];
  busy: boolean;
  business: string;
  /** Marks the words in the note, and plays them when asked. */
  show: (s: Said<unknown>, play: boolean) => void;
  changed: () => void;
  save: (which: Sheet) => void;
}
export type Sheet = "report" | "tasks" | "invoice";
export const NAMES: Record<Sheet, string> = { report: "Job report", tasks: "Task list", invoice: "Draft invoice" };

interface Slot<T> {
  id: string;
  label: string;
  get: () => Maybe<T>;
  set: (v: Maybe<T>) => void;
  show?: (v: T) => string;
  read?: (s: string) => T | null;
  /** Long text gets a box that grows. */
  long?: boolean;
  quiet?: boolean;
  unit?: string;
}

/** Values that still need a person's eye. */
export function open(job: Job): Said<unknown>[] {
  const all: Maybe<unknown>[] = [job.customer, job.place, job.date, job.hours, job.rate, job.fixed, job.tax, job.currency];
  for (const x of [...job.work, ...job.problems]) all.push(x.text);
  for (const p of job.parts) all.push(p.name, p.qty, p.price);
  for (const f of job.fees) all.push(f.name, f.price);
  for (const t of job.tasks) all.push(t.text, t.who, t.due);
  return all.filter((s): s is Said<unknown> => Boolean(s?.check));
}

export function sheets(job: Job, page: Page): Record<Sheet, HTMLElement> {
  const text = (s: string) => s.trim() || null;

  function field<T>(s: Slot<T>): HTMLElement {
    const v = s.get(),
      shown = v ? (s.show ?? String)(v.value) : "",
      input = h(s.long ? "textarea" : "input", {
        id: s.id,
        value: shown,
        placeholder: "Not mentioned",
        readonly: page.busy,
        autocomplete: "off",
        spellcheck: "false",
        ...(s.long
          ? { rows: Math.max(1, Math.ceil(shown.length / 34)) }
          : { type: "text", inputmode: s.read === (number as unknown) ? "decimal" : undefined }),
        "aria-describedby": v?.check ? `${s.id}-ask` : undefined,
        onfocus: () => {
          const now = s.get();
          if (now?.said.length) page.show(now, false);
        },
        onchange: () => {
          const typed = (s.read ?? (text as unknown as (x: string) => T | null))(input.value);
          s.set(typed === null ? null : { value: typed, said: [], typed: true });
          page.changed();
        },
      });
    const from = v?.said[0] && page.words[v.said[0][0]],
      settle = (value: T) => () => {
        s.set({ value, said: v!.said, ...(value === v!.value ? {} : { typed: true }) });
        page.changed();
      };
    return h(
      "div",
      { class: `field${s.quiet ? " quiet-label" : ""}${v ? "" : " blank"}${v?.check ? " asks" : ""}` },
      h("label", { for: s.id }, s.label),
      h(
        "div",
        { class: "value" },
        input,
        s.unit && v ? h("span", { class: "unit" }, s.unit) : null,
        from
          ? h(
              "button",
              {
                class: "hear",
                type: "button",
                "aria-label": `Hear where “${shown}” came from`,
                title: "Hear these words",
                onclick: () => page.show(s.get()!, true),
              },
              clock(from.s),
            )
          : null,
        v?.typed ? h("span", { class: "typed" }, "typed") : null,
      ),
      v?.check && !page.busy
        ? h(
            "p",
            { class: "ask", id: `${s.id}-ask` },
            h("span", {}, v.check),
            " ",
            ...(v.options ?? []).map((o) => h("button", { type: "button", onclick: settle(o) }, (s.show ?? String)(o))),
            v.options?.length
              ? null
              : h("button", { type: "button", "aria-label": `${s.label} is right`, onclick: settle(v.value) }, "It's right"),
          )
        : null,
    );
  }
  const one = <K extends "customer" | "place" | "date" | "hours" | "rate" | "fixed" | "tax" | "currency">(
    k: K,
    at: Sheet,
    label: string,
    more: Partial<Slot<NonNullable<Job[K]>["value"]>> = {},
  ) =>
    field({
      id: `${at}-${k}`,
      label,
      get: () => job[k] as never,
      set: (v) => {
        job[k] = v as never;
      },
      ...more,
    } as Slot<NonNullable<Job[K]>["value"]>);
  const made = <T>(value: T): Said<T> => ({ value, said: [], typed: true });
  const add = (label: string, what: () => string) =>
    page.busy
      ? null
      : h(
          "button",
          {
            class: "add",
            type: "button",
            onclick: () => {
              const id = what();
              page.changed();
              setTimeout(() => document.getElementById(id)?.focus(), 20);
            },
          },
          label,
        );
  const drop = (name: string, list: unknown[], i: number) =>
    page.busy
      ? null
      : h(
          "button",
          {
            class: "drop",
            type: "button",
            "aria-label": `Remove ${name}`,
            title: "Remove",
            onclick: () => {
              list.splice(i, 1);
              page.changed();
            },
          },
          "×",
        );
  /** A list of sentences: work done, or problems found. */
  const lines = (title: string, k: "work" | "problems", more: string) =>
    h(
      "section",
      {},
      h("h3", {}, title),
      job[k].length ? null : h("p", { class: "none" }, "Not mentioned"),
      ...job[k].map((x, i) =>
        h(
          "div",
          { class: "line" },
          field({
            id: `report-${k}-${i}`,
            label: `${title} ${i + 1}`,
            quiet: true,
            long: true,
            get: () => x.text,
            set: (v) => {
              if (v) x.text = v;
              else job[k].splice(i, 1);
            },
          }),
          drop(x.text.value, job[k], i),
        ),
      ),
      add(more, () => `report-${k}-${job[k].push({ text: made("") }) - 1}`),
    );

  const count: Partial<Slot<number>> = { show: plain, read: number };
  const sheet = (kind: Sheet, ...kids: (Node | null)[]) =>
    h(
      "article",
      { class: `sheet ${kind}`, id: `sheet-${kind}`, "aria-label": NAMES[kind] },
      h(
        "header",
        {},
        h("h2", {}, NAMES[kind]),
        page.busy
          ? null
          : h(
              "button",
              {
                class: "link",
                type: "button",
                "aria-label": `Save the ${NAMES[kind].toLowerCase()} as a PDF`,
                onclick: () => page.save(kind),
              },
              "Save",
            ),
      ),
      ...kids,
    );

  const report = sheet(
    "report",
    one("customer", "report", "Customer"),
    one("place", "report", "Place"),
    one("date", "report", "Date", { show: day, read: (s) => (s.trim() ? unday(s) : null) }),
    one("hours", "report", "Hours", count),
    lines("Work done", "work", "Add work"),
    lines("Problems found", "problems", "Add a problem"),
    h(
      "section",
      {},
      h("h3", {}, "Parts used"),
      job.parts.length ? null : h("p", { class: "none" }, "Not mentioned"),
      ...job.parts.map((p, i) =>
        h(
          "div",
          { class: "line part" },
          field({
            id: `report-part-${i}`,
            label: `Part ${i + 1}`,
            quiet: true,
            get: () => p.name,
            set: (v) => {
              if (v) p.name = v;
              else job.parts.splice(i, 1);
            },
          }),
          field({
            id: `report-qty-${i}`,
            label: "How many",
            ...count,
            get: () => p.qty,
            set: (v) => {
              p.qty = v;
            },
          }),
          drop(p.name.value, job.parts, i),
        ),
      ),
      add("Add a part", () => `report-part-${job.parts.push({ name: made(""), qty: null, price: null, each: true }) - 1}`),
    ),
  );

  const tasks = sheet(
    "tasks",
    job.tasks.length ? null : h("p", { class: "none" }, "No tasks mentioned"),
    ...job.tasks.map((x, i) =>
      h(
        "div",
        { class: "task" },
        h(
          "div",
          { class: "line" },
          field({
            id: `tasks-text-${i}`,
            label: `Task ${i + 1}`,
            quiet: true,
            long: true,
            get: () => x.text,
            set: (v) => {
              if (v) x.text = v;
              else job.tasks.splice(i, 1);
            },
          }),
          drop(x.text.value, job.tasks, i),
        ),
        field({
          id: `tasks-who-${i}`,
          label: "Who",
          get: () => x.who,
          set: (v) => {
            x.who = v;
          },
        }),
        field({
          id: `tasks-due-${i}`,
          label: "By when",
          show: day,
          read: (s: string) => (s.trim() ? unday(s) : null),
          get: () => x.due,
          set: (v) => {
            x.due = v;
          },
        }),
      ),
    ),
    add("Add a task", () => `tasks-text-${job.tasks.push({ text: made(""), who: null, due: null }) - 1}`),
  );

  const sum = invoice(job),
    cur = job.currency?.value ?? null,
    cash: Partial<Slot<number>> = { show: (n) => n.toFixed(2), read: number },
    amount = (n: number | null) => h("output", { class: n === null ? "gap" : "" }, n === null ? "–" : money(n, cur));
  const labor = sum.lines.find((l) => l.kind === "labor"),
    partLines = sum.lines.filter((l) => l.kind === "part"),
    feeLines = sum.lines.filter((l) => l.kind === "fee");
  const choose = h(
    "select",
    {
      id: "invoice-currency",
      disabled: page.busy,
      onchange: () => {
        job.currency = choose.value ? made(choose.value as Currency) : null;
        page.changed();
      },
    },
    ...[
      ["", "Currency not mentioned"],
      ["GBP", "Pounds (£)"],
      ["USD", "Dollars ($)"],
      ["EUR", "Euros (€)"],
    ].map(([v, l]) => h("option", { value: v, selected: (cur ?? "") === v }, l)),
  );
  const gaps = sum.lines.filter((l) => l.amount === null).length;
  const business = h("input", {
    id: "invoice-from",
    type: "text",
    value: page.business,
    placeholder: "Your name or business",
    autocomplete: "organization",
    onchange: () => {
      page.business = business.value.trim();
      page.changed();
    },
  });
  const bill = sheet(
    "invoice",
    h("div", { class: "field" }, h("label", { for: "invoice-from" }, "From"), h("div", { class: "value" }, business)),
    one("customer", "invoice", "To"),
    h("div", { class: "field" }, h("label", { for: "invoice-currency" }, "Currency"), h("div", { class: "value" }, choose)),
    h(
      "section",
      {},
      h("div", { class: "head" }, h("h3", {}, "Labor"), labor ? amount(labor.amount) : amount(null)),
      h(
        "div",
        { class: "trio" },
        one("hours", "invoice", "Hours", count),
        one("rate", "invoice", "Price per hour", cash),
        one("fixed", "invoice", "Or a fixed price", cash),
      ),
    ),
    h(
      "section",
      {},
      h("h3", {}, "Parts"),
      job.parts.length ? null : h("p", { class: "none" }, "Not mentioned"),
      ...job.parts.map((p, i) =>
        h(
          "div",
          { class: "row" },
          h(
            "div",
            { class: "head" },
            field({
              id: `invoice-part-${i}`,
              label: `Part ${i + 1}`,
              quiet: true,
              get: () => p.name,
              set: (v) => {
                if (v) p.name = v;
                else job.parts.splice(i, 1);
              },
            }),
            amount(partLines[i]!.amount),
            drop(p.name.value, job.parts, i),
          ),
          h(
            "div",
            { class: "trio" },
            field({
              id: `invoice-qty-${i}`,
              label: "How many",
              ...count,
              get: () => p.qty,
              set: (v) => {
                p.qty = v;
              },
            }),
            field({
              id: `invoice-price-${i}`,
              label: "Price",
              ...cash,
              get: () => p.price,
              set: (v) => {
                p.price = v;
              },
            }),
            h(
              "div",
              { class: "field" },
              h("label", { for: `invoice-each-${i}` }, "Price is"),
              h(
                "div",
                { class: "value" },
                h(
                  "select",
                  {
                    id: `invoice-each-${i}`,
                    disabled: page.busy,
                    onchange: (e: Event) => {
                      p.each = (e.target as HTMLSelectElement).value === "each";
                      page.changed();
                    },
                  },
                  h("option", { value: "each", selected: p.each }, "for each"),
                  h("option", { value: "all", selected: !p.each }, "for all"),
                ),
              ),
            ),
          ),
        ),
      ),
      add("Add a part", () => `invoice-part-${job.parts.push({ name: made(""), qty: null, price: null, each: true }) - 1}`),
    ),
    h(
      "section",
      {},
      h("h3", {}, "Other charges"),
      ...job.fees.map((f, i) =>
        h(
          "div",
          { class: "row" },
          h(
            "div",
            { class: "head" },
            field({
              id: `invoice-fee-${i}`,
              label: `Charge ${i + 1}`,
              quiet: true,
              get: () => f.name,
              set: (v) => {
                if (v) f.name = v;
                else job.fees.splice(i, 1);
              },
            }),
            amount(feeLines[i]!.amount),
            drop(f.name.value, job.fees, i),
          ),
          h(
            "div",
            { class: "trio" },
            field({
              id: `invoice-feeprice-${i}`,
              label: "Price",
              ...cash,
              get: () => f.price,
              set: (v) => {
                f.price = v;
              },
            }),
          ),
        ),
      ),
      add("Add a charge", () => `invoice-fee-${job.fees.push({ name: made(""), price: null }) - 1}`),
    ),
    h(
      "section",
      { class: "sum" },
      h("div", { class: "head" }, h("span", {}, "Subtotal"), amount(sum.empty ? null : sum.subtotal)),
      h("div", { class: "head" }, one("tax", "invoice", "Tax %", count), amount(sum.tax)),
      h(
        "div",
        { class: "head total" },
        h("span", {}, sum.complete || sum.empty ? "Total" : "Total so far"),
        amount(sum.empty ? null : sum.total),
      ),
      gaps && !sum.empty ? h("p", { class: "gap-note" }, `${gaps} ${gaps === 1 ? "line has" : "lines have"} no price yet.`) : null,
    ),
  );
  return { report, tasks, invoice: bill };
}
export const blank = emptyJob;
