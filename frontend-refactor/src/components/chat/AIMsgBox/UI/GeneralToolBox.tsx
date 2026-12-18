import { GeneralToolType } from "@/components/Types/AIMsgBoxTypes";
import { TerminalOutPut } from "./TerminalBox";

const GeneralToolBox = ({ data }: { data: GeneralToolType }) => {
  const entries = data.details ? Object.entries(data.details) : [];

  return (
    <div className="w-full min-w-0 space-y-2">
      {entries.length > 0 && (
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {entries.map(([key, value]) => (
            <div
              key={key}
              className="flex min-w-0 items-center justify-between gap-2 rounded bg-black/25 px-2.5 py-1.5 text-[11px]"
            >
              <span className="truncate text-zinc-500">{key}</span>
              <span className="truncate font-mono text-zinc-300">
                {String(value)}
              </span>
            </div>
          ))}
        </div>
      )}

      {data.output && <TerminalOutPut data={data} />}
    </div>
  );
};

export default GeneralToolBox;
