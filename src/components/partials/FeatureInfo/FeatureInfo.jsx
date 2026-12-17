import { useState } from 'react';
import { Tabs, Tab } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import Feature from './Feature/Feature';
import { toggleFeatureInfo } from '@/store/slices/mapSlice';
import './FeatureInfo.scss';

function FeatureInfo({ map, features, symbols }) {
    const [activeKey, setActiveKey] = useState(0);
    const featureInfo = useSelector((state) => state.map.featureInfo);
    const [prevFeatureInfo, setPrevFeatureInfo] = useState(featureInfo);
    const dispatch = useDispatch();
    const expanded = featureInfo.expanded;

    // Gå tilbake til første fane når objektinfo åpnes eller lukkes på nytt
    if (featureInfo !== prevFeatureInfo) {
        setPrevFeatureInfo(featureInfo);
        setActiveKey(0);
    }

    function toggle() {
        dispatch(toggleFeatureInfo({ expanded: !expanded }));
    }

    function handleTabSelect(eventKey) {
        setActiveKey(eventKey);
    }

    if (!map || !features.length) {
        return null;
    }

    return (
        <div className={`feature-info box ${expanded ? 'box-expanded' : ''}`}>
            <div
                className="box-header expand-button"
                role="button"
                onClick={toggle}
            >
                Objekt
            </div>

            <div className="box-content">
                {features.length === 1 ? (
                    <Feature
                        feature={features[0]}
                        map={map}
                        symbols={symbols}
                    />
                ) : (
                    <Tabs
                        transition={false}
                        activeKey={activeKey}
                        onSelect={handleTabSelect}
                    >
                        {features.map((feature, index) => {
                            return (
                                <Tab
                                    eventKey={index}
                                    key={feature.get('id')}
                                    title={index + 1}
                                >
                                    <Feature
                                        feature={feature}
                                        map={map}
                                        symbols={symbols}
                                    />
                                </Tab>
                            );
                        })}
                    </Tabs>
                )}
            </div>
        </div>
    );
}

export default FeatureInfo;
