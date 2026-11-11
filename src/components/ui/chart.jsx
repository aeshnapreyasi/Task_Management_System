import { createContext, useContext } from "react";
import { ResponsiveContainer } from "recharts";

const ChartContext = createContext(null);

export function ChartContainer({ config, children, className = "" }) {
  const chartVariables = Object.fromEntries(
    Object.entries(config).map(([key, value]) => [
      `--color-${key}`,
      value.color,
    ]),
  );

  return (
    <ChartContext.Provider value={config}>
      <div
        className={`w-full text-sm ${className}`}
        style={chartVariables}
        data-chart="task-activity"
      >
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  labelFormatter,
}) {
  const config = useContext(ChartContext);

  if (!active || !payload?.length) return null;

  return (
    <div className="min-w-36 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
      <p className="mb-2 text-xs font-medium text-slate-500">
        {labelFormatter ? labelFormatter(label) : label}
      </p>
      <div className="space-y-1.5">
        {payload.map((item) => {
          const entry = config?.[item.dataKey];
          return (
            <div
              key={item.dataKey}
              className="flex items-center justify-between gap-5 text-xs"
            >
              <span className="flex items-center gap-2 text-slate-600">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry?.color || item.color }}
                />
                {entry?.label || item.name}
              </span>
              <span className="font-semibold text-slate-900">{item.value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
