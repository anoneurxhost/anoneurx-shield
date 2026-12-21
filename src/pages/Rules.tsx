import { useState } from "react";
import { Link } from "react-router-dom";
import { SlidersHorizontal } from "lucide-react";
import { Card, Empty, PageHead, Segments, Switch } from "@/components/ui";
import { RULES } from "@/lib/sample";
import { ruleKey, setRule, useSite, useStore, type Env } from "@/lib/store";
import { buttonClass, EARLY_ACCESS, toast } from "@/lib/ui";

const ENVS: Env[] = ["Production", "Staging"];
const Rules = () => {
  const { rules } = useStore();
  const site = useSite();
  const [env, setEnv] = useState<Env>("Production");
  return (
    <>
      <PageHead title="Rules" text={site ? `What Aegis blocks on ${site.domain}. Any rule can be switched off.` : "Choose what Aegis blocks. Any rule can be switched off."}>
        {site && <Segments label="Environment" options={ENVS} value={env} onChange={setEnv} />}
      </PageHead>
      {!site ? (
        <Empty icon={SlidersHorizontal} title="Add your site first" text="Rules are set for each site."><Link to="/sites" className={buttonClass("main")}>Add a site</Link></Empty>
      ) : (
        <>
          <Card>
            <ul className="divide-y">
              {RULES.map((r) => {
                const on = rules[ruleKey(site.id, env, r.id)] ?? r.on;
                return (
                  <li key={r.id} className="flex items-center gap-5 px-card py-row">
                    <div className="flex-1"><p className="font-medium">{r.name}</p><p className="text-sm text-soft">{r.text}</p></div>
                    <Switch label={`${r.name}, ${env}`} on={on} onChange={(v) => { setRule(site, env, r, v); toast(`${r.name} turned ${v ? "on" : "off"}`); }} />
                  </li>
                );
              })}
            </ul>
          </Card>
          <p className="mt-4 text-sm text-soft">Your choices are saved now and take effect once Aegis is in front of your app, which is part of <a href={EARLY_ACCESS} className="text-text underline underline-offset-2">early access</a>.</p>
        </>
      )}
    </>
  );
};
export default Rules;
