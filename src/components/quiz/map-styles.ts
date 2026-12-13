import type {
  FilterSpecification,
  GeoJSONSourceSpecification,
  LngLatBoundsLike,
  StyleSpecification,
} from "maplibre-gl";

export const INDIA_BOUNDS: LngLatBoundsLike = [
  [67.8, 6.3],
  [97.8, 37.5],
];

const geographyKind = (kind: string): FilterSpecification => [
  "==",
  ["get", "kind"],
  kind,
];

export const SURVEY_OF_INDIA_ATTRIBUTION =
  '<a href="https://surveyofindia.gov.in/pages/administrative-boundary-data-base-abdb-" target="_blank" rel="noreferrer">Source: Survey of India</a>';

export const indiaOutlineSource: GeoJSONSourceSpecification = {
  type: "geojson",
  data: "/data/india-outline.soi.v1.geojson",
  attribution: SURVEY_OF_INDIA_ATTRIBUTION,
};

const southAsiaPhysicalSource: GeoJSONSourceSpecification = {
  type: "geojson",
  data: "/data/south-asia-physical.v1.geojson",
  attribution:
    '<a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a>',
};

const indiaStatesSource: GeoJSONSourceSpecification = {
  type: "geojson",
  data: "/data/india-states.soi.v1.geojson",
  attribution: SURVEY_OF_INDIA_ATTRIBUTION,
};

/**
 * Oddbit Day Paper & Night Ink MapLibre styles:
 * Calm sketchbook cartography tuned to our OKLCH --map-* tokens so
 * periwinkle selections, indigo pins, and emerald/crimson reveals pop cleanly.
 */
function buildPinStyle(dark: boolean): StyleSpecification {
  return {
    version: 8,
    sources: {
      geography: southAsiaPhysicalSource,
      outline: indiaOutlineSource,
    },
    layers: [
      {
        id: "water",
        type: "background",
        paint: { "background-color": dark ? "#090a0d" : "#eae8e3" },
      },
      {
        id: "land",
        type: "fill",
        source: "geography",
        filter: geographyKind("land"),
        paint: {
          "fill-color": dark ? "#15161b" : "#f2f0eb",
          "fill-antialias": true,
        },
      },
      {
        id: "india-fill",
        type: "fill",
        source: "outline",
        paint: { "fill-color": dark ? "#1f2027" : "#fbfaf8" },
      },
      {
        id: "rivers",
        type: "line",
        source: "geography",
        filter: geographyKind("river"),
        paint: {
          "line-color": dark ? "#4a5378" : "#9ba7cf",
          "line-opacity": dark ? 0.55 : 0.65,
          "line-width": ["interpolate", ["linear"], ["zoom"], 3, 0.55, 8, 1.5],
        },
        layout: { "line-join": "round", "line-cap": "round" },
      },
      {
        id: "india-outline",
        type: "line",
        source: "outline",
        paint: {
          "line-color": dark ? "#4a4b56" : "#a8a59d",
          "line-width": ["interpolate", ["linear"], ["zoom"], 3, 1.15, 8, 1.8],
        },
        layout: { "line-join": "round", "line-cap": "round" },
      },
    ],
  };
}

function buildOutlineStyle(dark: boolean): StyleSpecification {
  return {
    version: 8,
    sources: {
      outline: indiaOutlineSource,
    },
    layers: [
      {
        id: "water",
        type: "background",
        paint: { "background-color": dark ? "#090a0d" : "#eae8e3" },
      },
      {
        id: "outline-fill",
        type: "fill",
        source: "outline",
        paint: { "fill-color": dark ? "#1f2027" : "#fbfaf8" },
      },
      {
        id: "outline-line",
        type: "line",
        source: "outline",
        paint: {
          "line-color": dark ? "#4a4b56" : "#a8a59d",
          "line-width": 1.35,
        },
      },
    ],
  };
}

function buildStateStyle(dark: boolean): StyleSpecification {
  const base = buildOutlineStyle(dark);
  return {
    ...base,
    sources: {
      ...base.sources,
      states: indiaStatesSource,
    },
    layers: [
      ...base.layers.slice(0, -1),
      {
        id: "state-fill",
        source: "states",
        type: "fill",
        filter: ["==", ["get", "kind"], "state"],
        paint: {
          "fill-color": dark ? "#1f2027" : "#fbfaf8",
          "fill-antialias": false,
        },
      },
      {
        id: "state-lines",
        source: "states",
        type: "line",
        filter: ["==", ["get", "kind"], "boundary"],
        paint: {
          "line-color": dark ? "#383944" : "#cbc9c3",
          "line-width": 1,
        },
      },
      base.layers[base.layers.length - 1],
    ],
  };
}

export const pinMapStyles = {
  light: buildPinStyle(false),
  dark: buildPinStyle(true),
};

export const pointMapStyles = {
  light: buildOutlineStyle(false),
  dark: buildOutlineStyle(true),
};

export const regionMapStyles = {
  light: buildStateStyle(false),
  dark: buildStateStyle(true),
};
