import { GeneralToolType } from "@/components/Types/AIMsgBoxTypes";
import { TerminalOutPut } from "./TerminalBox";

const GeneralToolBox = ({ data }: { data: GeneralToolType }) => {
  const entries = data.details ? Object.entries(data.details) : [];

  return (
    <div className="w-full min-w-0 space-y-2">
      {entries.length > 0 && (
        <dl className="flex min-w-0 flex-wrap items-baseline gap-x-6 gap-y-1.5">
          {entries.map(([key, value]) => (
            <div key={key} className="inline-flex min-w-0 max-w-full items-baseline gap-2">
              <dt className="shrink-0 text-[11px] text-brand-glow/50">{key}</dt>
              <dd className="min-w-0 break-all font-mono text-[11px] text-brand-glow/75">
                {String(value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {data.output && <TerminalOutPut data={data} />}
    </div>
  );
};

export default GeneralToolBox;
