import { useEffect, useState } from 'react';
import { Tab, Tabs } from 'react-bootstrap';
import Ruleset from './Ruleset';
import { useApi } from '@/hooks';
import { createSafeString } from '@/utils/map/helpers';
import './Rulesets.scss';

const RULESETS_API_URL = import.meta.env.VITE_PUBLIC_RULESETS_API_URL;
const API_TASK_ID = 'rulesets';

function Rulesets() {
    const [rulesets, setRulesets] = useState([]);
    const { get } = useApi();

    useEffect(() => {
        async function fetchRulesets() {
            const response = await get(API_TASK_ID, RULESETS_API_URL);
            if (response !== null) {
                setRulesets(response);
            }
        }

        fetchRulesets();
    }, [get]);

    return rulesets ? (
        <div className="rulesets">
            <h3>Regler</h3>

            <div className="rulesets-tabs">
                <Tabs transition={false}>
                    {rulesets.map((ruleset) => {
                        const id = createSafeString(ruleset.name);
                        const ruleCount = ruleset.groups.flatMap(
                            (group) => group.rules,
                        ).length;

                        return (
                            <Tab
                                title={`${ruleset.name} (${ruleCount})`}
                                key={id}
                                eventKey={id}
                            >
                                <Ruleset
                                    ruleset={ruleset}
                                    id={id}
                                />
                            </Tab>
                        );
                    })}
                </Tabs>
            </div>
        </div>
    ) : null;
}

export default Rulesets;
