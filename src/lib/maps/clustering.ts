import Supercluster from "supercluster";
import type { GeoBoundingBox } from "@/lib/maps/geo-validation";

/**
 * property25 — Spatial Marker Clustering Engine (BE-05 Phase 15)
 *
 * Uses Supercluster (KD-tree hierarchical spatial clustering) strictly over genuine
 * returned published property records. Never fabricates marker density or cluster totals.
 */

export interface ClusterablePin {
  id: string;
  lat: number;
  lng: number;
  label: string;
  priceLabel: string;
  secondaryLabel?: string;
  kind: "property" | "project" | "poi" | "compare";
  categoryTag?: string;
  badgeText?: string;
  indexNumber?: number;
  /** How many listings this pin stands for; clusters add these up. Defaults to 1. */
  weight?: number;
}

export interface ClusterNode {
  type: "cluster";
  id: string;
  clusterId: number;
  lat: number;
  lng: number;
  count: number;
  expansionZoom: number;
  leafIds: string[];
}

export interface PointNode {
  type: "point";
  id: string;
  lat: number;
  lng: number;
  pin: ClusterablePin;
}

export type MapClusterOutput = ClusterNode | PointNode;

export interface ClusterEngineOptions {
  radiusPx?: number;
  maxZoom?: number;
  minPoints?: number;
}

export function computeSuperclusters(
  pins: readonly ClusterablePin[],
  bounds: GeoBoundingBox,
  zoom: number,
  options: ClusterEngineOptions = {}
): MapClusterOutput[] {
  if (pins.length === 0) return [];

  const index = new Supercluster<ClusterablePin, { weight: number }>({
    radius: options.radiusPx ?? 52,
    maxZoom: options.maxZoom ?? 15,
    minPoints: options.minPoints ?? 2,
    map: (pin) => ({ weight: pin.weight ?? 1 }),
    reduce: (total, next) => {
      total.weight += next.weight;
    },
  });

  index.load(
    pins.map((pin) => ({
      type: "Feature" as const,
      geometry: {
        type: "Point" as const,
        coordinates: [pin.lng, pin.lat],
      },
      properties: pin,
    }))
  );

  const safeZoom = Math.max(0, Math.min(20, Math.round(zoom)));
  const bbox: [number, number, number, number] = [
    Math.max(-180, bounds.minLng),
    Math.max(-85, bounds.minLat),
    Math.min(180, bounds.maxLng),
    Math.min(85, bounds.maxLat),
  ];

  const raw = index.getClusters(bbox, safeZoom);
  const out: MapClusterOutput[] = [];

  for (const feature of raw) {
    const coords = feature.geometry.coordinates;
    const lng = coords[0];
    const lat = coords[1];
    if (typeof lat !== "number" || typeof lng !== "number") continue;
    const props = feature.properties as
      | (ClusterablePin & { cluster?: false })
      | { cluster: true; cluster_id: number; point_count: number; weight: number };

    if ("cluster" in props && props.cluster) {
      const leaves = index.getLeaves(props.cluster_id, 50);
      const expansionZoom = Math.min(
        18,
        index.getClusterExpansionZoom(props.cluster_id)
      );
      out.push({
        type: "cluster",
        id: `cluster-${props.cluster_id}`,
        clusterId: props.cluster_id,
        lat,
        lng,
        count: props.weight,
        expansionZoom,
        leafIds: leaves.map((leaf) => leaf.properties.id),
      });
    } else {
      const pin = props as ClusterablePin;
      out.push({
        type: "point",
        id: pin.id,
        lat,
        lng,
        pin,
      });
    }
  }

  return out;
}
