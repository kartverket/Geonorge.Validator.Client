import { Fragment, useContext, useEffect, useMemo, useState } from 'react';
import { Button } from 'react-bootstrap';
import CheckboxTree from 'react-checkbox-tree';
import { useWizard } from 'react-use-wizard';
import { ValidationContext } from '@/context';
import './RuleSelector.scss';

function RuleSelector() {
    const { rulesets, setSkippedRules } = useContext(ValidationContext);
    const { previousStep, nextStep } = useWizard();

    const ruleIds = useMemo(
        () =>
            rulesets
                .flatMap((ruleset) => ruleset.groups)
                .flatMap((group) => group.rules)
                .map((rule) => rule.id),
        [rulesets],
    );

    const [checked, setChecked] = useState(ruleIds);
    const [expanded, setExpanded] = useState([]);
    const [prevRuleIds, setPrevRuleIds] = useState(ruleIds);

    // Velg alle regler på nytt når regelsettene endres
    if (ruleIds !== prevRuleIds) {
        setPrevRuleIds(ruleIds);
        setChecked(ruleIds);
    }

    useEffect(() => {
        if (checked.length) {
            const skippedRules = ruleIds.filter(
                (ruleId) => !checked.some((id) => ruleId === id),
            );
            setSkippedRules(skippedRules);
        }
    }, [ruleIds, checked, setSkippedRules]);

    const nodes = rulesets.map((ruleset) => {
        return {
            value: ruleset.name,
            label: ruleset.name,
            disabled: ruleset.mandatory,
            children: ruleset.groups
                .flatMap((group) => group.rules)
                .map((rule) => {
                    return {
                        value: rule.id,
                        label: `${rule.name}\u00A0\u00A0(${rule.id})`,
                    };
                }),
        };
    });

    return (
        <Fragment>
            <div className="wizard-content">
                <div
                    className="rule-selector"
                    role="region"
                    aria-label="Regelsett"
                >
                    {rulesets.length ? (
                        <CheckboxTree
                            nodes={nodes}
                            checked={checked}
                            expanded={expanded}
                            onCheck={setChecked}
                            onExpand={setExpanded}
                        />
                    ) : null}
                </div>
            </div>
            <div className="wizard-footer">
                <div
                    className="wizard-footer__buttons"
                    style={{ justifyContent: 'space-between' }}
                >
                    <Button
                        variant="primary"
                        className="button__prev"
                        aria-label="Forrige"
                        onClick={() => previousStep()}
                    >
                        Velg datasett
                    </Button>
                    <Button
                        variant="primary"
                        className="button__next"
                        aria-label="Validér"
                        onClick={() => nextStep()}
                        disabled={!rulesets.length}
                    >
                        Validér
                    </Button>
                </div>
            </div>
        </Fragment>
    );
}

export default RuleSelector;
