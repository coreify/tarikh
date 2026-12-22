import type {
  ForwardRefExoticComponent,
  ReactElement,
  RefAttributes
} from "react";
import { createElement, forwardRef } from "react";
import { format as formatDate, formatExpandedYear } from "../core/format";
import { fromNow } from "../core/relative";
import { isDateOnlyInput, toDate } from "../core/utils";
import type { DateInput } from "../types";
import type {
  BanglaDateProps,
  HijriDateProps,
  RelativeTimeProps,
  TarikhProps
} from "../types/react";

function dateTimeAttribute(value: DateInput): string {
  const date = toDate(value);
  if (!isDateOnlyInput(value)) return date.toISOString();

  const year = formatExpandedYear(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export type {
  BanglaDateProps,
  HijriDateProps,
  RelativeTimeProps,
  TarikhProps
} from "../types/react";

type TarikhCompoundComponent = ForwardRefExoticComponent<
  TarikhProps & RefAttributes<HTMLTimeElement>
> & {
  Relative: typeof RelativeTimeComponent;
  Bangla: typeof BanglaDateComponent;
  Hijri: typeof HijriDateComponent;
};

export const Tarikh = forwardRef<HTMLTimeElement, TarikhProps>(function Tarikh(
  {
    value,
    locale,
    preset,
    month,
    year,
    day,
    weekday,
    hour,
    minute,
    second,
    hour12,
    srLabel,
    "aria-label": ariaLabelProp,
    ...props
  },
  ref
): ReactElement {
  const formatOptions = {
    ...(locale !== undefined && { locale }),
    ...(preset !== undefined && { preset }),
    ...(month !== undefined && { month }),
    ...(year !== undefined && { year }),
    ...(day !== undefined && { day }),
    ...(weekday !== undefined && { weekday }),
    ...(hour !== undefined && { hour }),
    ...(minute !== undefined && { minute }),
    ...(second !== undefined && { second }),
    ...(hour12 !== undefined && { hour12 })
  };
  const formatted = formatDate(value, {
    mode: "standard",
    ...formatOptions
  });
  const dateTime = dateTimeAttribute(value);
  const ariaLabel = srLabel ?? ariaLabelProp ?? formatted;

  return createElement(
    "time",
    { ...props, ref, dateTime, "aria-label": ariaLabel },
    formatted
  );
}) as TarikhCompoundComponent;

Tarikh.displayName = "Tarikh";

const RelativeTimeComponent = forwardRef<HTMLTimeElement, RelativeTimeProps>(
  function RelativeTime(
    {
      value,
      locale,
      numeric,
      baseDate,
      relativeStyle,
      threshold,
      srLabel,
      "aria-label": ariaLabelProp,
      ...props
    },
    ref
  ): ReactElement {
    const relativeTimeOptions = {
      ...(locale !== undefined && { locale }),
      ...(numeric !== undefined && { numeric }),
      ...(baseDate !== undefined && { baseDate }),
      ...(relativeStyle !== undefined && { style: relativeStyle }),
      ...(threshold !== undefined && { threshold })
    };
    const formatted = fromNow(
      value,
      Object.keys(relativeTimeOptions).length > 0
        ? relativeTimeOptions
        : undefined
    );
    const dateTime = dateTimeAttribute(value);
    const ariaLabel = srLabel ?? ariaLabelProp ?? formatted;

    return createElement(
      "time",
      { ...props, ref, dateTime, "aria-label": ariaLabel },
      formatted
    );
  }
);

RelativeTimeComponent.displayName = "RelativeTime";

const BanglaDateComponent = forwardRef<HTMLTimeElement, BanglaDateProps>(
  function BanglaDate(
    {
      value,
      locale,
      format,
      variant,
      srLabel,
      "aria-label": ariaLabelProp,
      ...props
    },
    ref
  ): ReactElement {
    const calendarFormatOptions = {
      ...(locale !== undefined && { locale }),
      ...(format !== undefined && { format }),
      ...(variant !== undefined && { variant })
    };
    const formatted = formatDate(value, {
      mode: "bangla",
      ...calendarFormatOptions
    });
    const dateTime = dateTimeAttribute(value);
    const ariaLabel = srLabel ?? ariaLabelProp ?? formatted;

    return createElement(
      "time",
      { ...props, ref, dateTime, "aria-label": ariaLabel },
      formatted
    );
  }
);

BanglaDateComponent.displayName = "BanglaDate";

const HijriDateComponent = forwardRef<HTMLTimeElement, HijriDateProps>(
  function HijriDate(
    {
      value,
      locale,
      timeZone,
      hijriSystem,
      srLabel,
      "aria-label": ariaLabelProp,
      ...props
    },
    ref
  ): ReactElement {
    const calendarFormatOptions = {
      ...(locale !== undefined && { locale }),
      ...(timeZone !== undefined && { timeZone }),
      ...(hijriSystem !== undefined && { hijriSystem })
    };
    const formatted = formatDate(value, {
      mode: "hijri",
      ...calendarFormatOptions
    });
    const dateTime = dateTimeAttribute(value);
    const ariaLabel = srLabel ?? ariaLabelProp ?? formatted;

    return createElement(
      "time",
      { ...props, ref, dateTime, "aria-label": ariaLabel },
      formatted
    );
  }
);

HijriDateComponent.displayName = "HijriDate";

Tarikh.Relative = RelativeTimeComponent;
Tarikh.Bangla = BanglaDateComponent;
Tarikh.Hijri = HijriDateComponent;
