import React, {
    Fragment,
    useCallback,
    useContext,
    useEffect,
    useState,
} from 'react';
import { Button, Spinner } from 'react-bootstrap';
import ReactFiles from 'react-files';
import { useSelector } from 'react-redux';
import ReactSelect from 'react-select';
import { useWizard } from 'react-use-wizard';
import { filesize } from 'filesize';
import Url from 'url-parse';
import { ValidationContext } from '@/context';
import { useApi } from '@/hooks';
import { getSchemaUriFromFiles } from '@/utils/file-helper';
import { Tooltip } from '@/components/custom-elements';
import UploadFileList from '@/components/partials/UploadFileList/UploadFileList';
import './FileSelector.scss';

// react-files er en UMD-bundle; Vite eksponerer komponenten under .default
const Files = ReactFiles.default ?? ReactFiles;
const MAX_FILE_SIZE_TOTAL = import.meta.env.VITE_PUBLIC_MAX_FILE_SIZE_TOTAL;
const RULESETS_API_URL = import.meta.env.VITE_PUBLIC_RULESETS_API_URL;
const RULESETS_API_TASK_ID = 'rule-selector';

function FileSelector() {
    const {
        files,
        setFiles,
        schemas,
        setSchemas,
        schemaRegistryOptions,
        schemaUri,
        setSchemaUri,
        setRulesets,
    } = useContext(ValidationContext);
    const [schemaVersionOptions, setSchemaVersionOptions] = useState([]);
    const [selectedSchemaRegistryEntry, setSelectedSchemaRegistryEntry] =
        useState(null);
    const [selectedSchemaVersion, setSelectedSchemaVersion] = useState(null);
    const apiTasks = useSelector((state) => state.progress.tasks);
    const { handleStep, nextStep } = useWizard();
    const { post } = useApi();

    const fileSizeTotal = files
        .concat(schemas)
        .map((file) => file.size)
        .reduce((size1, size2) => size1 + size2, 0);

    useEffect(() => {
        if (selectedSchemaVersion) {
            setSchemaUri(selectedSchemaVersion.documentReference);
        }
    }, [selectedSchemaVersion, setSchemaUri]);

    const handleSchemaRegistrySelectChange = useCallback(
        (option) => {
            setSelectedSchemaRegistryEntry(option);
            setSchemaVersionOptions(option?.versions || []);
            setSelectedSchemaVersion(option?.versions[0]);
            setSchemas([]);

            if (option === null) {
                setSchemaUri(null);
            }
        },
        [setSchemaUri, setSchemas],
    );

    useEffect(() => {
        async function getGeonorgeSchemaFromFiles() {
            const schemaUri = await getSchemaUriFromFiles(files);
            if (schemaUri === null) {
                return;
            }

            const url = new Url(schemaUri);
            const withoutProtocol = url.hostname + url.pathname;

            const schema = schemaRegistryOptions.find((option) => {
                return option.versions.some((version) => {
                    const docUrl = new Url(version.documentReference);
                    return (
                        withoutProtocol === docUrl.hostname + docUrl.pathname
                    );
                });
            });

            if (!schema) {
                return;
            }

            setSchemaVersionOptions(schema.versions);
            setSelectedSchemaRegistryEntry(schema);

            const schemaVersion = schema.versions.find((version) => {
                const docUrl = new Url(version.documentReference);
                return withoutProtocol === docUrl.hostname + docUrl.pathname;
            });

            if (schemaVersion) {
                setSelectedSchemaVersion(schemaVersion);
            } else {
                setSelectedSchemaVersion(schema.versions[0]);
            }
        }

        if (files.length) {
            getGeonorgeSchemaFromFiles();
        }
    }, [files, schemaRegistryOptions]);

    handleStep(async () => {
        const formData = new FormData();
        await addFileSlicesToFormData(files, 'files', formData);

        if (schemaUri) {
            formData.append('schemaUri', schemaUri);
        } else {
            schemas.forEach((file) => formData.append('schema', file));
        }

        const headers = { 'Content-Type': 'multipart/form-data' };
        const response = await post(
            RULESETS_API_TASK_ID,
            RULESETS_API_URL,
            formData,
            { headers },
        );
        if (response) {
            setRulesets(response);
        }
    });

    // react-files 3 holder ikke på valgte filer selv, og onChange gir bare de nye filene
    function handleFilesAdded(added) {
        setFiles(getUniqueFiles([...files, ...added]));
    }

    function handleFileRemoved(file) {
        const remaining = files.filter((f) => f !== file);
        setFiles(remaining);

        // Nullstill valgt applikasjonsskjema når siste fil fjernes
        if (!remaining.length) {
            handleSchemaRegistrySelectChange(null);
        }
    }

    function handleSchemaAdded(added) {
        if (!added.length) {
            return;
        }

        clearSchemaRegistrySelect();
        setSchemas(added);
    }

    function handleSchemaRemoved(file) {
        clearSchemaRegistrySelect();
        setSchemas(schemas.filter((f) => f !== file));
    }

    function getUniqueFiles(files) {
        const uniqueNames = new Set();

        return files.filter((file) => {
            const isDuplicate = uniqueNames.has(file.name);
            uniqueNames.add(file.name);
            return !isDuplicate;
        });
    }

    async function addFileSlicesToFormData(files, name, formData) {
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const sliced = await file.slice(0, 50000);
            formData.append(name, sliced);
        }
    }

    function renderTotalFileSize() {
        const options = { separator: ',', standard: 'jedec' };
        const maxTotalSize = filesize(MAX_FILE_SIZE_TOTAL, options);

        return (
            <div
                className={`total-file-size ${fileSizeTotal > MAX_FILE_SIZE_TOTAL ? 'total-file-size-exceeded' : ''}`}
            >
                {fileSizeTotal === 0 ? (
                    <span>Maks. total filstørrelse: {maxTotalSize}</span>
                ) : (
                    <span>
                        Total filstørrelse:{' '}
                        <span className="file-size-total">
                            {filesize(fileSizeTotal, options)}
                        </span>{' '}
                        (maks. {maxTotalSize})
                    </span>
                )}
            </div>
        );
    }

    function handleSchemaVersionChange(option) {
        setSelectedSchemaVersion(option);
    }

    function clearSchemaRegistrySelect() {
        setSchemaUri(null);
        setSelectedSchemaRegistryEntry(null);
        setSchemaVersionOptions([]);
        setSelectedSchemaVersion(null);
    }

    return (
        <Fragment>
            <div className="wizard-content">
                <div className="file-selector">
                    <div className="uploads">
                        <div
                            role="region"
                            aria-label="Legg til datasett"
                        >
                            <Files
                                className="files-dropzone"
                                onChange={handleFilesAdded}
                                accepts={['.xml', '.gml', '.json', '.geojson']}
                                multiple
                                clickable
                            >
                                <i>
                                    Klikk for å legge til datasett (.gml, .xml,
                                    .geojson, .json)
                                </i>

                                <Tooltip
                                    tooltip="Hvis flere filer, må alle være av samme type og benytte samme applikasjonsskjema"
                                    trigger={
                                        <span className="file-info">?</span>
                                    }
                                ></Tooltip>
                            </Files>

                            <UploadFileList
                                files={files}
                                onRemove={handleFileRemoved}
                            />

                            <div
                                className="validator-info"
                                role="region"
                                aria-label="Total filstørrelse"
                            >
                                {renderTotalFileSize()}
                            </div>
                        </div>
                        <div
                            className="application-schema"
                            role="region"
                            aria-label="Legg til applikasjonsskjema"
                        >
                            <div className="application-schema__upload">
                                <div>
                                    <Files
                                        className="files-dropzone"
                                        onChange={handleSchemaAdded}
                                        accepts={['.xsd', '.json']}
                                        multiple={false}
                                        maxFiles={1}
                                        clickable
                                    >
                                        <i>
                                            Klikk for å legge til
                                            applikasjonsskjema (.xsd, .json)
                                        </i>
                                    </Files>
                                </div>

                                <UploadFileList
                                    files={schemas}
                                    onRemove={handleSchemaRemoved}
                                />
                            </div>

                            <div className="application-schema__label">
                                eller velg et GML-applikasjonsskjema fra{' '}
                                <a
                                    href="https://register.geonorge.no/gml-applikasjonsskjema"
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    register.geonorge.no
                                </a>
                                :
                            </div>

                            <div className="application-schema__geonorge">
                                <div className="application-schema__geonorge__select">
                                    <div>
                                        <ReactSelect
                                            options={schemaRegistryOptions}
                                            getOptionValue={(option) =>
                                                option.id
                                            }
                                            onChange={
                                                handleSchemaRegistrySelectChange
                                            }
                                            value={selectedSchemaRegistryEntry}
                                            isClearable={true}
                                            placeholder="Velg applikasjonsskjema..."
                                            classNamePrefix="validator"
                                        />
                                    </div>
                                    <div
                                        style={
                                            schemaVersionOptions.length
                                                ? { display: 'block' }
                                                : { display: 'none' }
                                        }
                                    >
                                        <ReactSelect
                                            options={schemaVersionOptions}
                                            getOptionLabel={(option) =>
                                                `${option.versionName}\u0020\u0020\u0020(${option.status})`
                                            }
                                            getOptionValue={(option) =>
                                                option.documentReference
                                            }
                                            onChange={handleSchemaVersionChange}
                                            value={selectedSchemaVersion}
                                            classNamePrefix="validator"
                                        />
                                    </div>
                                </div>
                                {selectedSchemaVersion ? (
                                    <div className="application-schema__geonorge__docref">
                                        <a
                                            href={
                                                selectedSchemaVersion.documentReference
                                            }
                                            title={
                                                selectedSchemaVersion.documentReference
                                            }
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            {
                                                selectedSchemaVersion.documentReference
                                            }
                                        </a>
                                    </div>
                                ) : null}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="wizard-footer">
                <div
                    className="wizard-footer__buttons"
                    style={{ justifyContent: 'flex-end' }}
                >
                    <div className="button-container">
                        <Button
                            variant="primary"
                            className="button__next"
                            onClick={() => nextStep()}
                            disabled={
                                !files.length ||
                                fileSizeTotal > MAX_FILE_SIZE_TOTAL
                            }
                        >
                            Velg regler
                        </Button>
                        {apiTasks.includes(RULESETS_API_TASK_ID) ? (
                            <Spinner
                                animation="border"
                                role="status"
                            />
                        ) : null}
                    </div>
                </div>
            </div>
        </Fragment>
    );
}

export default FileSelector;
