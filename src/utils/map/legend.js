import colorGenerator from 'colors-generator';
import colorsys from 'colorsys';
import { Feature, Map, View } from 'ol';
import { LineString, Point, Polygon } from 'ol/geom';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import { getArea, getLength } from 'ol/sphere';
import CircleStyle from 'ol/style/Circle';
import Fill from 'ol/style/Fill';
import Stroke from 'ol/style/Stroke';
import Style from 'ol/style/Style';
import { GeometryType } from './constants';
import { createRandomId, groupBy } from './helpers';

const LEGEND_SIZE = 50;
const START_COLOR = '#86bff2';

export async function createGenericLegend(featuresLayer, projection) {
    const [tempMap, tempMapElement] = createLegendTempMap(LEGEND_SIZE);
    const vectorLayer = tempMap.getLayers().getArray()[0];
    const features = featuresLayer.getSource().getFeatures();
    const groupedFeatures = groupBy(features, (feature) =>
        feature.get('_name'),
    );
    const featureNames = Object.keys(groupedFeatures);
    const colors = generateColors(featureNames.length);
    const legend = [];

    for (let i = 0; i < featureNames.length; i++) {
        const featureName = featureNames[i];
        const featureGroup = groupedFeatures[featureName];
        const feature = featureGroup[0];
        const symbol = await createSymbol(
            featureName,
            feature,
            featureGroup.length,
            colors[i],
            vectorLayer,
        );
        symbol.size = getTotalSize(
            symbol.geometryGeometryType,
            featureGroup,
            projection,
        );
        legend.push(symbol);
    }

    tempMap.dispose();
    tempMapElement.remove();

    const ordered = orderLegend(legend);
    return ordered;
}

function createLegendTempMap(legendSize) {
    const map = new Map({
        layers: [
            new VectorLayer({
                source: new VectorSource(),
            }),
        ],
        view: new View({
            extent: [0, 0, legendSize, legendSize],
        }),
    });

    const mapElement = document.createElement('div');
    Object.assign(mapElement.style, {
        position: 'absolute',
        top: '-9999px',
        left: '-9999px',
        width: `${legendSize}px`,
        height: `${legendSize}px`,
    });

    document.getElementsByTagName('body')[0].appendChild(mapElement);

    map.setTarget(mapElement);
    map.getView().fit([0, 0, legendSize, legendSize], map.getSize());

    return [map, mapElement];
}

async function createSymbol(name, feature, featureCount, color, vectorLayer) {
    const geometryGeometryType = feature.getGeometry().getType();
    const tempFeature = new Feature({
        geometry: createGeometry(geometryGeometryType),
    });
    const style = createStyle(geometryGeometryType, color);
    tempFeature.setStyle(style);

    const symbol = {
        id: createRandomId(),
        name,
        geometryGeometryType,
        featureCount,
        image: await createSymbolImage(vectorLayer, tempFeature),
        style,
        hidden: false,
    };
    return symbol;
}

async function createSymbolImage(vectorLayer, feature) {
    return new Promise((resolve) => {
        vectorLayer.once('postrender', (event) => {
            resolve(event.context.canvas.toDataURL());
        });

        const source = vectorLayer.getSource();
        source.clear();
        source.addFeature(feature);
    });
}

function createGeometry(geometryGeometryType) {
    switch (geometryGeometryType) {
        case GeometryType.Polygon:
        case GeometryType.MultiPolygon:
            return new Polygon([
                [
                    [0, 0],
                    [0, LEGEND_SIZE],
                    [LEGEND_SIZE, LEGEND_SIZE],
                    [LEGEND_SIZE, 0],
                    [0, 0],
                ],
            ]);
        case GeometryType.LineString:
        case GeometryType.MultiLineString:
            return new LineString([
                [0, LEGEND_SIZE],
                [LEGEND_SIZE, 0],
            ]);
        case GeometryType.Point:
        case GeometryType.MultiPoint:
            return new Point([LEGEND_SIZE / 2, LEGEND_SIZE / 2]);
        default:
            return new Polygon([
                [
                    [0, 0],
                    [0, LEGEND_SIZE],
                    [LEGEND_SIZE, LEGEND_SIZE],
                    [LEGEND_SIZE, 0],
                    [0, 0],
                ],
            ]);
    }
}

function createStyle(geometryGeometryType, color) {
    switch (geometryGeometryType) {
        case GeometryType.Polygon:
        case GeometryType.MultiPolygon:
            return [new Style({ fill: new Fill({ color }) })];
        case GeometryType.LineString:
        case GeometryType.MultiLineString:
            return [new Style({ stroke: new Stroke({ color, width: 2 }) })];
        case GeometryType.Point:
        case GeometryType.MultiPoint:
            return [
                new Style({
                    image: new CircleStyle({
                        radius: 4,
                        fill: new Fill({
                            color,
                        }),
                        stroke: new Stroke({
                            color: '#000000',
                            width: 1,
                        }),
                    }),
                }),
            ];
        default:
            return [new Style({ fill: new Fill({ color }) })];
    }
}

const LINE_TYPES = [GeometryType.LineString, GeometryType.MultiLineString];
const POLYGON_TYPES = [GeometryType.Polygon, GeometryType.MultiPolygon];
const POINT_TYPES = [GeometryType.Point, GeometryType.MultiPoint];
const nameCollator = new Intl.Collator('nb');

// Samlet lengde (linjer, meter) eller areal (flater, kvadratmeter) for alle
// objektene i en gruppe. Måles geodetisk med ol/sphere, slik at resultatet ikke
// påvirkes av forvrengningen i kartprojeksjonen (f.eks. Web Mercator).
// `projection` er projeksjonen geometriene er lagret i.
function getTotalSize(geometryType, features, projection) {
    let measure;

    if (LINE_TYPES.includes(geometryType)) {
        measure = (geometry) => getLength(geometry, { projection });
    } else if (POLYGON_TYPES.includes(geometryType)) {
        measure = (geometry) => getArea(geometry, { projection });
    } else {
        return 0;
    }

    const totalSize = features.reduce((sum, feature) => {
        const geometry = feature.getGeometry();
        return geometry ? sum + measure(geometry) : sum;
    }, 0);
    return Math.round(totalSize * 1e6) / 1e6;
}

function getGeometryRank(geometryType) {
    if (POINT_TYPES.includes(geometryType)) {
        return 0;
    }

    if (LINE_TYPES.includes(geometryType)) {
        return 1;
    }

    if (POLYGON_TYPES.includes(geometryType)) {
        return 2;
    }

    return 3;
}

// Punkter øverst, deretter linjer (stigende samlet lengde), flater (stigende
// samlet areal) og til slutt øvrige geometrityper. Ellers alfabetisk.
// Rekkefølgen styrer også tegnerekkefølgen i kartet: øverst i tegnereglene
// tegnes øverst i kartet.
function orderLegend(legend) {
    const ordered = [...legend].sort(
        (a, b) =>
            getGeometryRank(a.geometryGeometryType) -
                getGeometryRank(b.geometryGeometryType) ||
            a.size - b.size ||
            nameCollator.compare(a.name, b.name),
    );

    for (let i = 0; i < ordered.length; i++) {
        ordered[i].style[0].setZIndex(ordered.length - i);
    }

    return ordered;
}

function generateColors(num) {
    const colors = colorGenerator.generate(START_COLOR, num).purer(0.1).get();

    return colors.map((color) => {
        const { r, g, b } = colorsys.hexToRgb(color);
        return `rgba(${r}, ${g}, ${b})`;
    });
}
