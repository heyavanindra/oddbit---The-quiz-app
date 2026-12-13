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

const indiaOutlineSource: GeoJSONSourceSpecification = {
  type: "geojson",
  data: "/data/india-outline.soi.v1.geojson",
  attribution: SURVEY_OF_INDIA_ATTRIBUTION,
};

const indiaStatesSource: GeoJSONSourceSpecification = {
  type: "geojson",
  data: "/data/india-states.soi.v1.geojson",
  attribution: SURVEY_OF_INDIA_ATTRIBUTION,
};

const southAsiaPhysicalSource: GeoJSONSourceSpecification = {
  type: "geojson",
  data: "/data/south-asia-physical.v1.geojson",
  attribution:
    '<a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a>',
};

/**
 * Label-free practice test map style using local Survey of India boundaries
 * and Natural Earth landmasses/rivers. Contains zero text or symbol layers
 * so no map label can reveal an answer.
 */
function buildPracticeStyle(dark: boolean): StyleSpecification {
  return {
    version: 8,
    sources: {
      geography: southAsiaPhysicalSource,
      states: indiaStatesSource,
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
        id: "state-lines",
        type: "line",
        source: "states",
        filter: ["==", ["get", "kind"], "boundary"],
        paint: {
          "line-color": dark ? "#32343f" : "#d5d3cc",
          "line-width": 0.9,
        },
      },
      {
        id: "rivers",
        type: "line",
        source: "geography",
        filter: geographyKind("river"),
        paint: {
          "line-color": dark ? "#4a5378" : "#9ba7cf",
          "line-opacity": dark ? 0.45 : 0.55,
          "line-width": ["interpolate", ["linear"], ["zoom"], 3, 0.5, 8, 1.3],
        },
        layout: { "line-join": "round", "line-cap": "round" },
      },
      {
        id: "india-outline",
        type: "line",
        source: "outline",
        paint: {
          "line-color": dark ? "#545666" : "#9e9b93",
          "line-width": ["interpolate", ["linear"], ["zoom"], 3, 1.2, 8, 1.8],
        },
        layout: { "line-join": "round", "line-cap": "round" },
      },
    ],
  };
}

export const practiceMapStyles = {
  light: buildPracticeStyle(false),
  dark: buildPracticeStyle(true),
};
