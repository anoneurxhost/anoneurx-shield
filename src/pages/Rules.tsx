import { Link } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import { Card, Empty, PageHead, Switch } from "@/components/ui";
import { ruleKey, RULES } from "@/lib/rules";
import { LIVE } from "@/lib/session";
import { attempt, setRule, useSite, useStore } from "@/lib/store";
import type { Env } from "@/lib/types";
import { buttonClass, EARLY_ACCESS } from "@/lib/ui";

const ENVS: Env[] = ["Production", "Staging"];
const Rules = () => {
  const { rules } = useStore();
  const site = useSite();
  return (
    <>
      <PageHead title="Rules" text={site ? `What Aegis blocks on ${site.domain}` : "What Aegis blocks"} />
      {!site ? <Empty icon={SlidersHorizontal} title="Add your site first" text="Rules are set for each site."><Link to="/sites" className={buttonClass("main")}>Add a site</Link></Empty> : (
        <>
          <Card className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="text-sm text-soft"><tr className="border-b"><th scope="col" className="px-5 py-3 font-medium">Rule</th>{ENVS.map((e) => <th key={e} scope="col" className="w-24 px-2 py-3 text-center font-medium sm:w-36">{e}</th>)}</tr></thead>
              <tbody className="divide-y">
                {RULES.map((r) => (
                  <tr key={r.id} className="row">
                    <th scope="row" className="px-5 py-3.5 font-normal"><span className="block font-medium">{r.name}</span><span className="block text-sm text-soft">{r.text}</span></th>
                    {ENVS.map((env) => (
                      <td key={env} className="px-2 py-3.5"><span className="flex justify-center"><Switch label={`${r.name}, ${env}`} on={rules[ruleKey(site.id, env, r.id)] ?? r.on} onChange={(on) => void attempt(() => setRule(site, env, r, on), `${r.name} turned ${on ? "on" : "off"}`)} /></span></td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <p className="mt-3 text-sm text-soft">{LIVE ? "Changes reach your connected servers within seconds." : <>Your choices are saved now and take effect once Aegis is in front of your app, which is part of <a href={EARLY_ACCESS} className="text-text underline underline-offset-2">early access</a>.</>}</p>
        </>
      )}
    </>
  );
};
export default Rules;
