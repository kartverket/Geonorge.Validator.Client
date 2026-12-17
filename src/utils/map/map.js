import axios from 'axios';
import { View } from 'ol';
import { defaults as defaultControls, FullScreen } from 'ol/control';
import GeoJSON from 'ol/format/GeoJSON';
import WMTSCapabilities from 'ol/format/WMTSCapabilities';
import {
    defaults as defaultInteractions,
    DragRotateAndZoom,
} from 'ol/interaction';
import { Vector as VectorLayer } from 'ol/layer';
import TileLayer from 'ol/layer/Tile';
import Map from 'ol/Map';
import TileWMS from 'ol/source/TileWMS';
import VectorSource from 'ol/source/Vector';
import WMTS, { optionsFromCapabilities } from 'ol/source/WMTS';
import { addValidationResultToFeatures } from './features';
import { mapConfig } from '@/config/map-config';

let wmtsOptions = null;

async function createFeaturesLayer(mapDocument) {
    const features = new GeoJSON().readFeatures(mapDocument.geoJson, {
        dataProjection: mapDocument.projection.epsg2d.codeString,
        featureProjection: 'EPSG:3857',
    });

    const featuresLayer = new VectorLayer({
        source: new VectorSource({ features }),
    });
    featuresLayer.set('id', 'features');

    addValidationResultToFeatures(mapDocument, features);

    return featuresLayer;
}

function createSelectedFeaturesLayer() {
    const selectedFeaturesLayer = new VectorLayer({
        source: new VectorSource(),
        zIndex: 999,
        declutter: true,
    });
    selectedFeaturesLayer.set('id', 'selected-features');
    return selectedFeaturesLayer;
}

async function createTileLayer() {
    let tileLayer = await createTileLayerWMTS();
    if (tileLayer === null) {
        tileLayer = createTileLayerWMS();
    }

    tileLayer.set('id', 'baseMap');

    return tileLayer;
}

function createTileLayerWMS() {
    return new TileLayer({
        source: new TileWMS({
            url: mapConfig.baseMap.wmsUrl,
            params: {
                LAYERS: mapConfig.baseMap.layer,
                VERSION: '1.1.1',
            },
        }),
        maxZoom: mapConfig.baseMap.maxZoom,
    });
}

async function getWMTSOptions() {
    if (wmtsOptions !== null) {
        return wmtsOptions;
    }

    let response;
    try {
        response = await axios.get(mapConfig.baseMap.wmtsCapabilitiesUrl);
    } catch {
        return null;
    }

    const capabilities = new WMTSCapabilities().read(response.data);
    wmtsOptions = optionsFromCapabilities(capabilities, {
        layer: mapConfig.baseMap.layer,
        matrixSet: 'EPSG:3857',
    });

    return wmtsOptions;
}

// eslint-disable-next-line
async function createTileLayerWMTS() {
    const options = await getWMTSOptions();
    if (options === null) {
        return null;
    }

    return new TileLayer({
        source: new WMTS(options),
        maxZoom: mapConfig.baseMap.maxZoom,
    });
}

export async function createMap(mapDocument) {
    if (!mapDocument) {
        return null;
    }

    const map = new Map({
        // OpenLayers 10 bruker ⛶ (U+26F6) som standard, som mangler i mange fonter
        controls: defaultControls().extend([
            new FullScreen({ label: '\u2922' }),
        ]),
        interactions: defaultInteractions().extend([new DragRotateAndZoom()]),
    });

    const epsgCode = mapDocument.projection.epsg2d.code;

    if (mapConfig.baseMapEpsgCodes.includes(epsgCode)) {
        map.addLayer(await createTileLayer());
    }

    map.addLayer(await createFeaturesLayer(mapDocument));
    map.addLayer(createSelectedFeaturesLayer());
    map.set('projection', mapDocument.projection);

    map.setView(
        new View({
            padding: [25, 25, 25, 25],
            projection: 'EPSG:3857',
        }),
    );

    return map;
}
